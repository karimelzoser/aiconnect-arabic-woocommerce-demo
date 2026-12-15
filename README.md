# Arabic RTL WooCommerce store on AI Connect

**Try it:** https://karimelzoser.github.io/aiconnect-arabic-woocommerce-demo/

An Egyptian Arabic storefront (RTL) where customers ask about products, stock,
delivery and cash on delivery, or their order — and the answers come from the
store's own data. Prices and availability are read from the catalogue every
time, never made up.

This is the kind of merchant integration I build in production: Arabic commerce
on WooCommerce/Shopify, with WhatsApp, CRM and COD flows around it.

## How it works

- `index.html` — the storefront. It carries the AI Connect chat element
  (`@tensorpass/aiconnect-elements`) with an Arabic prompt, Arabic suggestions
  and Arabic tool labels, plus a chat panel for asking the store directly.
  The page also works on its own as a static file, which is how the live
  version above runs.
- `server.mjs` — serves the page and exposes the store as MCP tools at
  `/api/mcp`: `search_products`, `check_stock`, `delivery_cod_info`,
  `order_status`. The AI Connect element talks to that endpoint.
- `store.mjs` — catalogue, orders, delivery zones and the tool handlers.
- `n8n-workflow.json` — the same four tools wired to a model in n8n, which is
  where the OpenAI credential lives. Point `N8N_WEBHOOK_URL` at it and
  `/api/ask` answers through the model; without it, `/api/ask` routes the
  question to the matching tool itself.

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
  when the server is running; on the static live version the chat panel
  answers from the same catalogue.
- Delivery fees and COD terms are sample store policy, returned by the tool
  the way a real store's shipping settings would be.

Karim Ahmed Mabrouk — automation & systems engineer (n8n, CRM, WhatsApp,
WooCommerce), Cairo.
