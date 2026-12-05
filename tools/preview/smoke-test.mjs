// 通过 Chrome DevTools Protocol 驱动的 UI 冒烟测试（无第三方依赖）。
// 用法：node tools/preview/smoke-test.mjs <url> <popup|userscript> <截图前缀>
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const url = process.argv[2];
const mode = process.argv[3] || 'popup';
const shotPrefix = process.argv[4] || 'tools/preview/shot';
const port = process.env.CDP_PORT || '9222';
const CDP = `http://127.0.0.1:${port}`;

const targets = await (await fetch(`${CDP}/json/list`)).json();
const pageTargets = targets.filter((item) => item.type === 'page');
const target = pageTargets.find((item) => item.url.includes('127.0.0.1:8765'))
  || pageTargets.find((item) => item.url === 'about:blank')
  || pageTargets.find((item) => item.url.startsWith('http'))
  || pageTargets[0];
if (!target) throw new Error('找不到可用的页面 target');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
const consoleErrors = [];

ws.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);

  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
    return;
  }

  if (message.method === 'Runtime.exceptionThrown') {
    const details = message.params.exceptionDetails;
    const source = details.url
      || (details.stackTrace && details.stackTrace.callFrames && details.stackTrace.callFrames[0]
        ? details.stackTrace.callFrames[0].url
        : '');
    if (!source || source.includes('127.0.0.1:8765')) {
      consoleErrors.push(`exception: ${details.text} ${details.exception ? details.exception.description || '' : ''}`.trim());
    }
  }
  if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    consoleErrors.push(`console: ${message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ')}`);
  }
});

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(`页面脚本异常：${result.exceptionDetails.text} ${result.result ? result.result.description || '' : ''}`);
  }
  return result.result ? result.result.value : undefined;
}

async function waitFor(expression, predicate, label) {
  const deadline = Date.now() + 8000;
  let last;
  while (Date.now() < deadline) {
    last = await evaluate(expression);
    if (predicate(last)) return last;
    await sleep(120);
  }
  throw new Error(`等待超时：${label || expression}（最后值 ${JSON.stringify(last)}）`);
}

const root = mode === 'userscript'
  ? "document.getElementById('cf-dns-quick-host').shadowRoot"
  : 'document';

const results = [];
function check(name, condition, extra = '') {
  results.push({ name, ok: Boolean(condition), extra });
  if (!condition) throw new Error(`检查失败：${name} ${extra}`);
}

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
const metrics = (() => {
  const custom = (process.env.VIEWPORT || '').split('x').map(Number);
  if (custom.length === 2 && custom[0] > 0 && custom[1] > 0) {
    return { width: custom[0], height: custom[1] };
  }
  if (mode === 'userscript') return { width: 1200, height: 800 };
  if (mode === 'options') return { width: 900, height: 980 };
  return { width: 800, height: 640 };
})();
await send('Emulation.setDeviceMetricsOverride', { ...metrics, deviceScaleFactor: 1, mobile: false });

await send('Page.navigate', { url });
await waitFor('document.readyState', (value) => value === 'complete', '页面加载');

if (mode === 'options') {
  await waitFor(`document.querySelectorAll('#zoneSelect option').length`, (value) => value === 3, '设置页域名列表');
  check('令牌已回填', (await evaluate(`document.getElementById('tokenInput').value`)) === 'mock-token');
  check('域名列表已加载', (await evaluate(`document.getElementById('zoneStatus').textContent`)).includes('已读取 2 个域名'));
  check('默认 TTL 回填', (await evaluate(`document.getElementById('defaultTtl').value`)) === '1');
  check('默认代理回填', (await evaluate(`document.getElementById('defaultProxied').checked`)) === true);
  check('设置页 GitHub 链接', (await evaluate(`document.querySelector('.sub-link')?.href || ''`)) === 'https://github.com/Rain48698/cloudflare-dns-quick-panel');
  check('设置页创建令牌链接', (await evaluate(`document.querySelector('.hint-link')?.href || ''`)) === 'https://dash.cloudflare.com/profile/api-tokens');

  await evaluate(`document.getElementById('saveToken').click()`);
  await waitFor(`document.getElementById('tokenStatus').textContent`, (value) => value.includes('令牌有效'), '令牌验证');
  check('验证后域名仍在', (await evaluate(`document.querySelectorAll('#zoneSelect option').length`)) === 3);

  await evaluate(`(() => {
    document.getElementById('manualZoneId').value = '0123456789abcdef0123456789abcdef';
    document.getElementById('manualZoneName').value = 'manual.example';
    document.getElementById('useManualZone').click();
    return true;
  })()`);
  await waitFor(`document.getElementById('zoneStatus').textContent`, (value) => value.includes('已保存手动'), '手动 Zone');
  check('手动 Zone 写入存储', (await evaluate('window.__store.zoneId')) === '0123456789abcdef0123456789abcdef');
  check('手动 Zone 出现在下拉', (await evaluate(`document.getElementById('zoneSelect').value`)) === '0123456789abcdef0123456789abcdef');

  await evaluate(`(() => {
    document.getElementById('defaultTtl').value = '300';
    document.getElementById('defaultProxied').checked = false;
    document.getElementById('saveDefaults').click();
    return true;
  })()`);
  await waitFor('window.__store.defaultTtl', (value) => value === 300, '默认选项保存');
  check('默认代理已关闭', (await evaluate('window.__store.defaultProxied')) === false);
  check('默认项提示正确', (await evaluate(`document.getElementById('defaultsStatus').textContent`)) === '已保存');

  await send('Page.captureScreenshot', { format: 'png' }).then(({ data }) => {
    writeFileSync(`${shotPrefix}-final.png`, Buffer.from(data, 'base64'));
  });

  await evaluate(`document.getElementById('clearToken').click()`);
  await waitFor(`document.getElementById('tokenInput').value`, (value) => value === '', '清除令牌');
  check('存储中令牌已清除', (await evaluate('window.__store.cfToken')) === '');
  check('清除后下拉只剩空项', (await evaluate(`document.querySelectorAll('#zoneSelect option').length`)) === 1);

  const pageErrors = await evaluate('window.__errors');
  check('设置页无未捕获错误', Array.isArray(pageErrors) && pageErrors.length === 0, JSON.stringify(pageErrors));
  check('设置页控制台无错误', consoleErrors.length === 0, JSON.stringify(consoleErrors));

  console.log(JSON.stringify({ mode, results, consoleErrors }, null, 2));
  ws.close();
  await sleep(80);
  process.exit(0);
}

if (mode === 'userscript') {
  await waitFor(`${root} && ${root}.getElementById('pill')`, (value) => Boolean(value), '油猴按钮');
  await evaluate(`${root}.getElementById('pill').click()`);
}

await waitFor(`${root}.querySelectorAll('#tbody tr').length`, (value) => value === 7, '初始 7 条记录');
const counts = await evaluate(`${root}.getElementById('counts').textContent`);
check('初始计数正确', counts.includes('共 7 条'), counts);
check('域名下拉正确', (await evaluate(`${root}.getElementById('zoneSelect').value`)) === 'zone1');
check('NS 记录只读', (await evaluate(`(() => {
  const row = Array.from(${root}.querySelectorAll('#tbody tr')).find((tr) => tr.querySelector('.badge') && tr.querySelector('.badge').textContent === 'NS');
  return row ? row.querySelectorAll('button').length : -1;
})()`)) === 1);

const repoSelector = mode === 'popup' ? '#githubBtn' : 'a[href="https://github.com/Rain48698/cloudflare-dns-quick-panel"]';
const repoHref = await evaluate(`${root}.querySelector('${repoSelector}')?.href || ''`);
check('GitHub 入口存在', repoHref === 'https://github.com/Rain48698/cloudflare-dns-quick-panel', repoHref);

const tokenLink = await evaluate(`${root}.querySelector('a[href="https://dash.cloudflare.com/profile/api-tokens"]')?.href || ''`);
check('创建令牌入口存在', tokenLink === 'https://dash.cloudflare.com/profile/api-tokens', tokenLink);

if (mode === 'userscript') {
  const menu = await evaluate('window.__menuCommands');
  check('站点开关菜单已注册', Array.isArray(menu) && menu.length === 1 && String(menu[0].label).includes('Cloudflare DNS'), JSON.stringify(menu));
  await evaluate('window.__menuCommands[0].handler()');
  await sleep(300);
  check('关闭站点后悬浮窗隐藏', (await evaluate(`document.getElementById('cf-dns-quick-host').style.display`)) === 'none');
  await evaluate('window.__menuCommands[0].handler()');
  await sleep(800);
  check('启用站点后悬浮窗恢复', (await evaluate(`document.getElementById('cf-dns-quick-host').style.display`)) !== 'none');
}

await send('Page.captureScreenshot', { format: 'png' }).then(({ data }) => {
  writeFileSync(`${shotPrefix}-initial.png`, Buffer.from(data, 'base64'));
});

// 新增
await evaluate(`(() => {
  const root = ${root};
  root.getElementById('addBtn').click();
  const type = root.getElementById('newType');
  type.value = 'A';
  type.dispatchEvent(new Event('change'));
  root.getElementById('newName').value = 'blog';
  root.getElementById('newContent').value = '203.0.113.42';
  root.getElementById('createForm').requestSubmit();
  return true;
})()`);
await waitFor(`${root}.querySelectorAll('#tbody tr').length`, (value) => value === 8, '新增后 8 条');
check('新增记录出现', (await evaluate(`Array.from(${root}.querySelectorAll('#tbody tr')).some((tr) => tr.querySelector('.rec-name') && tr.querySelector('.rec-name').textContent === 'blog')`)) === true);
check('新增内容写入 mock', (await evaluate(`window.__mock.records.some((item) => item.name === 'blog.example.com' && item.content === '203.0.113.42')`)) === true);

// 编辑
await evaluate(`(() => {
  const root = ${root};
  const row = Array.from(root.querySelectorAll('#tbody tr')).find((tr) => tr.querySelector('.rec-name') && tr.querySelector('.rec-name').textContent === 'blog');
  row.querySelector('button.mini').click();
  return true;
})()`);
await waitFor(`${root}.querySelectorAll('tr.editing').length`, (value) => value === 1, '进入编辑态');
await evaluate(`(() => {
  const root = ${root};
  const row = root.querySelector('tr.editing');
  row.querySelector('.content-edit input').value = '203.0.113.43';
  row.querySelector('button.mini.primary').click();
  return true;
})()`);
await waitFor(`(() => {
  const root = ${root};
  const row = Array.from(root.querySelectorAll('#tbody tr')).find((tr) => tr.querySelector('.rec-name') && tr.querySelector('.rec-name').textContent === 'blog');
  return row && !root.querySelector('tr.editing') ? (row.querySelector('.rec-content') ? row.querySelector('.rec-content').textContent : '') : '';
})()`, (value) => value === '203.0.113.43', '编辑保存生效');

// 删除（二次确认）
await evaluate(`(() => {
  const root = ${root};
  const row = Array.from(root.querySelectorAll('#tbody tr')).find((tr) => tr.querySelector('.rec-name') && tr.querySelector('.rec-name').textContent === 'blog');
  const buttons = Array.from(row.querySelectorAll('button.mini'));
  const button = buttons[buttons.length - 1];
  button.click();
  button.click();
  return true;
})()`);
await waitFor(`${root}.querySelectorAll('#tbody tr').length`, (value) => value === 7, '删除后 7 条');
check('mock 中已删除', (await evaluate(`window.__mock.records.some((item) => item.name === 'blog.example.com')`)) === false);

// 类型过滤
await evaluate(`${root}.querySelector('.chip[data-type="TXT"]').click()`);
await waitFor(`${root}.querySelectorAll('#tbody tr').length`, (value) => value === 1, 'TXT 过滤');
check('TXT 过滤命中', (await evaluate(`${root}.querySelector('#tbody tr .badge').textContent`)) === 'TXT');
await evaluate(`${root}.querySelector('.chip[data-type=""]').click()`);
await waitFor(`${root}.querySelectorAll('#tbody tr').length`, (value) => value === 7, '恢复全部');

// 搜索
await evaluate(`(() => {
  const root = ${root};
  const input = root.getElementById('searchInput');
  input.value = 'api';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
})()`);
await waitFor(`${root}.querySelectorAll('#tbody tr').length`, (value) => value === 1, '搜索过滤');
check('搜索结果正确', (await evaluate(`${root}.querySelector('#tbody tr .rec-name').textContent`)) === 'api');
await evaluate(`(() => {
  const root = ${root};
  const input = root.getElementById('searchInput');
  input.value = '';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
})()`);
await waitFor(`${root}.querySelectorAll('#tbody tr').length`, (value) => value === 7, '清空搜索');

// 新增表单保持打开，截图看最终状态
const pageErrors = await evaluate('window.__errors');
check('页面无未捕获错误', Array.isArray(pageErrors) && pageErrors.length === 0, JSON.stringify(pageErrors));
check('控制台无错误', consoleErrors.length === 0, JSON.stringify(consoleErrors));

if (mode === 'popup') {
  const size = await evaluate('({ width: document.body.scrollWidth, height: document.body.scrollHeight })');
  check('弹窗宽度未溢出', size.width <= metrics.width + 8, JSON.stringify(size));
} else {
  const rect = await evaluate(`(() => {
    const panel = ${root}.querySelector('.panel');
    const box = panel.getBoundingClientRect();
    return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
  })()`);
  check('油猴面板在视口内', rect.left >= 0 && rect.top >= 0 && rect.right <= metrics.width && rect.bottom <= metrics.height, JSON.stringify(rect));
}

await send('Page.captureScreenshot', { format: 'png' }).then(({ data }) => {
  writeFileSync(`${shotPrefix}-final.png`, Buffer.from(data, 'base64'));
});

console.log(JSON.stringify({ mode, results, consoleErrors }, null, 2));
ws.close();
