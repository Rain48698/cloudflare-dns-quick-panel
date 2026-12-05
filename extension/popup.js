import {
  createRecord,
  deleteRecord,
  getSettings,
  listDnsRecords,
  listZones,
  setSettings,
  updateRecord,
} from './api.js';

const PROXYABLE = new Set(['A', 'AAAA', 'CNAME']);
const EDITABLE = new Set(['A', 'AAAA', 'CNAME', 'TXT', 'MX']);
const TTL_CHOICES = [1, 60, 120, 300, 600, 1800, 3600, 7200, 18000, 43200, 86400];
const PLACEHOLDERS = {
  A: 'IPv4 地址，例如 203.0.113.10',
  AAAA: 'IPv6 地址，例如 2001:db8::1',
  CNAME: '目标主机名，例如 example.com',
  TXT: '文本内容',
  MX: '邮件服务器，例如 mx.example.com',
};

const $ = (id) => document.getElementById(id);

const state = {
  settings: null,
  zones: [],
  zoneId: '',
  zoneName: '',
  records: [],
  query: '',
  type: '',
  editingId: null,
  pendingDeleteId: null,
  deleteTimer: 0,
  busy: false,
};

let toastTimer = 0;
let searchTimer = 0;

/* ---------- 基础工具 ---------- */

function currentZoneName() {
  if (state.zoneName) return state.zoneName;
  const zone = state.zones.find((z) => z.id === state.zoneId);
  return zone ? zone.name : '';
}

function displayName(fqdn) {
  const zone = currentZoneName();
  if (!zone) return fqdn;
  if (fqdn === zone) return '@';
  if (fqdn.endsWith(`.${zone}`)) return fqdn.slice(0, -(zone.length + 1));
  return fqdn;
}

function toFqdn(value) {
  const name = value.trim().replace(/\.$/, '');
  const zone = currentZoneName();
  if (!name || name === '@') {
    if (!zone) throw new Error('当前不知道域名后缀，请填写完整记录名');
    return zone;
  }
  if (zone && (name === zone || name.endsWith(`.${zone}`))) return name;
  if (!zone) {
    if (!name.includes('.')) throw new Error('当前不知道域名后缀，请填写完整记录名');
    return name;
  }
  return `${name}.${zone}`;
}

function setStatus(text, loading = false) {
  const node = $('status');
  node.textContent = text || '';
  node.classList.toggle('hidden', !text);
  node.classList.toggle('loading', Boolean(text) && loading);
}

function toast(message, isError = false) {
  const node = $('toast');
  node.textContent = message;
  node.classList.toggle('error', isError);
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
}

function showBanner(text, actionLabel = '') {
  $('bannerText').textContent = text || '';
  $('banner').classList.toggle('hidden', !text);
  const action = $('bannerAction');
  action.textContent = actionLabel;
  action.classList.toggle('hidden', !actionLabel);
}

function fillTtlSelect(select, value) {
  const wanted = Number(value) || 1;
  select.textContent = '';
  const values = TTL_CHOICES.includes(wanted) ? TTL_CHOICES : [...TTL_CHOICES, wanted].sort((a, b) => a - b);
  for (const ttl of values) {
    const option = document.createElement('option');
    option.value = String(ttl);
    option.textContent = ttl === 1 ? '自动' : `${ttl}s`;
    select.append(option);
  }
  select.value = String(wanted);
}

function makeButton(label, className, onClick) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.textContent = label;
  if (onClick) btn.addEventListener('click', onClick);
  return btn;
}

function makeCell(...children) {
  const cell = document.createElement('td');
  cell.append(...children);
  return cell;
}

/* ---------- 数据加载 ---------- */

async function init() {
  fillTtlSelect($('newTtl'), 1);
  bindEvents();

  state.settings = await getSettings();
  fillTtlSelect($('newTtl'), state.settings.defaultTtl || 1);
  $('newProxied').checked = state.settings.defaultProxied !== false;
  syncCreateTtl();

  if (!state.settings.cfToken) {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = '未配置令牌';
    $('zoneSelect').append(placeholder);
    $('zoneSelect').disabled = true;
    $('addBtn').disabled = true;
    $('searchInput').disabled = true;
    $('hint').textContent = '尚未配置令牌';
    showBanner('还没有配置 Cloudflare API 令牌。', '打开设置');
    render();
    return;
  }

  state.zoneId = state.settings.zoneId || '';
  state.zoneName = state.settings.zoneName || '';
  $('hint').textContent = 'Alt+Shift+D 打开面板';

  await loadZones();
  await loadRecords();

  if (!state.zoneId) {
    showBanner('尚未选择域名，去设置里选一个，或手动填写 Zone ID。', '去设置');
  }
}

async function loadZones() {
  if (!state.settings || !state.settings.cfToken) return;

  try {
    state.zones = await listZones();
  } catch (err) {
    state.zones = [];
    if (!state.zoneId) {
      showBanner(`读取域名列表失败：${err.message}。可在设置里手动填写 Zone ID。`, '去设置');
    }
    renderZones();
    return;
  }

  const saved = state.zones.find((z) => z.id === (state.settings.zoneId || state.zoneId));
  if (!state.zoneId || !state.zones.some((z) => z.id === state.zoneId)) {
    state.zoneId = saved ? saved.id : (state.zones[0] ? state.zones[0].id : '');
  }
  const zone = state.zones.find((z) => z.id === state.zoneId);
  if (zone) state.zoneName = zone.name;

  renderZones();
  await setSettings({ zoneId: state.zoneId, zoneName: state.zoneName });
}

async function loadRecords() {
  if (!state.zoneId) {
    state.records = [];
    state.busy = false;
    setStatus('');
    render();
    return;
  }

  state.busy = true;
  setStatus('加载 DNS 记录…', true);
  render();

  try {
    state.records = await listDnsRecords(state.zoneId);
    setStatus('');
    showBanner('');
  } catch (err) {
    state.records = [];
    setStatus('');
    showBanner(`加载 DNS 记录失败：${err.message}`, '去设置');
  } finally {
    state.busy = false;
    render();
  }
}

/* ---------- 渲染 ---------- */

function renderZones() {
  const select = $('zoneSelect');
  select.textContent = '';

  if (state.zones.length === 0) {
    const option = document.createElement('option');
    option.value = state.zoneId || '';
    option.textContent = state.zoneName || state.zoneId || '未选择域名';
    select.append(option);
    select.disabled = !state.zoneId;
  } else {
    for (const zone of state.zones) {
      const option = document.createElement('option');
      option.value = zone.id;
      option.textContent = zone.name;
      select.append(option);
    }
    select.disabled = false;
  }

  select.value = state.zoneId || '';
}

function visibleRecords() {
  const query = state.query.trim().toLowerCase();
  return state.records
    .filter((record) => !state.type || record.type === state.type)
    .filter((record) => {
      if (!query) return true;
      return (
        String(record.name).toLowerCase().includes(query) ||
        String(record.content).toLowerCase().includes(query)
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.type.localeCompare(b.type));
}

function render() {
  const tbody = $('tbody');
  tbody.textContent = '';

  const records = visibleRecords();
  const fragment = document.createDocumentFragment();
  for (const record of records) fragment.append(buildRow(record));
  tbody.append(fragment);

  const empty = $('empty');
  let emptyText = '';
  if (!state.zoneId) {
    emptyText = state.settings && state.settings.cfToken ? '请先选择域名' : '请先配置 API 令牌';
  } else if (!state.busy && state.records.length === 0) {
    emptyText = '这个域名还没有 DNS 记录';
  } else if (!state.busy && records.length === 0) {
    emptyText = '没有匹配的记录';
  }
  empty.textContent = emptyText;
  empty.classList.toggle('hidden', !emptyText || state.busy);

  $('counts').textContent = state.zoneId
    ? `共 ${state.records.length} 条 · 显示 ${records.length} 条`
    : '';
}

function buildRow(record) {
  if (state.editingId === record.id) return buildEditRow(record);

  const tr = document.createElement('tr');
  tr.dataset.id = record.id;

  const name = document.createElement('span');
  name.className = 'rec-name';
  name.textContent = displayName(record.name);
  name.title = record.name;

  const typeBadge = document.createElement('span');
  typeBadge.className = `badge type-${record.type.toLowerCase()}`;
  typeBadge.textContent = record.type;

  const content = document.createElement('span');
  content.className = 'rec-content';
  content.textContent = record.content;
  content.title = record.content;
  const contentCell = makeCell(content);
  if (record.type === 'MX' && record.priority != null) {
    const priority = document.createElement('span');
    priority.className = 'muted mx-priority';
    priority.textContent = `优先级 ${record.priority}`;
    contentCell.append(priority);
  }

  let proxyCell;
  if (!PROXYABLE.has(record.type)) {
    const dash = document.createElement('span');
    dash.className = 'muted';
    dash.textContent = '—';
    dash.title = '该类型不可代理';
    proxyCell = makeCell(dash);
  } else {
    const proxy = document.createElement('span');
    proxy.className = record.proxied ? 'proxy on' : 'proxy off';
    proxy.textContent = record.proxied ? '代理' : '仅 DNS';
    proxyCell = makeCell(proxy);
  }

  const ttl = document.createElement('span');
  ttl.textContent = record.ttl === 1 ? '自动' : `${record.ttl}s`;

  const pending = state.pendingDeleteId === record.id;
  const deleteBtn = makeButton(pending ? '确认删除' : '删除', pending ? 'mini danger' : 'mini', () => {
    handleDelete(record, deleteBtn);
  });

  const actions = document.createElement('div');
  actions.className = 'row-actions';
  if (EDITABLE.has(record.type)) {
    const editBtn = makeButton('编辑', 'mini', () => {
      state.editingId = record.id;
      state.pendingDeleteId = null;
      render();
    });
    actions.append(editBtn);
  } else {
    const note = document.createElement('span');
    note.className = 'muted';
    note.textContent = '仅删除';
    note.title = '该记录类型请到 Cloudflare 后台编辑';
    actions.append(note);
  }
  actions.append(deleteBtn);

  tr.append(
    makeCell(name),
    makeCell(typeBadge),
    contentCell,
    proxyCell,
    makeCell(ttl),
    makeCell(actions),
  );
  return tr;
}

function buildEditRow(record) {
  const tr = document.createElement('tr');
  tr.className = 'editing';
  tr.dataset.id = record.id;

  const nameInput = document.createElement('input');
  nameInput.className = 'cell-input';
  nameInput.value = displayName(record.name);
  nameInput.placeholder = '@ 或子域名';
  nameInput.spellcheck = false;

  const typeBadge = document.createElement('span');
  typeBadge.className = `badge type-${record.type.toLowerCase()}`;
  typeBadge.textContent = record.type;

  const contentWrap = document.createElement('div');
  contentWrap.className = 'content-edit';
  const contentInput = document.createElement('input');
  contentInput.className = 'cell-input';
  contentInput.value = record.content;
  contentInput.spellcheck = false;
  contentWrap.append(contentInput);

  let priorityInput = null;
  if (record.type === 'MX') {
    priorityInput = document.createElement('input');
    priorityInput.type = 'number';
    priorityInput.min = '0';
    priorityInput.max = '65535';
    priorityInput.className = 'cell-input priority';
    priorityInput.value = String(record.priority ?? 10);
    priorityInput.title = '优先级';
    contentWrap.append(priorityInput);
  }

  const proxied = document.createElement('input');
  proxied.type = 'checkbox';
  proxied.checked = Boolean(record.proxied);
  proxied.disabled = !PROXYABLE.has(record.type);
  proxied.title = '是否经 Cloudflare 代理';

  const ttl = document.createElement('select');
  ttl.className = 'cell-input ttl';
  fillTtlSelect(ttl, record.ttl);

  const syncTtl = () => {
    const proxiedNow = PROXYABLE.has(record.type) && proxied.checked;
    ttl.disabled = proxiedNow;
    if (proxiedNow) ttl.value = '1';
  };
  proxied.addEventListener('change', syncTtl);
  syncTtl();

  const actions = document.createElement('div');
  actions.className = 'row-actions';
  const saveBtn = makeButton('保存', 'mini primary');
  const cancelBtn = makeButton('取消', 'mini');
  actions.append(saveBtn, cancelBtn);

  saveBtn.addEventListener('click', async () => {
    saveBtn.disabled = true;
    cancelBtn.disabled = true;
    try {
      const payload = {
        name: toFqdn(nameInput.value),
        content: contentInput.value.trim(),
        ttl: Number(ttl.value) || 1,
      };
      if (!payload.content) throw new Error('内容不能为空');
      if (record.type === 'MX') payload.priority = Number(priorityInput.value || 0);
      if (PROXYABLE.has(record.type)) {
        payload.proxied = proxied.checked;
        if (proxied.checked) payload.ttl = 1;
      }
      await updateRecord(state.zoneId, record.id, payload);
      toast('已保存');
      state.editingId = null;
      await loadRecords();
    } catch (err) {
      toast(err.message, true);
      saveBtn.disabled = false;
      cancelBtn.disabled = false;
    }
  });

  cancelBtn.addEventListener('click', () => {
    state.editingId = null;
    render();
  });

  tr.append(
    makeCell(nameInput),
    makeCell(typeBadge),
    makeCell(contentWrap),
    makeCell(proxied),
    makeCell(ttl),
    makeCell(actions),
  );
  return tr;
}

/* ---------- 操作 ---------- */

async function handleDelete(record, button) {
  if (state.pendingDeleteId !== record.id) {
    state.pendingDeleteId = record.id;
    clearTimeout(state.deleteTimer);
    button.textContent = '确认删除';
    button.classList.add('danger');
    state.deleteTimer = setTimeout(() => {
      if (state.pendingDeleteId === record.id) {
        state.pendingDeleteId = null;
        button.textContent = '删除';
        button.classList.remove('danger');
      }
    }, 3000);
    return;
  }

  state.pendingDeleteId = null;
  clearTimeout(state.deleteTimer);
  button.disabled = true;
  try {
    await deleteRecord(state.zoneId, record.id);
    state.records = state.records.filter((item) => item.id !== record.id);
    toast('已删除');
    render();
  } catch (err) {
    toast(err.message, true);
    button.disabled = false;
    button.textContent = '删除';
    button.classList.remove('danger');
  }
}

async function handleCreate(event) {
  event.preventDefault();
  if (state.busy) return;

  const type = $('newType').value;
  const content = $('newContent').value.trim();
  const form = $('createForm');
  const submitBtn = form.querySelector('button[type="submit"]');

  try {
    if (!state.zoneId) throw new Error('请先选择域名');
    if (!content) throw new Error('内容不能为空');

    const payload = {
      type,
      name: toFqdn($('newName').value),
      content,
      ttl: Number($('newTtl').value) || 1,
    };
    if (type === 'MX') payload.priority = Number($('newPriority').value || 0);
    if (PROXYABLE.has(type)) {
      payload.proxied = $('newProxied').checked;
      if (payload.proxied) payload.ttl = 1;
    }

    submitBtn.disabled = true;
    state.busy = true;
    setStatus('正在创建记录…', true);

    await createRecord(state.zoneId, payload);
    toast('已创建');
    $('newName').value = '';
    $('newContent').value = '';
    $('newContent').focus();
    await loadRecords();
  } catch (err) {
    toast(err.message, true);
    state.busy = false;
    setStatus('');
    submitBtn.disabled = false;
    render();
  } finally {
    submitBtn.disabled = false;
  }
}

function syncCreateTtl() {
  const type = $('newType').value;
  const proxyable = PROXYABLE.has(type);
  const proxyOn = proxyable && $('newProxied').checked;
  $('newProxiedWrap').classList.toggle('hidden', !proxyable);
  $('newProxied').disabled = !proxyable;
  $('newPriorityWrap').classList.toggle('hidden', type !== 'MX');
  $('newTtl').disabled = proxyOn;
  if (proxyOn) $('newTtl').value = '1';
  $('newContent').placeholder = PLACEHOLDERS[type] || '内容';
}

/* ---------- 事件 ---------- */

function bindEvents() {
  $('optionsBtn').addEventListener('click', () => chrome.runtime.openOptionsPage());
  $('bannerAction').addEventListener('click', () => chrome.runtime.openOptionsPage());

  $('refreshBtn').addEventListener('click', async () => {
    if (!state.settings || !state.settings.cfToken) {
      chrome.runtime.openOptionsPage();
      return;
    }
    await loadZones();
    await loadRecords();
  });

  $('zoneSelect').addEventListener('change', async (event) => {
    state.zoneId = event.target.value;
    const zone = state.zones.find((z) => z.id === state.zoneId);
    state.zoneName = zone ? zone.name : '';
    state.editingId = null;
    await setSettings({ zoneId: state.zoneId, zoneName: state.zoneName });
    await loadRecords();
    if (state.zoneId) showBanner('');
  });

  $('searchInput').addEventListener('input', (event) => {
    const value = event.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.query = value;
      render();
    }, 120);
  });

  $('chips').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-type]');
    if (!button) return;
    state.type = button.dataset.type;
    for (const chip of $('chips').querySelectorAll('.chip')) {
      chip.classList.toggle('active', chip === button);
    }
    render();
  });

  $('addBtn').addEventListener('click', () => {
    const form = $('createForm');
    const show = form.classList.contains('hidden');
    form.classList.toggle('hidden', !show);
    $('addBtn').classList.toggle('active', show);
    if (show) $('newName').focus();
  });

  $('cancelCreate').addEventListener('click', () => {
    $('createForm').classList.add('hidden');
    $('addBtn').classList.remove('active');
  });

  $('newType').addEventListener('change', syncCreateTtl);
  $('newProxied').addEventListener('change', syncCreateTtl);
  $('createForm').addEventListener('submit', handleCreate);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!$('createForm').classList.contains('hidden')) {
        $('createForm').classList.add('hidden');
        $('addBtn').classList.remove('active');
      } else if (state.editingId) {
        state.editingId = null;
        render();
      }
    }
  });
}

init();
