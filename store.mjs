// Catalogue, orders and delivery policy, plus the four store tools.
// The sample data follows the WooCommerce REST shape. Set WOO_URL (and
// WOO_KEY / WOO_SECRET) to read a live store instead.
export const DEMO_PRODUCTS = [
  { id: 101, name: 'زيت أرغان طبيعي 100 مل', slug: 'argan-oil-100', price: '349', regular_price: '420', stock_status: 'instock', stock_quantity: 24, categories: ['العناية بالشعر'], short_description: 'زيت أرغان مغربي للشعر الجاف والتالف.' },
  { id: 102, name: 'كريم مرطب بالهيالورونيك 50 مل', slug: 'ha-cream-50', price: '279', regular_price: '279', stock_status: 'instock', stock_quantity: 8, categories: ['العناية بالبشرة'], short_description: 'ترطيب يومي للبشرة الجافة والحساسة.' },
  { id: 103, name: 'سيروم فيتامين سي 30 مل', slug: 'vitc-serum-30', price: '399', regular_price: '450', stock_status: 'outofstock', stock_quantity: 0, categories: ['العناية بالبشرة'], short_description: 'سيروم تفتيح ونضارة.' },
  { id: 104, name: 'شامبو خالي من السلفات 400 مل', slug: 'shampoo-400', price: '189', regular_price: '220', stock_status: 'instock', stock_quantity: 41, categories: ['العناية بالشعر'], short_description: 'مناسب للشعر المعالج بالبروتين والكيراتين.' },
  { id: 105, name: 'ماسك طين مغربي 200 جم', slug: 'clay-mask-200', price: '159', regular_price: '159', stock_status: 'instock', stock_quantity: 3, categories: ['العناية بالبشرة'], short_description: 'تنظيف عميق للمسام.' },
];
export const DEMO_ORDERS = {
  '1042': { id: 1042, status: 'processing', status_ar: 'قيد التجهيز', total: '628', currency: 'EGP', payment_method_title: 'الدفع عند الاستلام', date_created: '2026-12-14T10:30:00', line_items: [{ name: 'زيت أرغان طبيعي 100 مل', quantity: 1 }, { name: 'كريم مرطب بالهيالورونيك 50 مل', quantity: 1 }] },
  '1043': { id: 1043, status: 'completed', status_ar: 'تم التسليم', total: '189', currency: 'EGP', payment_method_title: 'الدفع عند الاستلام', date_created: '2026-12-11T09:00:00', line_items: [{ name: 'شامبو خالي من السلفات 400 مل', quantity: 1 }] },
};
export const DELIVERY = {
  currency: 'EGP', cod_available: true,
  zones: [
    { name: 'القاهرة والجيزة', fee: 60, days: '1-2 يوم عمل' },
    { name: 'الإسكندرية والدلتا', fee: 75, days: '2-3 أيام عمل' },
    { name: 'الصعيد والمدن الجديدة', fee: 95, days: '3-5 أيام عمل' },
  ],
  free_shipping_over: 1000, cod_note: 'الدفع عند الاستلام متاح في كل المحافظات، كاش أو بالكارت عند الباب.',
};
async function woo(path) {
  const base = process.env.WOO_URL; if (!base) return null;
  const auth = process.env.WOO_KEY ? `?consumer_key=${process.env.WOO_KEY}&consumer_secret=${process.env.WOO_SECRET}` : '';
  const r = await fetch(`${base.replace(/\/$/, '')}/wp-json/wc/v3/${path}${auth}`);
  if (!r.ok) throw new Error(`WooCommerce ${r.status}`);
  return r.json();
}
const clean = p => ({ id: p.id, name: p.name, price_egp: Number(p.price), regular_price_egp: Number(p.regular_price || p.price), in_stock: p.stock_status === 'instock', stock_quantity: p.stock_quantity ?? null, categories: (p.categories || []).map(c => c.name || c), description: (p.short_description || '').replace(/<[^>]+>/g, '') });
export async function searchProducts({ query = '', limit = 5 } = {}) {
  const live = await woo(`products?search=${encodeURIComponent(query)}&per_page=${limit}`).catch(() => null);
  // Everyday words customers use for a need, mapped to the catalogue.
  const synonyms = [[/ترطيب|مرطب|بشرة جافة|هيالورونيك/, 'هيالورونيك'], [/شعر جاف|شعر تالف|صبغة|أرغان|ارغان/, 'أرغان'], [/تفتيح|نضارة|فيتامين/, 'فيتامين'], [/كيراتين|بروتين|سلفات|شامبو/, 'شامبو'], [/مسام|طين|ماسك/, 'طين']];
  for (const [re, word] of synonyms) if (re.test(query)) { query = word; break; }
  const general = !query || /المنتجات|المتاحة|المتاح|كتالوج|قائمة|كل المنتجات|products|all/i.test(query);
  const all = live ?? (general ? DEMO_PRODUCTS : DEMO_PRODUCTS.filter(p => p.name.includes(query) || p.categories.join(' ').includes(query) || query.split(/\s+/).some(w => w.length > 2 && p.name.includes(w))));
  return { source: live ? 'woocommerce-live' : 'demo-catalogue', products: all.slice(0, limit).map(clean) };
}
export async function checkStock({ product_id, name = '' } = {}) {
  const { products, source } = await searchProducts({ query: name, limit: 10 });
  const p = products.find(x => x.id === Number(product_id)) || products[0];
  return p ? { source, product: p } : { source, error: 'المنتج غير موجود في المتجر' };
}
export async function deliveryInfo() { return DELIVERY; }
export async function orderStatus({ order_id } = {}) {
  const live = await woo(`orders/${order_id}`).catch(() => null);
  if (live) return { source: 'woocommerce-live', order: { id: live.id, status: live.status, total: live.total, currency: live.currency, payment: live.payment_method_title, items: live.line_items.map(i => ({ name: i.name, quantity: i.quantity })) } };
  const o = DEMO_ORDERS[String(order_id)];
  return o ? { source: 'demo-catalogue', order: o } : { source: 'demo-catalogue', error: 'رقم الطلب غير موجود. جرّب 1042 أو 1043 في الديمو.' };
}
export const TOOLS = [
  { name: 'search_products', title: 'Search products', annotations: { readOnlyHint: true }, description: 'Search the store catalogue. Returns live price (EGP), stock and description. Always use before quoting any price.', inputSchema: { type: 'object', properties: { query: { type: 'string' }, limit: { type: 'integer', minimum: 1, maximum: 10 } } } },
  { name: 'check_stock', title: 'Check stock', annotations: { readOnlyHint: true }, description: 'Check stock and current price for one product by id or Arabic name.', inputSchema: { type: 'object', properties: { product_id: { type: 'integer' }, name: { type: 'string' } } } },
  { name: 'delivery_cod_info', title: 'Delivery and COD', annotations: { readOnlyHint: true }, description: 'Delivery zones, fees, times, free-shipping threshold and cash-on-delivery availability.', inputSchema: { type: 'object', properties: {} } },
  { name: 'order_status', title: 'Order status', annotations: { readOnlyHint: true }, description: 'Look up an order by its number: status, total, payment method, items.', inputSchema: { type: 'object', properties: { order_id: { type: 'string' } }, required: ['order_id'] } },
];
export const HANDLERS = { search_products: searchProducts, check_stock: checkStock, delivery_cod_info: deliveryInfo, order_status: orderStatus };
