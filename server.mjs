// Storefront + MCP store tools at /api/mcp, plus /api/ask for the chat panel.
// Answers are built from tool results, so prices and stock match the catalogue.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { TOOLS, HANDLERS, DEMO_PRODUCTS } from './store.mjs';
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
// Keyword routing for /api/ask when no model route is configured.
async function ask(q) {
  const text = String(q || '');
  if (/^\s*(hi|hello|hey|سلام|السلام عليكم|اهلا|أهلا|أهلاً|صباح الخير|مساء الخير|ازيك|عامل ايه|عامل إيه)[\s!.؟?]*$/i.test(text))
    return { tool: 'greeting', answer: 'أهلاً بيك في متجر نورا. اسألني عن منتج أو الشحن والدفع أو حالة طلبك.' };
  const orderMatch = text.match(/\d{3,}/);
  if (/طلب|اوردر|order/i.test(text) && orderMatch) {
    const r = await HANDLERS.order_status({ order_id: orderMatch[0] });
    if (r.error) return { tool: 'order_status', answer: r.error, data: r };
    const o = r.order;
    return { tool: 'order_status', data: r, answer: `طلبك رقم ${o.id} حالته: ${o.status_ar || o.status}. الإجمالي ${o.total} جنيه، والدفع: ${o.payment_method_title || o.payment}. المنتجات: ${o.line_items ? o.line_items.map(i => `${i.name} - عدد ${i.quantity}`).join('، ') : o.items.map(i => `${i.name} - عدد ${i.quantity}`).join('، ')}.` };
  }
  if (/توصيل|شحن|استلام|كاش|delivery|cod/i.test(text)) {
    const d = await HANDLERS.delivery_cod_info();
    return { tool: 'delivery_cod_info', data: d, answer: `${d.cod_note} الشحن: ${d.zones.map(z => `${z.name} ${z.fee} جنيه - ${z.days}`).join('، ')}. الشحن مجاني للطلبات فوق ${d.free_shipping_over} جنيه.` };
  }
  // A general "what do you have" question gets the full list with prices,
  // never a not-found answer. Only a named product can be not found.
  const listAll = async () => {
    const all = await HANDLERS.search_products({ query: '', limit: 10 });
    return { tool: 'search_products', data: all, answer: 'المنتجات المتاحة:\n' + all.products.map(x => `- ${x.name}: ${x.price_egp} جنيه${x.regular_price_egp > x.price_egp ? ` بدل ${x.regular_price_egp}` : ''} - ${x.in_stock ? `متوفر${x.stock_quantity != null ? ` (${x.stock_quantity} قطعة)` : ''}` : 'غير متوفر حالياً'}`).join('\n') + '\nتحب تعرف تفاصيل أي منتج فيهم؟' };
  };
  if (/المنتجات|منتجاتكم|عندكم ايه|عندكم إيه|ايه المتاح|إيه المتاح|المتاح|كتالوج|قائمة|كل حاجة|بيعوا ايه|بتبيعوا/.test(text) && !/أرغان|ارغان|هيالورونيك|مرطب|فيتامين|سيروم|شامبو|ماسك|طين/.test(text))
    return listAll();
  const r = await HANDLERS.search_products({ query: text.replace(/عندكم|فيه|سعر|بكام|متوفر|المنتجات|المتاحة|ايه|إيه|؟|\?/g, '').trim(), limit: 5 });
  if (!r.products.length) {
    if (/منتج|عندكم|بكام|سعر|متوفر|شعر|بشرة/.test(text)) {
      const all = await listAll();
      return { ...all, answer: 'المنتج ده مش موجود عندنا حالياً.\n' + all.answer };
    }
    return { tool: 'search_products', data: r, answer: 'أقدر أساعدك في منتجات المتجر والشحن والدفع وحالة الطلب. اسألني مثلاً: زيت أرغان بكام؟' };
  }
  return { tool: 'search_products', data: r, answer: r.products.map(p => `${p.name}: ${p.price_egp} جنيه${p.regular_price_egp > p.price_egp ? ` بدل ${p.regular_price_egp}` : ''} - ${p.in_stock ? `متوفر${p.stock_quantity != null ? ` - ${p.stock_quantity} قطعة` : ''}` : 'غير متوفر حالياً'}.`).join('\n') };
}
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
      const q = JSON.parse(body || '{}').q;
      let out;
      if (process.env.N8N_WEBHOOK_URL) {
        // Model route: n8n holds the OpenAI credential and calls the store
        // tools there. This server only sends the question.
        try {
          const r = await fetch(process.env.N8N_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q }) });
          const j = await r.json();
          if (!j.output) throw new Error('empty model output');
          out = { tool: 'store_agent', answer: j.output.replace(/\*\*/g,''), model: true };
        } catch (e) { out = { ...(await ask(q)), model: false, note: 'model route unavailable' }; }
      } else out = await ask(q);
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(out)); return;
    }
    const page = await readFile(new URL('./index.html', import.meta.url));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page);
  } catch (e) { console.error(e); res.writeHead(500).end(String(e)); }
}).listen(PORT, '0.0.0.0', () => console.log(`Arabic store demo on http://localhost:${PORT}`));
