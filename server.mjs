// Storefront + MCP store tools at /api/mcp, plus /api/ask for the chat panel.
// Answers are built from tool results, so prices and stock match the catalogue.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { TOOLS, HANDLERS, DEMO_PRODUCTS, DEMO_ORDERS, DELIVERY } from './store.mjs';
import { createAgent } from './agent.mjs';
const PORT = process.env.PORT || 7108;
function mcpServer() {
  const s = new Server({ name: 'arabic-woo-store', version: '0.1.0' }, { capabilities: { tools: {} } });
  s.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));
  s.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
    const fn = HANDLERS[params.name];
    if (!fn) return { isError: true, content: [{ type: 'text', text: `Unknown tool ${params.name}` }] };
    const out = await fn(params.arguments ?? {});
    return { content: [{ type: 'text', text: JSON.stringify(out) }] };
  });
  return s;
}
// Fallback answers come from the shared store brain in agent.mjs, the same
// code the page carries, so both paths understand customers the same way.
const agent = createAgent({
  products: DEMO_PRODUCTS.map(p => ({ id: p.id, name: p.name, en: p.en, franco: p.franco,
    price: Number(p.price), regular: Number(p.regular_price), stock: p.stock_quantity,
    cat: p.categories[0], desc: p.short_description, descEn: p.descEn, descFranco: p.descFranco })),
  zones: DELIVERY.zones,
  orders: Object.fromEntries(Object.entries(DEMO_ORDERS).map(([k, o]) => [k, {
    status: o.status_ar, statusEn: o.statusEn, total: Number(o.total),
    payment: o.payment_method_title, paymentEn: o.paymentEn,
    items: o.line_items.map(i => `${i.name} - عدد ${i.quantity}`).join('، '), itemsEn: o.itemsEn }])),
  freeOver: DELIVERY.free_shipping_over,
});
const ask = (q, ctx) => agent.answer(q, ctx);
createServer(async (req, res) => {
  const { pathname } = new URL(req.url || '/', 'http://localhost');
  try {
    if (pathname === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain', 'access-control-allow-origin': '*' }).end('ok'); return; }
    // TensorPass reads this file to check the domain owns the site key.
    // The key is public by design, same one the page carries.
    if (pathname === '/.well-known/tensorpass-site.txt') {
      const key = process.env.TENSORPASS_SITE_KEY || 'tpk_5wwgkikYf2GDP8b7QVrzPIvp';
      res.writeHead(200, { 'content-type': 'text/plain' }).end(`tensorpass-key=${key}\n`); return;
    }
    if (pathname === '/api/mcp') {
      // The static copy of the page (GitHub Pages) calls this endpoint
      // cross-origin, so answer preflights and allow any origin. The
      // tools only read the catalogue; nothing here writes.
      res.setHeader('access-control-allow-origin', '*');
      res.setHeader('access-control-allow-headers', 'content-type, accept, mcp-session-id, mcp-protocol-version');
      res.setHeader('access-control-allow-methods', 'GET, POST, DELETE, OPTIONS');
      res.setHeader('access-control-expose-headers', 'mcp-session-id');
      if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }
      const server = mcpServer(); const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      res.on('close', () => { void transport.close(); void server.close(); });
      await server.connect(transport); await transport.handleRequest(req, res); return;
    }
    if (pathname === '/api/products') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(DEMO_PRODUCTS)); return; }
    if (pathname === '/api/ask') {
      // The GitHub Pages copy posts here cross-origin.
      res.setHeader('access-control-allow-origin', '*');
      res.setHeader('access-control-allow-headers', 'content-type');
      res.setHeader('access-control-allow-methods', 'POST, OPTIONS');
      if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }
      let body = ''; for await (const c of req) body += c;
      const parsed = JSON.parse(body || '{}'); const q = parsed.q;
      const ctx = { history: Array.isArray(parsed.history) ? parsed.history.slice(-12) : [], cart: Array.isArray(parsed.cart) ? parsed.cart : [] };
      let out;
      if (process.env.N8N_WEBHOOK_URL) {
        // Model route: n8n holds the OpenAI credential and calls the store
        // tools there. This server only sends the question.
        try {
          const r = await fetch(process.env.N8N_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q, history: ctx.history, cart: ctx.cart }) });
          const j = await r.json();
          if (!j.output) throw new Error('empty model output');
          out = { tool: 'store_agent', answer: j.output.replace(/\*\*/g,''), model: true };
        } catch (e) { out = { ...(await ask(q, ctx)), model: false, note: 'model route unavailable' }; }
      } else out = await ask(q, ctx);
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(out)); return;
    }
    const page = await readFile(new URL('./index.html', import.meta.url));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page);
  } catch (e) { console.error(e); res.writeHead(500).end(String(e)); }
}).listen(PORT, '0.0.0.0', () => console.log(`Arabic store demo on http://localhost:${PORT}`));
