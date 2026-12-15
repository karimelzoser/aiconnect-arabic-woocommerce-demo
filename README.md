# Arabic RTL WooCommerce store on AI Connect

**Try it live:** https://karimelzoser.github.io/aiconnect-arabic-woocommerce-demo/

An Egyptian Arabic storefront (RTL) where customers ask about products, stock,
delivery and cash on delivery, or their order — and the answers come from the
store's own data. Ask «عندكم زيت أرغان؟ بكام؟» and watch the assistant think:
it searches the catalogue, checks the price and stock, then replies in
Egyptian Arabic. Prices are read from the store tools every time, never made up.

This is the kind of merchant integration I build in production: Arabic commerce
on WooCommerce/Shopify, with WhatsApp, CRM and COD flows around it.

## How it works

- `index.html` — the storefront and chat. Questions go to the store agent
  (below); while it works, the chat shows what it is doing — thinking,
  searching the products, checking price and stock. The page also carries the
  AI Connect chat element (`@tensorpass/aiconnect-elements`) with an Arabic
  prompt, Arabic suggestions and Arabic tool labels, shown when the page is
  served by `server.mjs`.
- `n8n-workflow.json` — the store agent: a webhook, a request guard, and a
  model with the four store tools (`search_products`, `check_stock`,
  `delivery_cod_info`, `order_status`). The OpenAI credential lives in n8n,
  on the server — the browser never sees a key. The guard only accepts calls
  from the live page, caps question length, and rate-limits per visitor, so
  the public endpoint cannot drain the model budget. The live page calls this
  workflow; `server.mjs` can too, via `N8N_WEBHOOK_URL`.
- `server.mjs` — serves the page and exposes the same store as MCP tools at
  `/api/mcp`, which is what the AI Connect element talks to.
- `store.mjs` — catalogue, orders, delivery zones and the tool handlers.

## Run it locally

```bash
npm install
npm start   # http://localhost:7108
npm test    # Arabic answers + MCP tools/list and tools/call
```

## Using a real store

The catalogue here is sample data in the WooCommerce REST shape. To read a
live store instead:

```bash
WOO_URL=https://your-store.example WOO_KEY=ck_... WOO_SECRET=cs_... npm start
```

Tool responses say where the data came from (`woocommerce-live` or
`demo-catalogue`).

## Notes

- I don't have the AI Wallet extension, so the wallet side of AI Connect
  isn't tested yet. The element is on the page and wired to `/api/mcp` for
  when the server is running; the live chat above answers through the n8n
  agent and the same store tools.
- Delivery fees and COD terms are sample store policy, returned by the tool
  the way a real store's shipping settings would be.
- The agent endpoint is public by design (it is a demo). It is guarded by
  origin, question length and rate limits; rotating the webhook path in n8n
  and in `index.html` cuts off any abuse immediately.

Karim Ahmed Mabrouk — automation & systems engineer (n8n, CRM, WhatsApp,
WooCommerce), Cairo.
