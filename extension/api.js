const API_BASE = 'https://api.cloudflare.com/client/v4';

export class CfError extends Error {
  constructor(message, { status = 0, errors = [] } = {}) {
    super(message);
    this.name = 'CfError';
    this.status = status;
    this.errors = errors;
  }
}

export const DEFAULT_SETTINGS = {
  cfToken: '',
  zoneId: '',
  zoneName: '',
  defaultTtl: 1,
  defaultProxied: true,
};

export async function getSettings() {
  return chrome.storage.local.get(DEFAULT_SETTINGS);
}

export async function setSettings(patch) {
  await chrome.storage.local.set(patch);
}

export async function cf(path, { method = 'GET', body, token } = {}) {
  const key = token !== undefined ? token : (await getSettings()).cfToken;
  if (!key) throw new CfError('尚未配置 API 令牌');

  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
  } catch (err) {
    throw new CfError(`网络请求失败：${err.message}`);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    // 非 JSON 响应，交给下面的错误分支处理
  }

  if (!res.ok || !data || data.success !== true) {
    const errors = Array.isArray(data && data.errors) ? data.errors : [];
    const detail = errors
      .map((e) => `${e.message}${e.code ? `（${e.code}）` : ''}`)
      .join('；');
    throw new CfError(detail || `HTTP ${res.status}`, { status: res.status, errors });
  }
  return data;
}

async function getAll(path, perPage, maxPages = 20) {
  const out = [];
  let totalPages = 1;
  for (let page = 1; page <= totalPages && page <= maxPages; page += 1) {
    const sep = path.includes('?') ? '&' : '?';
    const data = await cf(`${path}${sep}per_page=${perPage}&page=${page}`);
    if (Array.isArray(data.result)) out.push(...data.result);
    totalPages = Number(data.result_info && data.result_info.total_pages) || 1;
  }
  return out;
}

export function verifyToken(token) {
  return cf('/user/tokens/verify', { token });
}

export function listZones() {
  return getAll('/zones', 50);
}

export function listDnsRecords(zoneId) {
  return getAll(`/zones/${zoneId}/dns_records`, 100);
}

export function createRecord(zoneId, record) {
  return cf(`/zones/${zoneId}/dns_records`, { method: 'POST', body: record });
}

export function updateRecord(zoneId, recordId, patch) {
  return cf(`/zones/${zoneId}/dns_records/${recordId}`, { method: 'PATCH', body: patch });
}

export function deleteRecord(zoneId, recordId) {
  return cf(`/zones/${zoneId}/dns_records/${recordId}`, { method: 'DELETE' });
}
