# Arabic RTL WooCommerce store on AI Connect

A small Egyptian Arabic (RTL) store demo built on TensorPass AI Connect: the chat answers in
Arabic from the store's own data, exposed as MCP tools. Prices, stock, delivery fees and order
status always come from the tools — never invented by the model.

## What it shows
- `<aiconnect-chat>` (published `@tensorpass/aiconnect-elements` script, no build step) on an
  Arabic `dir="rtl"` storefront, with an Arabic system prompt, Arabic suggestions and Arabic
  tool labels.
- An MCP server at `/api/mcp` (Streamable HTTP, stateless, same pattern as
  `examples/web-components` in tensorpass/aiconnect) with four merchant tools:
  `search_products`, `check_stock`, `delivery_cod_info` (zones, fees, cash on delivery),
  `order_status`.
- A real model answering in Egyptian Arabic through n8n (`n8n-workflow.json`): webhook ->
  AI agent -> the same four store tools. The OpenAI credential lives inside n8n only; this
  repo and server never see the key. Set `N8N_WEBHOOK_URL` and `/api/ask` uses it; without
  it, a deterministic fallback composes answers from tool output only.
- Recording: `recording/tensorpass-demo.mp4` (26.5s, action from the first frame, real model
  answers). Labelled demo frames rendered from live answers, not a browser capture.

## Run
```bash
npm install
npm start          # http://localhost:7108
npm test           # Arabic answers + MCP initialize/tools/list/tools/call
```

## Live WooCommerce
The demo catalogue is WooCommerce-shaped sample data. Point it at a real store and the tools
read live products/orders through the WooCommerce REST API instead:
```bash
WOO_URL=https://your-store.example WOO_KEY=ck_... WOO_SECRET=cs_... npm start
```
Tool responses carry `source: "woocommerce-live"` vs `"demo-catalogue"` so it is always clear
where an answer came from.

## Honest limits
- The proprietary AI Wallet extension was not available here, so wallet-side AI Connect chat
  is not verified; the `<aiconnect-chat>` element is on the page wired to `/api/mcp`, and the
  recorded answers are a real model (via n8n-held credential) calling the same store tools.
- Delivery/COD figures are demo store policy data, returned by the tool like a real store's
  shipping settings would be.

Built by Karim Ahmed Mabrouk — automation & systems engineer (n8n, CRM, WhatsApp, WooCommerce).
