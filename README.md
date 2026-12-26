# Arabic WooCommerce store assistant

A right-to-left Egyptian storefront with one customer-service chat. The
customer asks in Arabic, for example «عندكم زيت أرغان؟ بكام؟», and the
assistant answers from the store's own data. Prices, stock, delivery fees,
cash on delivery and order status are never answered from the model's
memory: the agent must call a store tool first.

Live: https://karimelzoser.github.io/aiconnect-arabic-woocommerce-demo/

## How it works

- `index.html` is the storefront and the single chat. It posts the
  customer's question to an n8n workflow; the model key stays server-side
  in n8n, never in the page.
- The n8n agent (`n8n-workflow.json`, webhook path replaced with a
  placeholder) holds four read-only tools: `search_products`,
  `check_stock`, `delivery_cod_info` and `order_status`. The system
  prompt requires a tool call before quoting any price, fee or status,
  and answers in short, friendly Egyptian Arabic.
- `server.mjs` serves the same four tools over MCP (streamable HTTP,
  stateless, `readOnlyHint`) at `/api/mcp`, so the store data can also be
  consumed by an MCP client. `store.mjs` holds the catalogue, sample
  orders and delivery policy in the shape of the WooCommerce REST API;
  point `WOO_URL`, `WOO_KEY` and `WOO_SECRET` at a real store and the
  same tools read live data instead.
- If the agent endpoint cannot be reached, the page answers from the
  catalogue it already loaded, so the customer is never left staring at
  a broken chat.

## Run it

```bash
npm install
npm start        # http://localhost:7108
npm test         # Arabic answers, then MCP initialize / tools/list / tools/call
```

There is a Dockerfile too; production is one small container behind
Traefik.

Karim Ahmed Mabrouk, Cairo. I build automation for stores and clinics:
n8n workflows, CRM, WhatsApp and WooCommerce integrations.
