// 预览 / 自测用的 Cloudflare API mock，不参与扩展打包。
(() => {
  const state = {
    records: [
      { id: 'r1', name: 'example.com', type: 'A', content: '203.0.113.10', proxied: true, ttl: 1 },
      { id: 'r2', name: 'www.example.com', type: 'A', content: '203.0.113.11', proxied: true, ttl: 1 },
      { id: 'r3', name: 'api.example.com', type: 'CNAME', content: 'origin.example.net', proxied: false, ttl: 300 },
      { id: 'r4', name: 'example.com', type: 'MX', content: 'mx1.example.com', priority: 10, ttl: 3600 },
      { id: 'r5', name: 'example.com', type: 'TXT', content: 'v=spf1 include:_spf.example.net ~all', ttl: 1 },
      { id: 'r6', name: 'example.com', type: 'AAAA', content: '2001:db8::1', proxied: false, ttl: 1 },
      { id: 'r7', name: 'example.com', type: 'NS', content: 'ns1.example.net', ttl: 86400 },
    ],
    seq: 100,
    calls: [],
  };

  const reply = (body, status = 200) =>
    Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
      text: async () => JSON.stringify(body),
    });

  const fail = (message, code = 9999, status = 404) =>
    reply({ success: false, success_: false, errors: [{ code, message }] }, status);

  window.__mock = state;

  window.fetch = async (url, init = {}) => {
    const method = (init.method || 'GET').toUpperCase();
    const path = new URL(url, location.href).pathname.replace(/^\/client\/v4/, '');
    state.calls.push(`${method} ${path}`);

    if (path === '/zones') {
      return reply({
        success: true,
        result: [
          { id: 'zone1', name: 'example.com', status: 'active' },
          { id: 'zone2', name: 'example.org', status: 'active' },
        ],
        result_info: { total_pages: 1 },
      });
    }

    if (path === '/user/tokens/verify') {
      return reply({ success: true, result: { id: 'mock', status: 'active' } });
    }

    if (path === '/zones/zone1/dns_records' && method === 'GET') {
      return reply({ success: true, result: state.records, result_info: { total_pages: 1 } });
    }

    if (path === '/zones/zone1/dns_records' && method === 'POST') {
      const body = JSON.parse(init.body || '{}');
      state.seq += 1;
      state.records.push({ ...body, id: 'new-' + state.seq });
      return reply({ success: true, result: { id: 'new-' + state.seq } });
    }

    if (path.startsWith('/zones/zone1/dns_records/') && method === 'PATCH') {
      const id = path.split('/').pop();
      const body = JSON.parse(init.body || '{}');
      const record = state.records.find((item) => item.id === id);
      if (!record) return fail('mock record not found');
      for (const [key, value] of Object.entries(body)) {
        if (key !== 'type') record[key] = value;
      }
      if (body.proxied === true) record.ttl = 1;
      return reply({ success: true, result: record });
    }

    if (path.startsWith('/zones/zone1/dns_records/') && method === 'DELETE') {
      const id = path.split('/').pop();
      state.records = state.records.filter((item) => item.id !== id);
      return reply({ success: true, result: { id } });
    }

    return fail(`mock 未实现：${method} ${path}`);
  };
})();
