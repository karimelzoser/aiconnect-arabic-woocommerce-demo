# Arabic WooCommerce store assistant

A right-to-left Egyptian storefront with one customer-service chat. The
customer asks however Egyptians actually type — Arabic, Franco-Arabic
(«eh elmontagat elmota7a», «feeh 3orod?») or English — and the
assistant answers from the store's own data. Prices, stock, delivery fees,
cash on delivery and order status are never answered from the model's
memory: the agent must call a store tool first.

Live: https://tensorpass-demo.srv1387868.hstgr.cloud
Static copy: https://karimelzoser.github.io/aiconnect-arabic-woocommerce-demo/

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
- The chat sends the recent conversation and the cart with every
  question, so follow-ups («طب والشامبو؟», «ضيفه للسلة») work, and the
  agent can add to the cart and open checkout on the page.
- If the agent endpoint cannot be reached, `agent.mjs` answers instead:
  the same store brain the server fallback uses, embedded in the page.
  It understands Arabic, Franco-Arabic and English, offers, needs,
  budgets, comparisons, complaints and context, and only quotes
  catalogue data. `scenarios.mjs` grades 50 customer messages against
  both the fallback and the live model route.
- The page also carries the AI Connect chat element
  (`@tensorpass/aiconnect-elements`, Arabic locale, Arabic tool labels).
  Plain HTML on purpose: that is what a WooCommerce store integration
  looks like, one script tag and one element, no build step. The element
  talks to the MCP endpoint above; if the server does not answer, the
  page hands it the same four tools in-page instead of a dead chat. The
  TensorPass site key is wired in, so visitors without AI Wallet get
  the free answers and the TensorPass plan sign-in.

## Honest limits

- I do not have the AI Wallet extension installed, so I have not tested
  the wallet path end to end. What I have tested: the element rendering
  in Arabic, the MCP endpoint answering initialize, tools/list and
  tools/call, and the fallback chat answering from the same tools.
- The demo runs on a shared host domain, so TensorPass leaves it out of
  Explore. The site key itself works on the domain; the listing is the
  only part that does not.
- The catalogue is sample data in the WooCommerce shape.

## Run it

```bash
npm install
npm start        # http://localhost:7108
npm test         # Arabic answers, then MCP initialize / tools/list / tools/call
node scenarios.mjs          # 50 customer scenarios, fallback brain
MODEL=1 node scenarios.mjs  # same 50 against the live model route
```

There is a Dockerfile too; production is one small container behind
Traefik.

Karim Ahmed Mabrouk, Cairo. I build automation for stores and clinics:
n8n workflows, CRM, WhatsApp and WooCommerce integrations.
