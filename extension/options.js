import { getSettings, listZones, setSettings, verifyToken } from './api.js';

const TTL_CHOICES = [1, 60, 120, 300, 600, 1800, 3600, 7200, 18000, 43200, 86400];
const $ = (id) => document.getElementById(id);

const state = {
  zones: [],
  zoneId: '',
  zoneName: '',
};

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

function setStatus(node, text, kind = '') {
  if (typeof node === 'string') node = $(node);
  node.textContent = text || '';
  node.classList.toggle('ok', kind === 'ok');
  node.classList.toggle('error', kind === 'error');
}

function renderZones() {
  const select = $('zoneSelect');
  select.textContent = '';
  select.append(new Option('— 未选择 —', ''));
  for (const zone of state.zones) {
    select.append(new Option(zone.name, zone.id));
  }
  if (state.zoneId && !state.zones.some((zone) => zone.id === state.zoneId)) {
    const label = state.zoneName ? `${state.zoneName}（手动）` : `${state.zoneId}（手动）`;
    select.append(new Option(label, state.zoneId));
  }
  select.value = state.zoneId || '';
}

async function loadZones() {
  const settings = await getSettings();
  if (!settings.cfToken) {
    setStatus('zoneStatus', '请先保存 API 令牌', 'error');
    renderZones();
    return;
  }

  setStatus('zoneStatus', '读取域名列表…');
  try {
    state.zones = await listZones();
  } catch (err) {
    state.zones = [];
    setStatus('zoneStatus', `读取失败：${err.message}。可以改用下面的手动 Zone ID。`, 'error');
    renderZones();
    return;
  }

  if (state.zoneId && !state.zones.some((zone) => zone.id === state.zoneId)) {
    state.zoneId = '';
    state.zoneName = '';
    await setSettings({ zoneId: '', zoneName: '' });
    $('manualZoneId').value = '';
    $('manualZoneName').value = '';
  }

  setStatus('zoneStatus', `已读取 ${state.zones.length} 个域名`, 'ok');
  renderZones();
}

async function handleSaveToken() {
  const token = $('tokenInput').value.trim();
  const button = $('saveToken');
  if (!token) {
    setStatus('tokenStatus', '请先粘贴令牌', 'error');
    return;
  }

  button.disabled = true;
  setStatus('tokenStatus', '验证中…');
  try {
    const data = await verifyToken(token);
    const status = data.result && data.result.status;
    await setSettings({ cfToken: token });
    setStatus('tokenStatus', `令牌有效${status ? `（${status}）` : ''}`, 'ok');
    await loadZones();
  } catch (err) {
    setStatus('tokenStatus', `验证失败：${err.message}`, 'error');
  } finally {
    button.disabled = false;
  }
}

async function handleClearToken() {
  if (!window.confirm('清除本机保存的 API 令牌和默认域名？')) return;

  await setSettings({ cfToken: '', zoneId: '', zoneName: '' });
  $('tokenInput').value = '';
  $('manualZoneId').value = '';
  $('manualZoneName').value = '';
  state.zones = [];
  state.zoneId = '';
  state.zoneName = '';
  renderZones();
  setStatus('tokenStatus', '已清除');
  setStatus('zoneStatus', '');
}

async function handleZoneChange() {
  const zoneId = $('zoneSelect').value;
  state.zoneId = zoneId;
  const zone = state.zones.find((item) => item.id === zoneId);
  state.zoneName = zone ? zone.name : (zoneId ? $('manualZoneName').value.trim() : '');
  await setSettings({ zoneId: state.zoneId, zoneName: state.zoneName });
  setStatus('zoneStatus', zoneId ? '已保存默认域名' : '已取消默认域名', 'ok');
}

async function handleUseManualZone() {
  const zoneId = $('manualZoneId').value.trim();
  const zoneName = $('manualZoneName').value.trim();

  if (!/^[0-9a-f]{32}$/i.test(zoneId)) {
    setStatus('zoneStatus', 'Zone ID 格式不对：应为 32 位十六进制字符串', 'error');
    return;
  }

  state.zoneId = zoneId;
  state.zoneName = zoneName;
  await setSettings({ zoneId, zoneName });
  renderZones();
  setStatus('zoneStatus', '已保存手动 Zone ID', 'ok');
}

async function handleSaveDefaults() {
  await setSettings({
    defaultTtl: Number($('defaultTtl').value) || 1,
    defaultProxied: $('defaultProxied').checked,
  });
  setStatus('defaultsStatus', '已保存', 'ok');
}

async function init() {
  fillTtlSelect($('defaultTtl'), 1);

  const settings = await getSettings();
  state.zoneId = settings.zoneId || '';
  state.zoneName = settings.zoneName || '';

  $('tokenInput').value = settings.cfToken || '';
  fillTtlSelect($('defaultTtl'), settings.defaultTtl || 1);
  $('defaultProxied').checked = settings.defaultProxied !== false;
  $('manualZoneId').value = state.zoneId;
  $('manualZoneName').value = state.zoneName;
  renderZones();

  $('saveToken').addEventListener('click', handleSaveToken);
  $('clearToken').addEventListener('click', handleClearToken);
  $('reloadZones').addEventListener('click', loadZones);
  $('zoneSelect').addEventListener('change', handleZoneChange);
  $('useManualZone').addEventListener('click', handleUseManualZone);
  $('saveDefaults').addEventListener('click', handleSaveDefaults);

  $('toggleToken').addEventListener('click', () => {
    const input = $('tokenInput');
    const visible = input.type === 'text';
    input.type = visible ? 'password' : 'text';
    $('toggleToken').textContent = visible ? '显示' : '隐藏';
  });

  $('tokenInput').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') handleSaveToken();
  });

  if (settings.cfToken) {
    await loadZones();
  }
}

init();
