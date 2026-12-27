// Store assistant brain shared by the server fallback and the page itself.
// Understands Egyptian Arabic, Franco-Arabic (Arabizi) and English, keeps
// conversation context, and only ever quotes catalogue data it was given.
export function createAgent({ products, zones, orders, freeOver }) {
  const P = products.map(p => ({
    id: p.id, name: p.name, price: p.price, regular: p.regular ?? p.price,
    stock: p.stock, cat: p.cat || '', desc: p.desc || '', descEn: p.descEn, descFranco: p.descFranco,
    en: p.en || p.name, franco: p.franco || p.name,
  }));
  const byId = id => P.find(p => p.id === Number(id));

  // Franco-Arabic words Egyptians actually type, mapped to Arabic keywords.
  const FRANCO = {
    eh: 'ايه', eih: 'ايه', fe: 'فيه', feeh: 'فيه', fein: 'فين', fen: 'فين',
    montagat: 'منتجات', montag: 'منتج', elmota7a: 'المتاحة', mota7a: 'متاحة',
    mota7: 'متاح', mawgood: 'موجود', mawgoda: 'موجودة', bkam: 'بكام', bekام: 'بكام',
    se3r: 'سعر', else3r: 'السعر', '3orod': 'عروض', '3ard': 'عرض', khasm: 'خصم',
    el5asm: 'الخصم', sha7n: 'شحن', elsha7n: 'الشحن', tawseel: 'توصيل',
    talab: 'طلب', eltalab: 'الطلب', ordery: 'طلبي', daf3: 'دفع', eldaF3: 'الدفع',
    estelam: 'استلام', cash: 'كاش', cart: 'سلة', salla: 'سلة', elsalla: 'السلة',
    deef: 'ضيف', dif: 'ضيف', elshambo: 'شامبو', elshampoo: 'شامبو', elzeit: 'زيت', elcream: 'كريم', elserum: 'سيروم', lel: 'ل', '7ot': 'حط', argan: 'أرغان', shampoo: 'شامبو',
    shambo: 'شامبو', serum: 'سيروم', cream: 'كريم', mask: 'ماسك', teen: 'طين',
    sha3r: 'شعر', sha3ry: 'شعري', bashra: 'بشرة', bashrety: 'بشرتي',
    gaff: 'جاف', gaffa: 'جافة', talef: 'تالف', tarteeb: 'ترطيب', moratteb: 'مرطب',
    hafte7: 'تفتيح', nadara: 'نضارة', masam: 'مسام', hedya: 'هدية', hadeya: 'هدية',
    a7san: 'احسن', afdal: 'افضل', ansa7ny: 'انصحني', tansahny: 'تنصحني',
    '3ayez': 'عايز', '3ayza': 'عايزة', momken: 'ممكن', shokran: 'شكرا', merci: 'شكرا',
    tamam: 'تمام', tayeb: 'طيب', tab: 'طب', w: 'و', wala: 'ولا', aw: 'او',
    kebeer: 'كبير', soghayar: 'صغير', ra5ees: 'رخيص', ghali: 'غالي',
    budget: 'ميزانية', meezanya: 'ميزانية', ta7t: 'تحت', fo2: 'فوق',
    kahera: 'القاهرة', qahera: 'القاهرة', giza: 'الجيزة', eskendereya: 'اسكندرية',
    alex: 'اسكندرية', sa3eed: 'الصعيد', mansoura: 'المنصورة', tanta: 'طنطا',
    rag3: 'ارجاع', estebdal: 'استبدال', maraga3a: 'مرتجع', daman: 'ضمان',
    maw3eed: 'مواعيد', ma7al: 'محل', '3enwan': 'عنوان', foroo3: 'فروع',
    moshkela: 'مشكلة', za3lan: 'زعلان', we7esh: 'وحش', baz: 'باظ',
    ensan: 'انسان', bashar: 'بشر', mowazaf: 'موظف', kalemny: 'كلمني',
    esmy: 'اسمي', ana: 'انا', hello: 'اهلا', hi: 'اهلا', salam: 'سلام',
    ezayak: 'ازيك', '3amel': 'عامل', a5barak: 'اخبارك', saba7: 'صباح', masa: 'مساء',
    delwa2ty: 'دلوقتي', emta: 'امتى', haywsal: 'هيوصل', ywsal: 'يوصل',
    ayam: 'ايام', youm: 'يوم', gineih: 'جنيه', geneh: 'جنيه', egp: 'جنيه',
    offer: 'عروض', offers: 'عروض', discount: 'خصم', sale: 'عروض',
    products: 'منتجات', product: 'منتج', available: 'متاحة', price: 'سعر',
    shipping: 'شحن', delivery: 'توصيل', payment: 'دفع', order: 'طلب',
    status: 'حالة', track: 'تتبع', return: 'ارجاع', exchange: 'استبدال',
    gift: 'هدية', recommend: 'انصحني', best: 'احسن', dry: 'جاف', hair: 'شعر',
    skin: 'بشرة', damaged: 'تالف', moisturizer: 'مرطب', brightening: 'تفتيح',
    pores: 'مسام', cheap: 'رخيص', under: 'تحت', thanks: 'شكرا', thank: 'شكرا',
    human: 'انسان', agent: 'موظف', hours: 'مواعيد', location: 'عنوان',
    where: 'فين', when: 'امتى', how: 'ازاي', much: 'بكام', add: 'ضيف',
    total: 'اجمالي', checkout: 'ادفع', buy: 'اشتري', want: 'عايز',
  };
  const ALIASES = [
    [101, /أرغان|ارجان|argan|زيت/], [102, /هيالورونيك|هيالورونك|مرطب|hyaluronic/],
    [103, /فيتامين|سيروم|vitamin|serum/], [104, /شامبو|shampoo|سلفات/],
    [105, /ماسك|طين|clay|mask/],
  ];

  const norm = s => String(s || '').toLowerCase()
    .replace(/[ً-ٰٟ]/g, '').replace(/ـ/g, '')
    .replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim();
  // Intent text: original plus Franco/English words translated, so one set
  // of Arabic patterns covers every way customers type.
  function intentText(q) {
    const extra = norm(q).split(/[^a-z0-9]+/).filter(Boolean)
      .map(w => FRANCO[w]).filter(Boolean);
    return norm(q) + ' ' + extra.join(' ');
  }
  function langOf(q) {
    const t = norm(q);
    const latin = (t.match(/[a-z]/g) || []).length, arabic = (t.match(/[؀-ۿ]/g) || []).length;
    if (!latin || arabic > latin) return 'ar';
    const francoHits = t.split(/[^a-z0-9]+/).filter(w => FRANCO[w] && !/^(hi|hello|thanks|thank|offer|offers|discount|sale|products|product|available|price|shipping|delivery|payment|order|status|return|exchange|gift|best|dry|hair|skin|cheap|under|human|agent|hours|location|where|when|how|much|add|total|checkout|buy|want|cart|budget|alex|cash|egp|argan|shampoo|serum|cream|mask)$/.test(w)).length;
    return francoHits ? 'franco' : 'en';
  }
  const money = (n, lang) => lang === 'en' ? `EGP ${n}` : `${n} جنيه`;
  const pname = (p, lang) => lang === 'en' ? p.en : lang === 'franco' ? p.franco : p.name;
  const stockLine = (p, lang) => p.stock === 0
    ? (lang === 'en' ? 'out of stock' : lang === 'franco' ? 'mesh mota7 delwa2ty' : 'غير متوفر حالياً')
    : (lang === 'en' ? `in stock (${p.stock})` : lang === 'franco' ? `mota7 (${p.stock})` : `متوفر (${p.stock} قطعة)`);
  const priceLine = (p, lang) => `${money(p.price, lang)}${p.regular > p.price ? (lang === 'en' ? ` instead of ${money(p.regular, lang)}` : lang === 'franco' ? ` badal ${money(p.regular, lang)}` : ` بدل ${money(p.regular, lang)}`) : ''}`;
  const listLine = (p, lang) => `- ${pname(p, lang)}: ${priceLine(p, lang)} - ${stockLine(p, lang)}`;

  function findProducts(t) {
    const hits = [];
    for (const [id, re] of ALIASES) if (re.test(t)) hits.push(byId(id));
    return hits;
  }
  function lastProduct(history) {
    for (let i = (history || []).length - 1; i >= 0; i--) {
      const hits = findProducts(intentText(history[i].text || ''));
      if (hits.length) return hits[hits.length - 1];
    }
    return null;
  }
  function customerName(q, history) {
    const all = [...(history || []).map(h => h.text || ''), q].join(' ');
    const m = all.match(/(?:اسمي|انا اسمي|my name is|esmy)\s+([؀-ۿa-zA-Z]{2,20})/i);
    return m && !/^(عايز|عايزة|بدور|بسأل|بسال)$/.test(m[1]) ? m[1] : null;
  }

  function answer(q, ctx = {}) {
    const history = ctx.history || [], cart = ctx.cart || [];
    const lang = langOf(q), t = intentText(q), raw = norm(q);
    const name = customerName(q, history);
    const hello = name ? (lang === 'en' ? `, ${name}` : ` يا ${name}`) : '';
    const mentioned = findProducts(t);
    const context = mentioned[0] || lastProduct(history);
    const has = re => re.test(t);
    const parts = [];
    let action = null, product = context;

    const cartTotal = () => cart.reduce((s, i) => s + (byId(i.id)?.price || 0) * i.qty, 0);
    const offers = P.filter(p => p.regular > p.price);
    const offersText = () => {
      const live = offers.filter(p => p.stock > 0), gone = offers.filter(p => p.stock === 0);
      if (lang === 'en') return `Yes, these are on offer right now:\n${live.map(p => `- ${p.en}: ${priceLine(p, lang)}, you save ${money(p.regular - p.price, lang)} (${Math.round((1 - p.price / p.regular) * 100)}% off) - ${stockLine(p, lang)}`).join('\n')}${gone.length ? `\n${gone.map(p => p.en).join(', ')} is discounted too but out of stock.` : ''}\nWant me to add one to your cart?`;
      if (lang === 'franco') return `Aywa, feeh 3orod delwa2ty:\n${live.map(p => `- ${p.franco}: ${priceLine(p, lang)}, hatwafar ${money(p.regular - p.price, lang)} (${Math.round((1 - p.price / p.regular) * 100)}% khasm) - ${stockLine(p, lang)}`).join('\n')}\nTe7eb adeef wa7ed lel salla?`;
      return `أيوه، فيه عروض شغالة دلوقتي:\n${live.map(p => `- ${p.name}: ${priceLine(p, lang)}، هتوفر ${money(p.regular - p.price, lang)} (خصم ${Math.round((1 - p.price / p.regular) * 100)}%) - ${stockLine(p, lang)}`).join('\n')}${gone.length ? `\nو${gone.map(p => p.name).join('، ')} عليه خصم بس غير متوفر حالياً.` : ''}\nتحب أضيف لك حاجة منهم للسلة؟`;
    };
    const listText = () => lang === 'en'
      ? `Here is what we have:\n${P.map(p => listLine(p, lang)).join('\n')}\nTell me what you need it for and I will point you to the right one.`
      : lang === 'franco'
        ? `Di elmontagat elmota7a:\n${P.map(p => listLine(p, lang)).join('\n')}\n2olly me7tag eh w ana a2ollak el ansaab.`
        : `دي المنتجات المتاحة عندنا:\n${P.map(p => listLine(p, lang)).join('\n')}\nقولي محتاجه لإيه وأرشح لك الأنسب.`;
    const productText = p => {
      if (lang === 'en') return `${p.en}: ${priceLine(p, lang)}, ${stockLine(p, lang)}. ${p.descEn || p.desc}${p.stock ? '\nWant me to add it to your cart?' : '\nWant the closest alternative?'}`;
      if (lang === 'franco') return `${p.franco}: ${priceLine(p, lang)}, ${stockLine(p, lang)}. ${p.descFranco || p.desc}${p.stock ? '\nAdeefho lel salla?' : '\nTe7eb badel areeb?'}`;
      return `${p.name}: ${priceLine(p, lang)}، ${stockLine(p, lang)}. ${p.desc}${p.stock ? '\nأضيفه لك للسلة؟' : '\nتحب أرشح لك بديل قريب منه؟'}`;
    };
    const shippingText = () => {
      const gov = /اسكندرية|الاسكندرية|دلتا|منصورة|طنطا|محلة/.test(t) ? zones[1]
        : /صعيد|اسيوط|سوهاج|قنا|الاقصر|اسوان|منيا|بني سويف|فيوم|مدن جديدة|تجمع|اكتوبر|زايد/.test(t) ? zones[2]
        : /قاهرة|جيزة|مصر الجديدة|مدينة نصر|معادي/.test(t) ? zones[0] : null;
      if (gov) return lang === 'en'
        ? `Delivery to ${gov.nameEn || gov.name} is ${money(gov.fee, lang)} and takes ${gov.daysEn || gov.days}. Cash or card on delivery, and shipping is free over ${money(freeOver, lang)}.`
        : lang === 'franco'
          ? `Elsha7n le ${gov.nameFranco || gov.name} ${money(gov.fee, lang)} w beyakhod ${gov.daysFranco || gov.days}. Eldaf3 3and elestelam cash aw card, welsha7n magany fo2 ${money(freeOver, lang)}.`
          : `الشحن ل${gov.name} ${money(gov.fee, lang)} وبياخد ${gov.days}. الدفع عند الاستلام كاش أو كارت، والشحن مجاني للطلبات فوق ${money(freeOver, lang)}.`;
      if (lang === 'en') return `Shipping: ${zones.map(z => `${z.nameEn || z.name} ${money(z.fee, lang)} (${z.daysEn || z.days})`).join(', ')}. Free over ${money(freeOver, lang)}, cash or card on delivery. Which governorate are you in?`;
      if (lang === 'franco') return `Elsha7n: ${zones.map(z => `${z.nameFranco || z.name} ${money(z.fee, lang)} (${z.daysFranco || z.days})`).join(', ')}. Magany fo2 ${money(freeOver, lang)}, wel daf3 3and elestelam. Enta fe mo7afza eh?`;
      return `الشحن: ${zones.map(z => `${z.name} ${money(z.fee, lang)} (${z.days})`).join('، ')}. مجاني للطلبات فوق ${money(freeOver, lang)}، والدفع عند الاستلام كاش أو كارت. إنت في محافظة إيه؟`;
    };

    // Complaint / damaged / angry: de-escalate first, whatever else was asked.
    if (has(/زعلان|غضبان|مشكلة|وحش اوي|باظ|وصل تالف|منتج تالف|مكسور|غلط في الطلب|ناقص|اتأخر الطلب|متأخر|شكوى|complaint|angry|damaged|broken|wrong item|late delivery/)) {
      const num = t.match(/\d{3,}/);
      return { tool: 'support', product_id: product?.id, answer: lang === 'en'
        ? `I am sorry${hello}, that is not the experience we want. ${num ? `I have your order ${num[0]} noted. ` : 'Send me your order number and a photo if something arrived damaged, and '}the store team will review it with you directly. I will not promise an outcome before they check.`
        : `حقك عليا${hello}، دي مش التجربة اللي عايزينها لك. ${num ? `سجلت رقم طلبك ${num[0]}. ` : 'ابعت لي رقم الطلب وصورة لو حاجة وصلت تالفة، و'}فريق المتجر هيراجع معاك بنفسه. مش هاوعدك بنتيجة قبل ما يراجعوا.` };
    }
    if (has(/ارجاع|ارجع|استرجاع|استرجع|استبدال|مرتجع|return|exchange|refund/)) {
      return { tool: 'support', answer: lang === 'en'
        ? `I do not have the returns policy in my store data, so I will not guess it. Send me your order number and what happened, and the store team will confirm the exact steps with you.`
        : `سياسة الإرجاع والاستبدال مش موجودة في البيانات اللي عندي، فمش هاخمنها لك. ابعت لي رقم الطلب وإيه اللي حصل، وفريق المتجر هيأكد لك الخطوات بالظبط.` };
    }
    if (has(/اكلم انسان|انسان يكلمني|بشر يكلمني|موظف|حد يكلمني|كلمني|human|real person|someone call/)) {
      return { tool: 'handoff', answer: lang === 'en'
        ? `Of course. I have noted that you want a person from the store team. Meanwhile I can still answer prices, stock, shipping and order status here if you need anything.`
        : `حاضر، سجلت إنك عايز حد من فريق المتجر يكلمك. ولو احتجت سعر أو مخزون أو شحن أو حالة طلب على ما يتواصلوا، أنا موجود هنا.` };
    }
    if (has(/مواعيد|ساعات العمل|بتفتحوا|بتقفلوا|عنوان|فين المحل|فروع|مكانكم|hours|location|address|branch/) && !has(/شحن|توصيل|هيوصل|يوصل/)) {
      return { tool: 'store_info', answer: lang === 'en'
        ? `We sell online here, and I do not have branch hours or an address in my data. Delivery covers all governorates with cash on delivery. Tell me your governorate and I will give you the fee and time.`
        : `إحنا بنبيع أونلاين من هنا، ومواعيد أو عنوان فرع مش موجودة في البيانات اللي عندي. التوصيل لكل المحافظات والدفع عند الاستلام. قولي محافظتك وأقولك الشحن والمدة.` };
    }

    // Add to cart through chat, with context ("ضيفه", "add it", "deef elshambo").
    const wantsAdd = has(/ضيف|اضف|أضف|حط|زود|add|deef|حطه|ضيفه|ضيفها/);
    if (wantsAdd && context) {
      if (context.stock === 0) return { tool: 'cart', product_id: context.id, answer: lang === 'en' ? `${context.en} is out of stock, so I cannot add it. ${productText(P.find(p => p.stock > 0 && p.cat === context.cat) || P[0])}` : `${context.name} غير متوفر حالياً فمش هقدر أضيفه. ${productText(P.find(p => p.stock > 0 && p.cat === context.cat) || P[0])}` };
      const qtyM = t.match(/(?:عدد|qty|x)\s*(\d)|(\d)\s*(?:قطعة|قطع|واحد|اتنين)/);
      const qty = Math.min(context.stock, qtyM ? Number(qtyM[1] || qtyM[2]) : 1);
      action = { type: 'add_to_cart', product_id: context.id, qty };
      const newTotal = cartTotal() + context.price * qty;
      return { tool: 'cart', action, product_id: context.id, answer: lang === 'en'
        ? `Done, added ${qty} x ${context.en} to your cart. Cart total is now ${money(newTotal, lang)} before shipping${newTotal >= freeOver ? ', and shipping is free' : `, ${money(freeOver - newTotal, lang)} away from free shipping`}. Want to check out or keep browsing?`
        : lang === 'franco'
          ? `Tamam, deeft ${qty} ${context.franco} lel salla. El egmaly delwa2ty ${money(newTotal, lang)} abl elsha7n${newTotal >= freeOver ? ', welsha7n magany' : `, fadlak ${money(freeOver - newTotal, lang)} welsha7n yeb2a magany`}. Tekammel daf3 wala tekammel tasawwo2?`
          : `تمام، ضفت ${qty} من ${context.name} للسلة. إجمالي السلة دلوقتي ${money(newTotal, lang)} قبل الشحن${newTotal >= freeOver ? '، والشحن بقى مجاني' : `، وفاضل لك ${money(freeOver - newTotal, lang)} والشحن يبقى مجاني`}. تكمل الدفع ولا تكمل تسوق؟` };
    }
    if (has(/سلتي|السلة فيها|اجمالي السلة|حساب السلة|cart total|my cart/) && !wantsAdd) {
      if (!cart.length) return { tool: 'cart', answer: lang === 'en' ? 'Your cart is empty. Want me to show the offers or recommend something?' : 'سلتك فاضية لسه. تحب تشوف العروض ولا أرشح لك حاجة؟' };
      const lines = cart.map(i => { const p = byId(i.id); return p ? `- ${pname(p, lang)} x${i.qty}: ${money(p.price * i.qty, lang)}` : ''; }).filter(Boolean);
      return { tool: 'cart', answer: `${lang === 'en' ? 'Your cart' : 'سلتك'}:\n${lines.join('\n')}\n${lang === 'en' ? 'Total before shipping' : 'الإجمالي قبل الشحن'}: ${money(cartTotal(), lang)}.` };
    }

    // Order status.
    const orderNum = t.match(/\d{3,}/);
    if ((has(/طلب|اوردر|order|تتبع|track/) && orderNum) || (orderNum && has(/حالة|فين|وصل|status|where/))) {
      const o = orders[orderNum[0]];
      if (!o) return { tool: 'order_status', answer: lang === 'en' ? `I cannot find order ${orderNum[0]}. Check the number from your confirmation message, or try 1042 in this demo.` : `مش لاقي طلب برقم ${orderNum[0]}. راجع الرقم من رسالة التأكيد، أو جرّب 1042 في الديمو ده.` };
      return { tool: 'order_status', answer: lang === 'en'
        ? `Order ${orderNum[0]} is ${o.statusEn || o.status}. Total ${money(o.total, lang)}, payment: ${o.paymentEn || o.payment}. Items: ${o.itemsEn || o.items}.`
        : `طلبك رقم ${orderNum[0]} حالته: ${o.status}. الإجمالي ${money(o.total, lang)}، والدفع: ${o.payment}. المنتجات: ${o.items}.` };
    }
    if (has(/حالة الطلب|طلبي فين|الطلب فين|تتبع الطلب|order status|track my/) && !orderNum) {
      return { tool: 'order_status', answer: lang === 'en' ? 'Send me the order number and I will check it right away. In this demo you can try 1042.' : 'ابعت لي رقم الطلب وأشوفه لك على طول. في الديمو ده تقدر تجرب 1042.' };
    }

    if (has(/اكمل الطلب|أكمل الطلب|ادفع دلوقتي|عايز ادفع|checkout|buy now|complete.*order/)) {
      if (cart.length) return { tool: 'checkout', action: { type: 'checkout' }, answer: lang === 'en' ? `Your cart total is ${money(cartTotal(), lang)} before shipping. Opening checkout for you now.` : `إجمالي سلتك ${money(cartTotal(), lang)} قبل الشحن. هفتح لك إتمام الطلب دلوقتي.` };
      return { tool: 'checkout', answer: lang === 'en' ? 'Your cart is empty. Tell me which product and I will add it, then open checkout.' : 'سلتك فاضية. قولي المنتج اللي عايزه وأضيفه لك وبعدين أفتح إتمام الطلب.' };
    }
    // Multi-question: answer each part instead of picking one.
    const asksOffers = has(/عروض|خصم|تخفيض|اوفر|offer|discount|sale/);
    const asksList = has(/منتجات|المتاحة|المتاح|عندكم ايه|عندكم إيه|بتبيعوا|كتالوج|قائمة|products|what do you (have|sell)/) && !mentioned.length;
    const asksShipping = has(/شحن|توصيل|هيوصل|يوصل امتى|مدة التوصيل|shipping|delivery/);
    const asksPayment = has(/دفع|استلام|كاش|كارت|فيزا|انستاباي|payment|cod|visa|instapay/);
    const asksRecommend = has(/انصحني|تنصحني|ترشح|رشح|احسن|افضل|مناسب|محتاج|عايز حاجة|هدية|recommend|best|gift|suggest/);
    const budgetM = t.match(/(?:تحت|اقل من|ميزانية|معايا|under|budget|max)\s*(\d{2,5})/) || t.match(/(\d{2,5})\s*(?:جنيه|geneh|egp)/);
    const needHair = has(/شعر|hair/), needSkin = has(/بشر|وشي|وش|skin|face/);
    const needDry = has(/جاف|جافة|تالف|هايش|تقصف|dry|damaged|frizzy/);

    if (asksOffers) parts.push(offersText());
    if (asksList && !asksOffers) parts.push(listText());

    if (mentioned.length >= 2 && has(/ولا|احسن|افضل|فرق|مقارنة|compare|better|or/)) {
      const [a, b] = mentioned;
      parts.push(lang === 'en'
        ? `${a.en}: ${priceLine(a, lang)}, ${stockLine(a, lang)}. ${a.descEn || a.desc}\n${b.en}: ${priceLine(b, lang)}, ${stockLine(b, lang)}. ${b.descEn || b.desc}\nIf it is for hair, take the ${a.cat.includes('شعر') ? a.en : b.en}; for skin, the other one fits better.`
        : `${a.name}: ${priceLine(a, lang)}، ${stockLine(a, lang)}. ${a.desc}\n${b.name}: ${priceLine(b, lang)}، ${stockLine(b, lang)}. ${b.desc}\nلو للشعر خد ${a.cat.includes('شعر') ? a.name : b.name}، ولو للبشرة التاني أنسب.`);
    } else if (asksRecommend || ((needHair || needSkin || needDry) && !mentioned.length) || (budgetM && has(/عايز|محتاج|هدية|حاجة|منتج|want|gift/))) {
      let pool = P.filter(p => p.stock > 0);
      if (needHair) pool = pool.filter(p => p.cat.includes('شعر'));
      if (needSkin) pool = pool.filter(p => p.cat.includes('بشرة'));
      if (budgetM) { const under = pool.filter(p => p.price <= Number(budgetM[1])); if (under.length) pool = under; }
      const specific = has(/بروتين|كيراتين|keratin|protein/) ? byId(104)
        : has(/مسام|pores/) ? byId(105)
        : needSkin && has(/ترطيب|جاف|حساس|moistur|dry/) ? byId(102)
        : needHair && needDry ? byId(101) : null;
      pool.sort((a, b) => (b.regular - b.price) - (a.regular - a.price) || a.price - b.price);
      if (specific && specific.stock > 0 && (!budgetM || specific.price <= Number(budgetM[1]))) pool = [specific, ...pool.filter(p => p.id !== specific.id)];
      const pick = pool[0] || P[0]; product = pick;
      parts.push(lang === 'en'
        ? `For that I would take ${pick.en}: ${priceLine(pick, lang)}, ${stockLine(pick, lang)}. ${pick.descEn || pick.desc}\nWant me to add it to your cart?`
        : lang === 'franco'
          ? `Le keda ansa7ak be ${pick.franco}: ${priceLine(pick, lang)}, ${stockLine(pick, lang)}. ${pick.descFranco || pick.desc}\nAdeefho lel salla?`
          : `للي بتقوله أرشح لك ${pick.name}: ${priceLine(pick, lang)}، ${stockLine(pick, lang)}. ${pick.desc}\nأضيفه لك للسلة؟`);
    } else if (mentioned.length === 1 && !asksOffers) {
      parts.push(productText(mentioned[0]));
    } else if (!mentioned.length && context && has(/بكام بعد الخصم|بعد الخصم|سعره|بكام|متوفر|موجود|details|price|stock/) && history.length) {
      parts.push(productText(context));
    }

    if (asksShipping || (asksPayment && !parts.length)) parts.push(shippingText());
    else if (asksPayment && parts.length) parts.push(lang === 'en'
      ? 'Payment is cash or card on delivery, or online at checkout.'
      : 'الدفع كاش أو كارت عند الاستلام، أو أونلاين وانت بتكمل الطلب.');

    if (parts.length) return { tool: asksOffers ? 'offers' : 'search_products', product_id: product?.id, answer: parts.join('\n\n') };

    if (has(/^(hi|hello|hey|اهلا|سلام|صباح|مساء|ازيك|عامل ايه|اخبارك)/) || raw.length <= 12 && has(/اهلا|سلام|hi|hello/)) {
      const again = history.some(h => /أهلاً بيك|اهلا بيك|Hi there/.test(h.text || ''));
      return { tool: 'greeting', answer: lang === 'en'
        ? `Hi there${hello}. Looking for something for hair or skin, or shall I show you today's offers?`
        : lang === 'franco'
          ? `Ahlan${hello}. Bedawwar 3ala 7aga lel sha3r wala elbashra, wala awarrik 3orod elnaharda?`
          : again ? `أهلاً بيك تاني${hello}. تحب نكمل من العروض ولا تدور على حاجة معينة؟`
            : `أهلاً بيك${hello} في متجر نورا. بتدور على حاجة للشعر ولا البشرة، ولا أوريك عروض النهاردة؟` };
    }
    if (has(/شكرا|تسلم|تمام كده|thanks|thank you|merci/)) {
      return { tool: 'thanks', answer: lang === 'en' ? `Any time${hello}. If you need anything else, I am here.` : `العفو${hello}، أي وقت. لو احتجت حاجة تانية أنا موجود.` };
    }
    if (has(/اشتري|اكمل الطلب|ادفع دلوقتي|checkout|buy now|complete.*order/)) {
      if (cart.length) return { tool: 'checkout', action: { type: 'checkout' }, answer: lang === 'en' ? `Your cart total is ${money(cartTotal(), lang)} before shipping. Opening checkout for you now.` : `إجمالي سلتك ${money(cartTotal(), lang)} قبل الشحن. هفتح لك إتمام الطلب دلوقتي.` };
      return { tool: 'checkout', answer: lang === 'en' ? 'Your cart is empty. Tell me which product and I will add it, then open checkout.' : 'سلتك فاضية. قولي المنتج اللي عايزه وأضيفه لك وبعدين أفتح إتمام الطلب.' };
    }
    // Named thing we do not sell: say so and show what exists.
    if (has(/عندكم|فيه|موجود|بكام|سعر|منتج|كريم|زيت|غسول|صن بلوك|واقي|عطر|برفان|مكياج|روج|فاونديشن/)) {
      return { tool: 'search_products', answer: (lang === 'en'
        ? `That one is not in our catalogue. Here is what we do have:\n${P.map(p => listLine(p, lang)).join('\n')}`
        : `ده مش موجود عندنا حالياً. اللي عندنا:\n${P.map(p => listLine(p, lang)).join('\n')}\nتحب أرشح لك أقرب حاجة للي بتدور عليه؟`) };
    }
    // Truly off-topic: one short redirect, never the same twice.
    const usedRedirect = history.some(h => /بره المتجر|outside the store/.test(h.text || ''));
    return { tool: 'off_topic', answer: lang === 'en'
      ? (usedRedirect ? 'I can only help with the store here: products, offers, shipping and orders. What are you looking for?' : 'That is outside the store, so I cannot help with it here. For products, offers, shipping or an order, I am all yours.')
      : (usedRedirect ? 'أنا هنا للمتجر بس: منتجات وعروض وشحن وطلبات. بتدور على إيه؟' : 'ده بره المتجر فمش هقدر أساعد فيه هنا. لكن منتجات أو عروض أو شحن أو طلب، أنا معاك.') };
  }
  return { answer };
}
