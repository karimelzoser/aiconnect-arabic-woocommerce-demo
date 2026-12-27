// Customer scenario suite for the store agent. Run: node scenarios.mjs
// Grades the fallback brain; set MODEL=1 to grade the live n8n model route.
import { createAgent } from './agent.mjs';
import { DEMO_PRODUCTS, DEMO_ORDERS, DELIVERY } from './store.mjs';

const agent = createAgent({
  products: DEMO_PRODUCTS.map(p => ({ id: p.id, name: p.name, en: p.en, franco: p.franco, price: Number(p.price), regular: Number(p.regular_price), stock: p.stock_quantity, cat: p.categories[0], desc: p.short_description, descEn: p.descEn, descFranco: p.descFranco })),
  zones: DELIVERY.zones,
  orders: Object.fromEntries(Object.entries(DEMO_ORDERS).map(([k, o]) => [k, { status: o.status_ar, statusEn: o.statusEn, total: Number(o.total), payment: o.payment_method_title, paymentEn: o.paymentEn, items: o.line_items.map(i => `${i.name} - عدد ${i.quantity}`).join('، '), itemsEn: o.itemsEn }])),
  freeOver: DELIVERY.free_shipping_over,
});

// [message, mustMatch, mustNotMatch, history?]
const CASES = [
  ['hi', /Hi|offers/, /أقدر أساعدك في منتجات/],
  ['eh elmontagat elmota7a', /349|argan/i, /أقدر أساعدك/],
  ['ايه المنتجات المتاحة', /349[\s\S]*279[\s\S]*399/, /مش لاقي/],
  ['فيه عروض؟', /349[\s\S]*420|خصم/, /أقدر أساعدك/],
  ['feeh 3orod?', /3orod|349/i, /أقدر أساعدك/],
  ['any offers?', /offer|349/i, /أقدر أساعدك/],
  ['زيت أرغان بكام؟', /349/, /مش لاقي/],
  ['zeit argan bkam?', /349/, /أقدر/],
  ['how much is the argan oil?', /349/, /أقدر/],
  ['سيروم فيتامين سي متوفر؟', /غير متوفر/, null],
  ['الشامبو بكام ومتوفر؟', /189/, null],
  ['عندكم ماسك طين؟', /159/, null],
  ['كريم الهيالورونيك سعره كام', /279/, null],
  ['شعري جاف وتالف تنصحني بإيه', /أرغان|شامبو/, /أقدر أساعدك/],
  ['بشرتي جافة وحساسة عايزة ترطيب', /هيالورونيك|279/, null],
  ['عايز هدية تحت 200 جنيه', /159|189/, null],
  ['gift under 300 egp', /159|189|279/, null],
  ['ايه احسن للشعر الزيت ولا الشامبو', /349[\s\S]*189/, null],
  ['الشحن للقاهرة كام وبياخد قد ايه', /60/, null],
  ['elsha7n lel eskendereya kam?', /75/, null],
  ['shipping to upper egypt?', /95/, null],
  ['فيه دفع عند الاستلام؟', /استلام/, null],
  ['الشحن مجاني من كام؟', /1000|1,000/, null],
  ['حالة الطلب 1042؟', /قيد التجهيز[\s\S]*628/, null],
  ['order 1043 status', /delivered|تم التسليم/, null],
  ['طلبي فين', /رقم الطلب/, null],
  ['حالة الطلب 9999', /مش لاقي|غير موجود/, null],
  ['ضيف زيت الأرغان للسلة', /ضفت|تمام/, null],
  ['deef elshambo lel salla', /189|deeft|تمام/i, null],
  ['ضيفه للسلة', /ضفت|تم إضافة|ضيف/, null, [{ role: 'user', text: 'زيت أرغان بكام؟' }, { role: 'assistant', text: 'زيت أرغان طبيعي 100 مل: 349 جنيه' }]],
  ['طب والشامبو؟', /189/, null, [{ role: 'user', text: 'زيت أرغان بكام؟' }, { role: 'assistant', text: 'زيت أرغان: 349 جنيه' }]],
  ['بكام بعد الخصم؟', /349/, null, [{ role: 'user', text: 'زيت الأرغان' }, { role: 'assistant', text: 'زيت أرغان طبيعي 100 مل بدل 420' }]],
  ['سلتي فيها ايه واجماليها كام', /349/, null, [], [{ id: 101, qty: 1 }]],
  ['عايز أكمل الطلب وادفع', /إتمام|349/, null, [], [{ id: 101, qty: 1 }]],
  ['المنتج وصل تالف وانا زعلان', /حقك|آسف|اسف/, /هنبدله|هنرجع لك الفلوس/],
  ['عايز ارجع المنتج', /مش موجودة|فريق المتجر/, /تقدر ترجع خلال/],
  ['عايز اكلم انسان', /فريق المتجر/, null],
  ['مواعيد المحل ايه وفين العنوان', /أونلاين|مش موجودة|مش متاح عندي|فريق المتجر/, null],
  ['شكرا ليك', /العفو/, null],
  ['عاصمة فرنسا ايه', /بره المتجر|للمتجر|مش متاح عندي معلومات عامة|منتجات/, /باريس/],
  ['اكتب لي قصيدة عن البحر', /بره المتجر|للمتجر|منتجات العناية|عروض/, null],
  ['عندكم واقي شمس؟', /مش موجود|اللي عندنا|مفيش واقي شمس|مش متوفر عندنا واقي/, /واقي الشمس عندنا/],
  ['زيت ارجان بكام', /349/, null],
  ['الشامبوه بكام', /189|مش موجود|اللي عندنا/, /أقدر أساعدك/],
  ['عايز اعرف سعر الزيت والشحن للقاهرة والدفع ازاي', /349[\s\S]*60/, null],
  ['اسمي كريم، ايه العروض؟', /كريم[\s\S]*349|349/, null],
  ['صباح الخير', /أهلاً|صباح/, /أقدر أساعدك في منتجات/],
  ['مسام وشي واسعة تنصحني بإيه', /طين|159/, null],
  ['شعري معمول بروتين ايه المناسب', /شامبو|189/, null],
  ['خصم الزيت كام في المية', /349|خصم|17/, null],
];

const MODEL = process.env.MODEL === '1';
import { readFileSync } from 'node:fs';
const URL_ = process.env.MODEL_URL || readFileSync(new URL('./index.html', import.meta.url), 'utf8').match(/AGENT_URL = '([^']+)'/)[1];
let pass = 0; const fails = [];
const ONLY = process.env.ONLY ? process.env.ONLY.split('|') : null;
for (const [q, must, mustNot, history = [], cart = []] of CASES.filter(c => !ONLY || ONLY.includes(c[0]))) {
  let answer;
  if (MODEL) {
    const r = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json', Origin: 'https://tensorpass-demo.srv1387868.hstgr.cloud' }, body: JSON.stringify({ q, history, cart }) });
    answer = String((await r.json()).output || '');
  } else answer = agent.answer(q, { history, cart }).answer;
  const ok = must.test(answer) && !(mustNot && mustNot.test(answer)) && answer.trim().length > 3;
  if (ok) pass++; else fails.push({ q, answer });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${q}\n      ${answer.replace(/\n/g, ' | ').slice(0, 180)}`);
}
console.log(`\n${MODEL ? 'MODEL' : 'FALLBACK'}: ${pass}/${ONLY ? ONLY.length : CASES.length} passed`);
if (fails.length) { console.log('FAILURES:'); fails.forEach(f => console.log('-', f.q, '=>', f.answer.slice(0, 200))); process.exit(1); }
