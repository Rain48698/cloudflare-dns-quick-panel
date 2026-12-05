// 验证扩展能被 Edge 正常加载，并在 chrome-extension:// 环境下打开 popup。
// 用法：CDP_PORT=9333 node tools/preview/extension-check.mjs
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const port = process.env.CDP_PORT || '9333';
const CDP = `http://127.0.0.1:${port}`;

const targets = await (await fetch(`${CDP}/json/list`)).json();
const pageTargets = targets.filter((item) => item.type === 'page');
const target = pageTargets.find((item) => item.url.includes('edge://extensions'))
  || pageTargets.find((item) => item.url === 'about:blank')
  || pageTargets[0];
if (!target) throw new Error('找不到页面 target');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, { once: true });
  ws.addEventListener('error', reject, { once: true });
});

let nextId = 1;
const pending = new Map();
const consoleErrors = [];
const results = [];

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
    if (!source || source.includes('chrome-extension://')) {
      consoleErrors.push(`exception: ${details.text} ${details.exception ? details.exception.description || '' : ''}`.trim());
    }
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
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) {
    throw new Error(`页面脚本异常：${result.exceptionDetails.text}`);
  }
  return result.result ? result.result.value : undefined;
}

async function waitFor(expression, predicate, label) {
  const deadline = Date.now() + 8000;
  let last;
  while (Date.now() < deadline) {
    last = await evaluate(expression);
    if (predicate(last)) return last;
    await sleep(150);
  }
  throw new Error(`等待超时：${label}（最后值 ${JSON.stringify(last)}）`);
}

function check(name, condition, extra = '') {
  results.push({ name, ok: Boolean(condition), extra });
  if (!condition) throw new Error(`检查失败：${name} ${extra}`);
}

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 800, height: 640, deviceScaleFactor: 1, mobile: false });
await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__errs=[];addEventListener('error',(e)=>__errs.push(String(e.message)));addEventListener('unhandledrejection',(e)=>__errs.push('rejection: '+String(e.reason&&e.reason.message?e.reason.message:e.reason)));`,
});

await send('Page.navigate', { url: 'edge://extensions/' });
await waitFor('document.readyState', (value) => value === 'complete', '扩展页加载');
await sleep(1500);

const items = await evaluate(`(() => {
  const cards = [];
  const walk = (root) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.tagName === 'EXTENSION-CARD' && el._data) {
        cards.push({
          id: el._data.id,
          name: el._data.extensionName,
          version: el._data.version,
          errors: el._data.errors || [],
          warnings: el._data.warnings || [],
        });
      }
      if (el.shadowRoot) walk(el.shadowRoot);
    }
  };
  walk(document);
  return cards;
})()`);

const ours = (items || []).find((item) => String(item.name).includes('Cloudflare DNS'));
check('扩展已出现在扩展列表', Boolean(ours), JSON.stringify(items));
check('扩展有合法 ID', Boolean(ours) && /^[a-p]{32}$/.test(ours.id), ours ? ours.id : '');
check('扩展版本有效', Boolean(ours) && /^\d+\.\d+\.\d+$/.test(ours.version), ours ? ours.version : '');
check('扩展没有加载错误', Boolean(ours) && ours.errors.length === 0, ours ? JSON.stringify(ours.errors) : '');
check('扩展没有警告', Boolean(ours) && ours.warnings.length === 0, ours ? JSON.stringify(ours.warnings) : '');

await send('Page.navigate', { url: `chrome-extension://${ours.id}/popup.html` });
await waitFor('document.readyState', (value) => value === 'complete', 'popup 加载');
await waitFor(`document.getElementById('bannerText') && document.getElementById('bannerText').textContent.length`, (value) => Boolean(value), 'popup 初始化');
await sleep(300);

const banner = await evaluate(`document.getElementById('bannerText').textContent`);
const tokenDisabled = await evaluate(`document.getElementById('zoneSelect').disabled`);
const zoneText = await evaluate(`document.getElementById('zoneSelect').textContent`);
const addDisabled = await evaluate(`document.getElementById('addBtn').disabled`);
const githubHref = await evaluate(`document.getElementById('githubBtn')?.href || ''`);
const tokenHref = await evaluate(`document.getElementById('bannerTokenLink')?.href || ''`);
const bodyWidth = await evaluate('document.body.scrollWidth');
const pageErrors = await evaluate('window.__errs');

check('未配置令牌时显示引导', banner.includes('令牌'), banner);
check('未配置令牌时禁用域名下拉', tokenDisabled === true);
check('未配置令牌时下拉有提示', zoneText.includes('未配置令牌'), zoneText);
check('未配置令牌时禁用新增', addDisabled === true);
check('GitHub 入口存在', githubHref === 'https://github.com/Rain48698/cloudflare-dns-quick-panel', githubHref);
check('创建令牌入口存在', tokenHref === 'https://dash.cloudflare.com/profile/api-tokens', tokenHref);
check('popup 宽度正常', bodyWidth <= 800, String(bodyWidth));
check('扩展环境无未捕获错误', Array.isArray(pageErrors) && pageErrors.length === 0, JSON.stringify(pageErrors));
check('扩展环境无异常', consoleErrors.length === 0, JSON.stringify(consoleErrors));

await send('Page.captureScreenshot', { format: 'png' }).then(({ data }) => {
  writeFileSync('tools/preview/extension-popup.png', Buffer.from(data, 'base64'));
});

console.log(JSON.stringify({ extensionId: ours.id, results, consoleErrors }, null, 2));
ws.close();
await sleep(80);
process.exit(0);
