import assert from 'node:assert';
const base = 'http://localhost:7108';
const ask = async q => (await fetch(base + '/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q }) })).json();
let r = await ask('عندكم زيت أرغان؟ بكام؟');
assert(r.answer.includes('349'), r.answer); console.log('search ok:', r.answer);
r = await ask('فيه دفع عند الاستلام؟ الشحن كام؟');
assert(r.answer.includes('60'), r.answer); console.log('cod ok:', r.answer);
r = await ask('حالة الطلب 1042؟');
assert(r.answer.includes('قيد التجهيز'), r.answer); console.log('order ok:', r.answer);
r = await ask('سيروم فيتامين سي متوفر؟');
assert(r.answer.includes('غير متوفر'), r.answer); console.log('stock ok:', r.answer);
// MCP protocol: initialize + tools/list + tools/call
const mcp = async body => {
  const res = await fetch(base + '/api/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify(body) });
  const t = await res.text();
  const line = t.split('\n').find(l => l.startsWith('data:')) || t;
  return JSON.parse(line.replace(/^data:\s*/, ''));
};
let m = await mcp({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1' } } });
console.log('mcp initialize:', m.result.serverInfo);
m = await mcp({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
assert(m.result.tools.length === 4); console.log('mcp tools:', m.result.tools.map(t => t.name).join(', '));
m = await mcp({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'search_products', arguments: { query: 'شامبو' } } });
assert(m.result.content[0].text.includes('189')); console.log('mcp call ok:', m.result.content[0].text.slice(0, 160));
console.log('ALL TESTS PASSED');
