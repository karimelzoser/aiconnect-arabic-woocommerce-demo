# Arabic store chat on AI Connect

A small Egyptian storefront, right to left, where the customer service chat
is the AI Connect element from TensorPass and the answers come from the
store's own data. Ask «عندكم زيت أرغان؟ بكام؟» and the model has to call
`search_products` before it can quote a price. Same for stock, delivery
fees, cash on delivery, and order status. Nothing is answered from the
model's memory.

Try it:

- Live, with the MCP server behind it:
  https://tensorpass-demo.srv1387868.hstgr.cloud
- Static copy on GitHub Pages:
  https://karimelzoser.github.io/aiconnect-arabic-woocommerce-demo/

The page is in Egyptian Arabic because that is what my clients' customers
actually type. The chat element runs with `locale="ar"`, Arabic heading,
suggestions and tool labels («بدوّر في المنتجات» while it searches, and so
on). The system prompt tells the model to answer in Egyptian dialect and
to call a tool before quoting any number.

## How it is put together

`index.html` is the whole storefront. It mounts `<aiconnect-chat
variant="inline">` and points it at the MCP endpoint. Before mounting, it
pings `/healthz`; if the server does not answer, it hands the element the
same four tools in the page instead, over the catalogue already loaded
there. That fallback exists because the GitHub Pages copy is static and I
did not want a reviewer staring at a chat that fails every question if my
server is down. The sidebar chat is a separate thing: it posts to an n8n
workflow that holds the model key and calls the same tools there. It is
there so the page still answers for a visitor who has no AI account to
connect.

`server.mjs` serves the page and the MCP endpoint at `/api/mcp`
(streamable HTTP, stateless). The tools are read-only and say so with
`readOnlyHint`. CORS is open on that endpoint because the static copy
calls it cross-origin; there is nothing to write to, so that is fine here,
but I would not do it with tools that change data.

`store.mjs` holds the catalogue, two sample orders and the delivery
policy, in the shape the WooCommerce REST API returns. The data is made
up. Point `WOO_URL`, `WOO_KEY` and `WOO_SECRET` at a real store and the
same tools read from it instead; every tool result says where its data
came from (`woocommerce-live` or `demo-catalogue`) so the model, and
anyone reading the trace, can tell.

`n8n-workflow.json` is the sidebar agent: a webhook, a small guard
(origin check, length cap, rate limit), and a model with the four tools.
The webhook path in the file is a placeholder. The real one lives in my
n8n and in the page, and rotating it is how I would cut off abuse.

## Run it

```bash
npm install
npm start        # http://localhost:7108
npm test         # Arabic answers, then MCP initialize / tools/list / tools/call
```

There is a Dockerfile too. Production is one small container behind
Traefik on my VPS, nothing fancy.

## Site key

The page has a `TENSORPASS_SITE_KEY` constant near the top of the script,
currently empty. I have not created a key yet; that needs a TensorPass
sign-in, which I still have to do myself. Without a key the chat works
for a visitor with AI Wallet or an OpenRouter sign-in. With one, the free
answers and the TensorPass plan sign-in turn on, and the server answers
`/.well-known/tensorpass-site.txt` from the `TENSORPASS_SITE_KEY`
environment variable so the site can be listed in Explore.

## What is not done

I do not have the AI Wallet extension installed, so I have not tested the
wallet path end to end. What I have tested: the element renders in Arabic
RTL, the MCP endpoint answers `initialize`, `tools/list` and
`tools/call`, and the sidebar agent answers from the tools. The catalogue
is five products and the orders are invented, so this proves the wiring,
not a real store. Prices in the page and in `store.mjs` are duplicated by
hand, which will drift if I edit one and forget the other; for a real
client the page would read the catalogue from the store API instead.

Karim Ahmed Mabrouk, Cairo. I build automation for stores and clinics:
n8n workflows, CRM, WhatsApp and WooCommerce integrations.
