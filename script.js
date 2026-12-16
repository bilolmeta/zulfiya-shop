/* =========================================================
   ZULFIYA SHOP — script.js
   Savatcha, sevimlilar va buyurtmalar LocalStorage'da saqlanadi.
   ========================================================= */
'use strict';

/* ---------------------------------------------------------
   1. YORDAMCHI FUNKSIYALAR
   --------------------------------------------------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      /* LocalStorage mavjud emas — sayt baribir ishlayveradi */
    }
  }
};

const KEYS = {
  cart: 'zulfiya_cart',
  fav: 'zulfiya_favorites',
  orders: 'zulfiya_orders'
};

const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const money = n => fmt(n) + " so'm";
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s).toLowerCase().replace(/[ʻʼ’‘`´]/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const pad = n => String(n).padStart(2, '0');

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/* ---------------------------------------------------------
   2. MA'LUMOTLAR
   --------------------------------------------------------- */
const CATEGORIES = [
  { id: 'yuz',      name: 'Yuz parvarishi',           emoji: '🧴', makeup: false },
  { id: 'lab',      name: "Lab bo'yoqlari",           emoji: '💄', makeup: true },
  { id: 'tush',     name: "Tush va ko'z kosmetikasi", emoji: '👁️', makeup: true },
  { id: 'tonal',    name: 'Tonal kremlar',            emoji: '🫧', makeup: true },
  { id: 'atir',     name: 'Atirlar',                  emoji: '🌸', makeup: false },
  { id: 'shampun',  name: 'Shampunlar',               emoji: '🧼', makeup: false },
  { id: 'soch',     name: 'Soch parvarishi',          emoji: '💆‍♀️', makeup: false },
  { id: 'krem',     name: 'Kremlar',                  emoji: '🫙', makeup: false },
  { id: 'niqob',    name: 'Niqoblar',                 emoji: '🧖‍♀️', makeup: false },
  { id: 'manikyur', name: 'Manikyur mahsulotlari',    emoji: '💅', makeup: true },
  { id: 'pardoz',   name: 'Pardoz vositalari',        emoji: '🖌️', makeup: true },
  { id: 'toplam',   name: "Kosmetik to'plamlar",      emoji: '🎁', makeup: false }
];

const CAT_BY_ID = new Map(CATEGORIES.map(c => [c.id, c]));

const CAT_TEXT = {
  yuz: "Terini tozalash, namlash va himoya qilish uchun kundalik parvarish vositasi. Har kuni ishlatish uchun mos.",
  lab: "Boy rang, yoqimli tuzilma va uzoq saqlanish. Lablarni nafis ko'rsatadi.",
  tush: "Kipriklarga hajm va uzunlik beradi, ko'zlarni ifodali qiladi. Kun bo'yi bo'yalib qolmaydi.",
  tonal: "Terini tekis va tabiiy ko'rsatadi, nuqsonlarni yashiradi. Yengil tuzilma, qulay surtiladi.",
  atir: "Nafis va uzoq saqlanadigan hid. Maxsus kunlar va kundalik foydalanish uchun.",
  shampun: "Sochni yumshoq tozalaydi, tabiiy yorqinligini saqlaydi. Har kuni ishlatish mumkin.",
  soch: "Soch tuzilmasini tiklaydi, yumshoqlik va yaltiroqlik beradi.",
  krem: "Terini chuqur namlaydi va yumshatadi. Quruq va normal teri uchun.",
  niqob: "Tez ta'sir qiluvchi parvarish: teriga tarovat va tiniq ko'rinish beradi.",
  manikyur: "Chiroyli va chidamli tirnoq uchun sifatli vositalar.",
  pardoz: "Pardozni mukammal surtish va saqlash uchun zarur asboblar.",
  toplam: "Bir nechta mahsulot bitta qulay to'plamda. Sovg'a uchun ham ajoyib tanlov."
};

/* [kategoriya, nomi, narxi, eski narxi, reyting, sotilgan, yangi(1/0), rasm kalit so'zlari, emoji] */
const RAW = [
  /* Yuz parvarishi */
  ['yuz', 'Garnier Micellar Water 400 ml', 89000, 119000, 4.8, 5200, 0, 'cleanser,skincare', '🧴'],
  ['yuz', 'The Ordinary Niacinamide 10% + Zinc 1% 30 ml', 159000, 199000, 4.8, 3900, 0, 'serum,skincare', '🧪'],
  ['yuz', 'COSRX Advanced Snail 96 Mucin Power Essence 100 ml', 269000, 339000, 4.9, 3100, 1, 'essence,skincare', '🧴'],
  ['yuz', 'La Roche-Posay Anthelios SPF 50+ 50 ml', 289000, 359000, 4.8, 2400, 0, 'sunscreen', '☀️'],

  /* Lab bo'yoqlari */
  ['lab', 'NYX Soft Matte Lip Cream', 99000, 139000, 4.6, 4300, 0, 'lipstick,lips', '💄'],
  ['lab', "L'Oréal Paris Infallible Lipstick", 149000, 199000, 4.7, 2700, 0, 'lipstick', '💄'],
  ['lab', 'Fenty Beauty Gloss Bomb Universal Lip Luminizer', 249000, 319000, 4.8, 2900, 1, 'lipgloss,lips', '💋'],
  ['lab', 'Maybelline SuperStay Matte Ink', 129000, 169000, 4.6, 3600, 0, 'lipstick,makeup', '💄'],

  /* Tush va ko'z */
  ['tush', 'Maybelline Lash Sensational Mascara', 139000, 189000, 4.8, 6100, 0, 'mascara', '👁️'],
  ['tush', 'Essence Lash Princess Mascara', 69000, 99000, 4.7, 5800, 0, 'mascara,eyelashes', '👁️'],
  ['tush', 'NYX Ultimate Shadow Palette', 299000, 389000, 4.7, 1500, 0, 'eyeshadow', '🎨'],
  ['tush', 'Maybelline Tattoo Liner Gel Pencil', 109000, 149000, 4.5, 1700, 0, 'eyeliner', '✏️'],

  /* Tonal kremlar */
  ['tonal', "L'Oréal Paris True Match Foundation", 189000, 249000, 4.7, 3300, 0, 'foundation,makeup', '🫧'],
  ['tonal', 'Maybelline Fit Me Matte + Poreless Foundation', 159000, 209000, 4.7, 4200, 0, 'foundation', '🫧'],
  ['tonal', 'Essence Stay All Day 16h Foundation', 99000, 139000, 4.5, 2200, 1, 'makeup,face', '🫧'],
  ['tonal', 'Catrice HD Liquid Coverage Foundation', 139000, 189000, 4.6, 1600, 0, 'concealer,makeup', '🫧'],

  /* Atirlar */
  ['atir', 'Chanel Coco Mademoiselle EDP 50 ml', 1590000, 1990000, 4.8, 860, 1, 'perfume', '🌸'],
  ['atir', 'Dior Miss Dior EDP 50 ml', 1490000, 1890000, 4.8, 920, 0, 'perfume,bottle', '🌸'],
  ['atir', 'Yves Saint Laurent Libre EDP 50 ml', 1390000, 1750000, 4.8, 780, 0, 'fragrance', '🌸'],
  ['atir', 'Lancôme La Vie Est Belle EDP 50 ml', 1350000, 1690000, 4.7, 690, 0, 'parfum', '🌸'],

  /* Shampunlar */
  ['shampun', 'Dove Intensive Repair Shampoo 400 ml', 69000, 95000, 4.6, 4700, 0, 'shampoo', '🧼'],
  ['shampun', 'Head & Shoulders Classic Clean 400 ml', 79000, 109000, 4.5, 3800, 0, 'shampoo,bottle', '🧼'],
  ['shampun', 'Pantene Pro-V Aqua Light Shampoo 400 ml', 75000, 105000, 4.5, 2600, 0, 'hairwash', '🧼'],
  ['shampun', "Elseve L'Oréal Paris Total Repair 5 Shampoo", 85000, 119000, 4.6, 2900, 0, 'haircare', '🧼'],

  /* Soch parvarishi */
  ['soch', 'Pantene Pro-V Miracles Hair Mask 160 ml', 129000, 169000, 4.7, 3500, 0, 'hairmask', '💆‍♀️'],
  ['soch', "Elseve L'Oréal Paris Extraordinary Oil", 119000, 159000, 4.7, 2800, 0, 'hair,oil', '💆‍♀️'],
  ['soch', 'Schwarzkopf Gliss Kur Soch balzami', 89000, 119000, 4.5, 1700, 0, 'conditioner', '💆‍♀️'],
  ['soch', 'Moroccanoil Treatment Hair Oil 100 ml', 699000, 849000, 4.9, 600, 1, 'argan,oil', '💆‍♀️'],

  /* Kremlar */
  ['krem', 'NIVEA Soft Cream 200 ml', 49000, 69000, 4.8, 6900, 0, 'cream,jar', '🫙'],
  ['krem', 'CeraVe Moisturising Cream 340 g', 249000, 319000, 4.9, 3600, 0, 'moisturizer', '🫙'],
  ['krem', 'Eucerin Urea Repair Plus 5% Lotion', 219000, 279000, 4.7, 1500, 0, 'lotion', '🫙'],
  ['krem', 'Vichy Liftactiv kunduzgi krem 50 ml', 459000, 579000, 4.7, 1100, 1, 'face,cream', '🫙'],

  /* Niqoblar */
  ['niqob', 'Garnier Face Mask Hyaluronic Aloe (mato niqob)', 25000, 39000, 4.6, 7200, 0, 'facemask,sheet', '🧖‍♀️'],
  ['niqob', 'Mediheal Tea Tree Essential Mask', 29000, 45000, 4.7, 5400, 0, 'mask,skincare', '🧖‍♀️'],
  ['niqob', "L'Oréal Paris Pure-Clay Detox Mask", 129000, 169000, 4.6, 2300, 0, 'clay,mask', '🧖‍♀️'],
  ['niqob', 'Innisfree Super Volcanic Pore Clay Mask', 229000, 289000, 4.8, 1400, 0, 'mudmask', '🧖‍♀️'],

  /* Manikyur */
  ['manikyur', 'OPI Nail Lacquer tirnoq laki 15 ml', 220000, 279000, 4.7, 1300, 0, 'nailpolish', '💅'],
  ['manikyur', 'Essie Gel Couture tirnoq laki', 199000, 259000, 4.6, 1000, 0, 'nails,polish', '💅'],
  ['manikyur', "Gel-lak to'plami 12 rang", 189000, 259000, 4.5, 2100, 0, 'manicure', '💅'],
  ['manikyur', "Tirnoq parvarishi to'plami (qaychi, pilka, pushter)", 99000, 149000, 4.5, 1800, 0, 'manicure,tools', '💅'],

  /* Pardoz vositalari */
  ['pardoz', "Pardoz cho'tkalari to'plami 12 dona", 149000, 219000, 4.7, 3100, 0, 'makeupbrush', '🖌️'],
  ['pardoz', 'Beautyblender pardoz gubkasi', 129000, 169000, 4.8, 2600, 1, 'sponge,makeup', '🧽'],
  ['pardoz', 'NYX Matte Finish Setting Spray', 169000, 219000, 4.7, 1900, 0, 'makeup,spray', '💨'],
  ['pardoz', 'Maybelline Fit Me kompakt pudra', 119000, 159000, 4.6, 2500, 0, 'powder,compact', '🪞'],

  /* Kosmetik to'plamlar */
  ['toplam', "Yuz parvarishi sovg'a to'plami", 349000, 459000, 4.8, 1200, 0, 'giftset,skincare', '🎁'],
  ['toplam', "Lab bo'yoqlari to'plami 5 dona", 199000, 279000, 4.6, 1800, 0, 'lipsticks', '🎁'],
  ['toplam', "Sayohat pardoz to'plami (palitra, tush, lab)", 279000, 379000, 4.7, 900, 1, 'makeup,kit', '🎁'],
  ['toplam', "Mini atirlar to'plami 5×10 ml", 399000, 529000, 4.7, 750, 0, 'perfume,set', '🎁']
];

const PRODUCTS = RAW.map((r, i) => {
  const [cat, name, price, old, rating, sold, isNew, kw, emoji] = r;
  return {
    id: i + 1,
    cat, name, price, old, rating, sold, kw, emoji,
    isNew: !!isNew,
    discount: Math.round((1 - price / old) * 100),
    reviews: Math.round(sold * 0.38)
  };
});

const BY_ID = new Map(PRODUCTS.map(p => [p.id, p]));

const DEAL_FROM = 25;       /* chegirma foizi shundan yuqori bo'lsa — "chegirmada" */
const POPULAR_FROM = 3500;  /* shuncha sotilgan bo'lsa — "mashhur" */

const FLAG_TEST = {
  deals: p => p.discount >= DEAL_FROM,
  popular: p => p.sold >= POPULAR_FROM,
  new: p => p.isNew
};

/* ---------------------------------------------------------
   3. IKONKALAR
   --------------------------------------------------------- */
const ICON = {
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
};

/* ---------------------------------------------------------
   4. RASMLAR
   1) loremflickr.com — kalit so'z bo'yicha ochiq Flickr rasmlari
   2) loremflickr.com — boshqa rasm (birinchi kalit so'z bo'yicha)
   3) Ichki SVG rasm (internet bo'lmasa ham hech qachon buzilmaydi)
   --------------------------------------------------------- */
function placeholder(p) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffeaf3"/><stop offset="1" stop-color="#e3c9f6"/></linearGradient></defs>' +
    '<rect width="480" height="480" fill="url(#g)"/>' +
    '<circle cx="240" cy="240" r="150" fill="#ffffff" fill-opacity=".55" stroke="#e0bf6c" stroke-width="4"/>' +
    '<text x="50%" y="52%" font-size="150" text-anchor="middle" dominant-baseline="middle">' + p.emoji + '</text></svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function imageSources(p) {
  const first = p.kw.split(',')[0];
  return [
    'https://loremflickr.com/480/480/' + p.kw + '?lock=' + p.id,
    'https://loremflickr.com/480/480/' + first + '?lock=' + (p.id + 300),
    placeholder(p)
  ];
}

function imgTag(p, eager) {
  return '<img src="' + imageSources(p)[0] + '" alt="' + esc(p.name) + '" data-pid="' + p.id + '" width="480" height="480" ' +
    (eager ? 'loading="eager"' : 'loading="lazy"') + ' decoding="async">';
}

/* Rasm yuklanmasa — keyingi manbaga o'tish (error bubbling qilmaydi, shuning uchun capture) */
document.addEventListener('error', e => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement)) return;

  /* Banner rasmlari: yuklanmasa emoji ko'rsatiladi */
  if (img.dataset.fb) {
    const span = document.createElement('span');
    span.className = 'em';
    span.textContent = img.dataset.fb;
    img.replaceWith(span);
    return;
  }

  if (!img.dataset.pid) return;
  const p = BY_ID.get(Number(img.dataset.pid));
  if (!p) return;
  const step = Number(img.dataset.step || 0) + 1;
  const sources = imageSources(p);
  if (step < sources.length) {
    img.dataset.step = String(step);
    img.src = sources[step];
  }
}, true);

document.addEventListener('load', e => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.dataset.pid) return;
  const box = img.closest('.card-img, .pm-img, .ci-img');
  if (box) box.classList.add('loaded');
}, true);

/* ---------------------------------------------------------
   5. HOLAT (STATE)
   --------------------------------------------------------- */
const FREE_DELIVERY_FROM = 400000;
const DELIVERY_FEE = 20000;

function sanitizeCart(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(i => i && BY_ID.has(Number(i.id)) && Number(i.qty) >= 1)
    .map(i => ({ id: Number(i.id), qty: Math.min(99, Math.floor(Number(i.qty))) }));
}

function sanitizeFavs(list) {
  if (!Array.isArray(list)) return [];
  return Array.from(new Set(list.map(Number))).filter(id => BY_ID.has(id));
}

let cart = sanitizeCart(storage.get(KEYS.cart, []));
let favs = sanitizeFavs(storage.get(KEYS.fav, []));
let orders = storage.get(KEYS.orders, []);
if (!Array.isArray(orders)) orders = [];

const state = {
  view: 'home',
  group: '',        /* '' yoki 'makeup' (Kosmetikalar) */
  cat: 'all',
  q: '',
  sort: 'default',
  min: '',
  max: '',
  deals: false,
  popular: false,
  isNew: false
};

let drawerOpen = false;
let modalOpen = false;
const el = {};

/* ---------------------------------------------------------
   6. MAHSULOT KARTOCHKASI
   --------------------------------------------------------- */
function cartQty(id) {
  const item = cart.find(i => i.id === id);
  return item ? item.qty : 0;
}

function addLabel(q) {
  return q > 0 ? 'Savatda (' + q + ') +' : "Savatchaga qo'shish";
}

function cardHTML(p) {
  const fav = favs.includes(p.id);
  const q = cartQty(p.id);
  return '' +
    '<article class="card">' +
      '<div class="card-img">' +
        '<button type="button" class="img-btn" data-action="view" data-id="' + p.id + '" aria-label="' + esc(p.name) + ' haqida batafsil">' + imgTag(p) + '</button>' +
        '<div class="badges"><span class="badge sale">-' + p.discount + '%</span>' + (p.isNew ? '<span class="badge new">Yangi</span>' : '') + '</div>' +
        '<button type="button" class="fav-btn' + (fav ? ' active' : '') + '" data-action="fav" data-id="' + p.id + '" aria-pressed="' + fav + '" aria-label="' + (fav ? "Sevimlilardan o'chirish" : "Sevimlilarga qo'shish") + '">' + ICON.heart + '</button>' +
      '</div>' +
      '<div class="card-body">' +
        '<span class="card-cat">' + esc(CAT_BY_ID.get(p.cat).name) + '</span>' +
        '<button type="button" class="card-title" data-action="view" data-id="' + p.id + '">' + esc(p.name) + '</button>' +
        '<div class="rating">' + ICON.star + '<b>' + p.rating.toFixed(1) + '</b><span>(' + fmt(p.reviews) + ' baho)</span></div>' +
        '<div class="prices"><span class="price">' + money(p.price) + '</span><span class="old">' + money(p.old) + '</span></div>' +
        '<button type="button" class="btn-add' + (q > 0 ? ' in-cart' : '') + '" data-action="add" data-id="' + p.id + '"><span class="lbl">' + addLabel(q) + '</span></button>' +
      '</div>' +
    '</article>';
}

function renderGrid(target, list) {
  target.innerHTML = list.map(cardHTML).join('');
}

function syncCards() {
  $$('.fav-btn').forEach(b => {
    const on = favs.includes(Number(b.dataset.id));
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? "Sevimlilardan o'chirish" : "Sevimlilarga qo'shish");
  });
  $$('.btn-add').forEach(b => {
    const q = cartQty(Number(b.dataset.id));
    b.classList.toggle('in-cart', q > 0);
    const lbl = $('.lbl', b);
    if (lbl) lbl.textContent = addLabel(q);
  });
}

/* ---------------------------------------------------------
   7. SAHIFALAR VA RENDER
   --------------------------------------------------------- */
function renderCategoryTiles() {
  el.catTiles.innerHTML = CATEGORIES.map(c =>
    '<button type="button" class="cat-tile" data-action="category" data-cat="' + c.id + '">' +
      '<span class="ico">' + c.emoji + '</span><span>' + esc(c.name) + '</span></button>'
  ).join('');
}

function sortList(list, mode) {
  const arr = list.slice();
  switch (mode) {
    case 'asc': arr.sort((a, b) => a.price - b.price); break;
    case 'desc': arr.sort((a, b) => b.price - a.price); break;
    case 'rating': arr.sort((a, b) => b.rating - a.rating || b.sold - a.sold); break;
    case 'discount': arr.sort((a, b) => b.discount - a.discount || b.sold - a.sold); break;
    case 'popular': arr.sort((a, b) => b.sold - a.sold); break;
    case 'newest': arr.sort((a, b) => b.id - a.id); break;
    default: break;
  }
  return arr;
}

function renderHome() {
  const take = (flag, mode, n) => sortList(PRODUCTS.filter(FLAG_TEST[flag]), mode).slice(0, n);
  renderGrid(el.dealsGrid, take('deals', 'discount', 8));
  renderGrid(el.popularGrid, take('popular', 'popular', 8));
  renderGrid(el.newGrid, take('new', 'newest', 8));
}

function matches(p, tokens) {
  const hay = norm(p.name + ' ' + CAT_BY_ID.get(p.cat).name);
  return tokens.every(t => hay.includes(t));
}

function getFiltered() {
  let list = PRODUCTS.slice();
  if (state.group === 'makeup') list = list.filter(p => CAT_BY_ID.get(p.cat).makeup);
  if (state.cat !== 'all') list = list.filter(p => p.cat === state.cat);
  if (state.deals) list = list.filter(FLAG_TEST.deals);
  if (state.popular) list = list.filter(FLAG_TEST.popular);
  if (state.isNew) list = list.filter(FLAG_TEST.new);

  const q = norm(state.q);
  if (q) {
    const tokens = q.split(/\s+/);
    list = list.filter(p => matches(p, tokens));
  }

  const min = parseInt(state.min, 10);
  const max = parseInt(state.max, 10);
  if (!isNaN(min)) list = list.filter(p => p.price >= min);
  if (!isNaN(max)) list = list.filter(p => p.price <= max);

  let mode = state.sort;
  if (mode === 'default') {
    if (state.deals) mode = 'discount';
    else if (state.popular) mode = 'popular';
    else if (state.isNew) mode = 'newest';
  }
  return sortList(list, mode);
}

function catalogTitle() {
  if (state.q.trim()) return "«" + state.q.trim() + "» bo'yicha natijalar";
  const base = state.cat !== 'all' ? CAT_BY_ID.get(state.cat).name : (state.group === 'makeup' ? 'Kosmetikalar' : 'Katalog');
  const mods = [];
  if (state.deals) mods.push('chegirmadagilar');
  if (state.popular) mods.push('eng mashhurlar');
  if (state.isNew) mods.push('yangilar');
  return mods.length ? base + ' — ' + mods.join(', ') : base;
}

function renderToolbar() {
  const list = CATEGORIES.filter(c => state.group !== 'makeup' || c.makeup);
  const chips = [{ id: 'all', name: state.group === 'makeup' ? 'Barcha kosmetikalar' : 'Barchasi' }].concat(list);
  el.chips.innerHTML = chips.map(c =>
    '<button type="button" class="chip' + (state.cat === c.id ? ' active' : '') + '" data-action="chip" data-cat="' + c.id + '">' + esc(c.name) + '</button>'
  ).join('');
  el.sortSelect.value = state.sort;
  el.onlyDeals.checked = state.deals;
  el.onlyPopular.checked = state.popular;
  if (document.activeElement !== el.minPrice) el.minPrice.value = state.min;
  if (document.activeElement !== el.maxPrice) el.maxPrice.value = state.max;
}

function renderCatalogGrid() {
  const list = getFiltered();
  el.catalogTitle.textContent = catalogTitle();
  el.catalogCount.textContent = list.length + ' ta mahsulot';
  renderGrid(el.catalogGrid, list);
  el.catalogEmpty.hidden = list.length > 0;
}

function renderCatalog() {
  renderToolbar();
  renderCatalogGrid();
}

function renderFav() {
  const list = favs.map(id => BY_ID.get(id)).filter(Boolean);
  el.favCount.textContent = list.length + ' ta mahsulot';
  renderGrid(el.favGrid, list);
  el.favEmpty.hidden = list.length > 0;
  el.favActions.hidden = list.length === 0;
}

function updateNav() {
  let active = state.view;
  if (state.view === 'catalog' && state.group === 'makeup') active = 'makeup';
  if (drawerOpen) active = 'cart';
  if (modalOpen && el.modal.dataset.kind === 'profile') active = 'profile';
  $$('.menu-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === active));
}

function showView(name) {
  state.view = name;
  $$('.view').forEach(s => { s.hidden = s.id !== 'view-' + name; });
  if (name === 'catalog') renderCatalog();
  if (name === 'fav') renderFav();
  hideSuggest();
  updateNav();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function resetState() {
  state.group = '';
  state.cat = 'all';
  state.q = '';
  state.sort = 'default';
  state.min = '';
  state.max = '';
  state.deals = false;
  state.popular = false;
  state.isNew = false;
  el.searchInput.value = '';
}

function goCategory(id) { resetState(); state.cat = id; showView('catalog'); }
function goFlag(flag) { resetState(); state[flag === 'new' ? 'isNew' : flag] = true; showView('catalog'); }
function goCatalog() { resetState(); showView('catalog'); }
function goMakeup() { resetState(); state.group = 'makeup'; showView('catalog'); }

/* ---------------------------------------------------------
   8. QIDIRUV
   --------------------------------------------------------- */
function hideSuggest() {
  el.suggest.hidden = true;
  el.suggest.innerHTML = '';
}

function updateSuggest() {
  const q = norm(el.searchInput.value);
  if (!q) { hideSuggest(); return; }
  const tokens = q.split(/\s+/);
  const hits = PRODUCTS.filter(p => matches(p, tokens)).slice(0, 6);
  el.suggest.hidden = false;
  if (!hits.length) {
    el.suggest.innerHTML = '<div class="sug-empty">Hech narsa topilmadi</div>';
    return;
  }
  el.suggest.innerHTML = hits.map(p =>
    '<button type="button" class="sug" data-action="sug" data-id="' + p.id + '">' +
      '<span>' + p.emoji + '</span><b>' + esc(p.name) + '</b><small>' + money(p.price) + '</small></button>'
  ).join('');
}

function applySearch() {
  state.q = el.searchInput.value.trim();
  state.cat = 'all';
  state.group = '';
  state.deals = state.popular = state.isNew = false;
  if (state.view !== 'catalog') showView('catalog');
  else { renderCatalog(); updateNav(); }
}

/* ---------------------------------------------------------
   9. SAVATCHA
   --------------------------------------------------------- */
function saveCart() { storage.set(KEYS.cart, cart); }

function cartTotals() {
  let count = 0, subtotal = 0, savings = 0;
  cart.forEach(i => {
    const p = BY_ID.get(i.id);
    if (!p) return;
    count += i.qty;
    subtotal += p.price * i.qty;
    savings += (p.old - p.price) * i.qty;
  });
  return { count, subtotal, savings };
}

function deliveryFee(subtotal) {
  return subtotal >= FREE_DELIVERY_FROM || subtotal === 0 ? 0 : DELIVERY_FEE;
}

function bump(node) {
  node.classList.remove('bump');
  void node.offsetWidth;
  node.classList.add('bump');
}

function updateBadges() {
  const t = cartTotals();
  el.cartBadge.textContent = t.count > 99 ? '99+' : String(t.count);
  el.cartBadge.hidden = t.count === 0;
  el.favBadge.textContent = String(favs.length);
  el.favBadge.hidden = favs.length === 0;
}

function onCartChange() {
  saveCart();
  updateBadges();
  syncCards();
  if (drawerOpen) renderCart();
}

function addToCart(id, qty) {
  const p = BY_ID.get(id);
  if (!p) return;
  const add = qty || 1;
  const item = cart.find(i => i.id === id);
  if (item) item.qty = Math.min(99, item.qty + add);
  else cart.push({ id: id, qty: Math.min(99, add) });
  onCartChange();
  bump(el.cartBadge);
  toast('«' + p.name + "» savatchaga qo'shildi");
}

function setQty(id, qty) {
  if (qty <= 0) { removeFromCart(id); return; }
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty = Math.min(99, qty);
  onCartChange();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  onCartChange();
}

function clearCart() {
  cart = [];
  onCartChange();
}

function cartItemHTML(item) {
  const p = BY_ID.get(item.id);
  return '' +
    '<li class="ci">' +
      '<div class="ci-img">' + imgTag(p) + '</div>' +
      '<div class="ci-info">' +
        '<div class="ci-name">' + esc(p.name) + '</div>' +
        '<div class="ci-price">' + money(p.price) + '</div>' +
        '<div class="stepper">' +
          '<button type="button" data-action="dec" data-id="' + p.id + '" aria-label="Sonini kamaytirish">−</button>' +
          '<span aria-live="polite">' + item.qty + '</span>' +
          '<button type="button" data-action="inc" data-id="' + p.id + '" aria-label="Sonini oshirish">+</button>' +
        '</div>' +
      '</div>' +
      '<div class="ci-side">' +
        '<button type="button" class="ci-remove" data-action="remove" data-id="' + p.id + '" aria-label="Savatchadan o\'chirish">' + ICON.trash + '</button>' +
        '<b>' + money(p.price * item.qty) + '</b>' +
      '</div>' +
    '</li>';
}

function renderCart() {
  const t = cartTotals();
  el.drawerCount.textContent = t.count ? '(' + t.count + ' ta)' : '';

  if (!cart.length) {
    el.cartBody.innerHTML =
      '<div class="cart-empty"><div class="empty-ico">🛍️</div><h3>Savatchangiz bo\'sh</h3>' +
      '<p>Yoqqan mahsulotlarni savatchaga qo\'shing — ular shu yerda ko\'rinadi.</p>' +
      '<button type="button" class="btn-primary" data-action="continue">Xaridni boshlash</button></div>';
    el.cartFooter.hidden = true;
    return;
  }

  el.cartFooter.hidden = false;
  const fee = deliveryFee(t.subtotal);
  const left = Math.max(0, FREE_DELIVERY_FROM - t.subtotal);
  const percent = Math.min(100, Math.round(t.subtotal / FREE_DELIVERY_FROM * 100));

  el.cartBody.innerHTML =
    '<div class="free-ship">' +
      (left > 0 ? 'Bepul yetkazib berish uchun yana <b>' + money(left) + '</b> qo\'shing' : '✨ Yetkazib berish siz uchun bepul!') +
      '<div class="bar"><i style="width:' + percent + '%"></i></div>' +
    '</div>' +
    '<ul>' + cart.map(cartItemHTML).join('') + '</ul>';

  el.cartFooter.innerHTML =
    '<div class="sum-row"><span>Mahsulotlar (' + t.count + ' ta)</span><b>' + money(t.subtotal) + '</b></div>' +
    '<div class="sum-row"><span>Yetkazib berish</span><b>' + (fee ? money(fee) : 'Bepul') + '</b></div>' +
    '<div class="sum-row save"><span>Siz tejaysiz</span><b>' + money(t.savings) + '</b></div>' +
    '<div class="sum-row total"><span>Jami</span><b>' + money(t.subtotal + fee) + '</b></div>' +
    '<div class="foot-actions">' +
      '<button type="button" class="btn-primary block" data-action="checkout">Buyurtma berish</button>' +
      '<button type="button" class="link-danger" data-action="clear-cart">Savatchani tozalash</button>' +
    '</div>';
}

function updateScrollLock() {
  document.body.classList.toggle('no-scroll', drawerOpen || modalOpen);
}

function openDrawer() {
  hideSuggest();
  renderCart();
  drawerOpen = true;
  el.drawer.classList.add('open');
  el.drawer.setAttribute('aria-hidden', 'false');
  el.overlay.classList.add('show');
  updateScrollLock();
  updateNav();
  const closeBtn = $('.drawer-head .icon-btn', el.drawer);
  if (closeBtn) closeBtn.focus({ preventScroll: true });
}

function closeDrawer() {
  drawerOpen = false;
  el.drawer.classList.remove('open');
  el.drawer.setAttribute('aria-hidden', 'true');
  el.overlay.classList.remove('show');
  updateScrollLock();
  updateNav();
}

/* ---------------------------------------------------------
   10. SEVIMLILAR
   --------------------------------------------------------- */
function saveFavs() { storage.set(KEYS.fav, favs); }

function toggleFav(id) {
  const p = BY_ID.get(id);
  if (!p) return;
  const idx = favs.indexOf(id);
  if (idx >= 0) {
    favs.splice(idx, 1);
    toast("Sevimlilardan o'chirildi");
  } else {
    favs.push(id);
    toast("Sevimlilarga qo'shildi 💜");
  }
  saveFavs();
  updateBadges();
  bump(el.favBadge);
  syncCards();
  if (state.view === 'fav') renderFav();
}

/* ---------------------------------------------------------
   11. MODAL OYNALAR
   --------------------------------------------------------- */
let lastFocus = null;

function openModal(html, wide, kind) {
  if (!modalOpen) lastFocus = document.activeElement;
  el.modalBody.innerHTML = html;
  el.modalBox.classList.toggle('wide', !!wide);
  el.modal.dataset.kind = kind || '';
  el.modal.classList.add('open');
  el.modal.setAttribute('aria-hidden', 'false');
  modalOpen = true;
  updateScrollLock();
  updateNav();
  el.modalBox.scrollTop = 0;
  const closeBtn = $('.modal-close', el.modalBox);
  if (closeBtn) closeBtn.focus({ preventScroll: true });
}

function closeModal() {
  if (!modalOpen) return;
  modalOpen = false;
  el.modal.classList.remove('open');
  el.modal.setAttribute('aria-hidden', 'true');
  el.modal.dataset.kind = '';
  updateScrollLock();
  updateNav();
  if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
}

/* --- Mahsulot haqida batafsil --- */
function openProduct(id) {
  const p = BY_ID.get(id);
  if (!p) return;
  const cat = CAT_BY_ID.get(p.cat);
  const fav = favs.includes(p.id);
  const q = cartQty(p.id);
  const html =
    '<div class="pm">' +
      '<div class="pm-img">' + imgTag(p, true) +
        '<button type="button" class="fav-btn' + (fav ? ' active' : '') + '" data-action="fav" data-id="' + p.id + '" aria-pressed="' + fav + '" aria-label="' + (fav ? "Sevimlilardan o'chirish" : "Sevimlilarga qo'shish") + '">' + ICON.heart + '</button>' +
      '</div>' +
      '<div class="pm-info">' +
        '<span class="pm-cat">' + cat.emoji + ' ' + esc(cat.name) + '</span>' +
        '<h2>' + esc(p.name) + '</h2>' +
        '<div class="rating">' + ICON.star + '<b>' + p.rating.toFixed(1) + '</b><span>(' + fmt(p.reviews) + ' baho · ' + fmt(p.sold) + ' ta sotilgan)</span></div>' +
        '<div class="pm-price"><span class="price">' + money(p.price) + '</span><span class="old">' + money(p.old) + '</span><span class="badge sale">-' + p.discount + '%</span></div>' +
        '<p class="pm-desc">' + esc(CAT_TEXT[p.cat]) + '</p>' +
        '<ul class="pm-perks"><li>Asl mahsulot, sifat kafolati</li><li>Ochilmagan mahsulotni 7 kun ichida qaytarish</li><li>' + (p.price >= FREE_DELIVERY_FROM ? 'Bepul yetkazib berish' : 'Tez yetkazib berish') + '</li></ul>' +
        '<div class="pm-actions">' +
          '<button type="button" class="btn-add' + (q > 0 ? ' in-cart' : '') + '" data-action="add" data-id="' + p.id + '"><span class="lbl">' + addLabel(q) + '</span></button>' +
          '<button type="button" class="btn-primary" data-action="buy-now" data-id="' + p.id + '">Hoziroq sotib olish</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  openModal(html, true, 'product');
}

/* --- Buyurtma berish --- */
function checkoutHTML() {
  const t = cartTotals();
  const fee = deliveryFee(t.subtotal);
  const rows = cart.map(i => {
    const p = BY_ID.get(i.id);
    return '<li><span>' + esc(p.name) + ' × ' + i.qty + '</span><b>' + money(p.price * i.qty) + '</b></li>';
  }).join('');

  return '' +
    '<h2 class="m-title">Buyurtma berish</h2>' +
    '<form id="orderForm" class="form" novalidate>' +
      '<div class="field"><label for="fName">Ism familiya</label>' +
        '<input id="fName" name="name" type="text" autocomplete="name" placeholder="Masalan: Madina Karimova">' +
        '<small class="err"></small></div>' +
      '<div class="field"><label for="fPhone">Telefon raqami</label>' +
        '<div class="phone"><span>+998</span><input id="fPhone" name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="90 123 45 67" maxlength="12"></div>' +
        '<small class="err"></small></div>' +
      '<div class="field"><label for="fAddress">Yetkazib berish manzili</label>' +
        '<textarea id="fAddress" name="address" rows="3" autocomplete="street-address" placeholder="Shahar, tuman, ko\'cha, uy, xonadon"></textarea>' +
        '<small class="err"></small></div>' +
      '<div class="field"><label for="fPay">To\'lov usuli</label>' +
        '<select id="fPay" name="pay"><option>Yetkazib berilganda naqd pul</option><option>Yetkazib berilganda karta orqali</option></select></div>' +
      '<div class="summary">' +
        '<h3>Buyurtma tarkibi</h3>' +
        '<ul>' + rows + '</ul>' +
        '<div class="sum-row"><span>Mahsulotlar</span><b>' + money(t.subtotal) + '</b></div>' +
        '<div class="sum-row"><span>Yetkazib berish</span><b>' + (fee ? money(fee) : 'Bepul') + '</b></div>' +
        '<div class="sum-row total"><span>Umumiy narx</span><b>' + money(t.subtotal + fee) + '</b></div>' +
      '</div>' +
      '<button type="submit" class="btn-primary block">Buyurtmani tasdiqlash</button>' +
    '</form>';
}

function openCheckout() {
  if (!cart.length) { toast("Savatcha bo'sh. Avval mahsulot qo'shing."); return; }
  closeDrawer();
  openModal(checkoutHTML(), false, 'checkout');
  const nameInput = $('#fName');
  if (nameInput) nameInput.focus({ preventScroll: true });
}

function fmtPhone(digits) {
  const d = digits.slice(0, 9);
  let out = d.slice(0, 2);
  if (d.length > 2) out += ' ' + d.slice(2, 5);
  if (d.length > 5) out += ' ' + d.slice(5, 7);
  if (d.length > 7) out += ' ' + d.slice(7, 9);
  return out;
}

function setFieldError(input, message) {
  const field = input.closest('.field');
  if (!field) return;
  field.classList.toggle('invalid', !!message);
  const err = $('.err', field);
  if (err) err.textContent = message || '';
}

function handleOrderSubmit(form) {
  const nameInput = $('#fName', form);
  const phoneInput = $('#fPhone', form);
  const addressInput = $('#fAddress', form);
  const payInput = $('#fPay', form);

  const name = nameInput.value.trim().replace(/\s+/g, ' ');
  const phoneDigits = phoneInput.value.replace(/\D/g, '');
  const address = addressInput.value.trim();

  let firstBad = null;
  const check = (input, bad, msg) => {
    setFieldError(input, bad ? msg : '');
    if (bad && !firstBad) firstBad = input;
  };

  check(nameInput, name.split(' ').length < 2 || name.length < 5, "Ism va familiyangizni to'liq kiriting");
  check(phoneInput, phoneDigits.length !== 9, "Telefon raqamini to'liq kiriting (9 ta raqam)");
  check(addressInput, address.length < 8, 'Yetkazib berish manzilini aniqroq yozing');

  if (firstBad) { firstBad.focus(); return; }
  if (!cart.length) { closeModal(); toast("Savatcha bo'sh"); return; }

  const t = cartTotals();
  const fee = deliveryFee(t.subtotal);
  const order = {
    id: 'ZS-' + String(Date.now()).slice(-6) + Math.floor(Math.random() * 90 + 10),
    date: new Date().toISOString(),
    name: name,
    phone: '+998 ' + fmtPhone(phoneDigits),
    address: address,
    payment: payInput.value,
    items: cart.map(i => {
      const p = BY_ID.get(i.id);
      return { id: p.id, name: p.name, price: p.price, qty: i.qty };
    }),
    subtotal: t.subtotal,
    delivery: fee,
    total: t.subtotal + fee,
    status: 'Qabul qilindi'
  };

  orders.unshift(order);
  storage.set(KEYS.orders, orders);
  clearCart();

  el.modal.dataset.kind = 'success';
  el.modalBody.innerHTML =
    '<div class="success">' +
      '<div class="check-ico">' + ICON.check + '</div>' +
      '<h2>Buyurtmangiz qabul qilindi!</h2>' +
      '<p>Rahmat, ' + esc(name.split(' ')[0]) + '! Operatorimiz tez orada ' + esc(order.phone) + ' raqami orqali siz bilan bog\'lanadi.</p>' +
      '<span class="order-no">Buyurtma raqami: ' + esc(order.id) + '</span>' +
      '<p>Jami to\'lov: <b>' + money(order.total) + '</b></p>' +
      '<div class="btns">' +
        '<button type="button" class="btn-primary" data-action="continue">Xaridni davom ettirish</button>' +
        '<button type="button" class="btn-outline" data-action="open-profile">Mening buyurtmalarim</button>' +
      '</div>' +
    '</div>';
}

/* --- Profil va buyurtmalar --- */
function fmtDate(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear() + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function orderHTML(o) {
  const items = (o.items || []).map(i => '<li>' + esc(i.name) + ' × ' + esc(i.qty) + '</li>').join('');
  return '' +
    '<div class="order">' +
      '<div class="order-top"><b>' + esc(o.id) + '</b><span class="status">' + esc(o.status || 'Qabul qilindi') + '</span></div>' +
      '<small>' + esc(fmtDate(o.date)) + '</small>' +
      '<ul>' + items + '</ul>' +
      '<small>' + esc(o.name) + ' · ' + esc(o.phone) + '</small>' +
      '<small>' + esc(o.address) + '</small>' +
      '<div class="order-total"><span>Jami</span><span>' + money(Number(o.total) || 0) + '</span></div>' +
    '</div>';
}

function openProfile() {
  const t = cartTotals();
  const html = '' +
    '<div class="profile-top"><div class="avatar">👤</div><div><h2>Mening profilim</h2><p>Mehmon · ZULFIYA SHOP</p></div></div>' +
    '<div class="stats">' +
      '<div class="stat"><b>' + orders.length + '</b><small>Buyurtmalar</small></div>' +
      '<div class="stat"><b>' + favs.length + '</b><small>Sevimlilar</small></div>' +
      '<div class="stat"><b>' + t.count + '</b><small>Savatda</small></div>' +
    '</div>' +
    '<div class="profile-h"><h3>Mening buyurtmalarim</h3>' +
      (orders.length ? '<button type="button" class="link-danger" data-action="clear-orders">Tozalash</button>' : '') + '</div>' +
    (orders.length
      ? '<div class="orders">' + orders.map(orderHTML).join('') + '</div>'
      : '<div class="empty" style="padding:24px 0"><div class="empty-ico">📦</div><h3>Hozircha buyurtma yo\'q</h3><p>Birinchi buyurtmangizni bering — u shu yerda ko\'rinadi.</p><button type="button" class="btn-primary" data-action="continue">Xaridni boshlash</button></div>');
  openModal(html, false, 'profile');
}

/* --- Ma'lumot oynalari (footer) --- */
function openInfo(type) {
  let html = '';
  if (type === 'about') {
    html = '<h2 class="m-title">Biz haqimizda</h2>' +
      '<div class="info-text">' +
        '<p><b>ZULFIYA SHOP</b> — yuz va soch parvarishi, dekorativ kosmetika, atirlar hamda manikyur mahsulotlarini bir joyda jamlagan zamonaviy kosmetika do\'koni.</p>' +
        '<p>Maqsadimiz — har bir ayolga o\'ziga mos go\'zallik vositasini topishda yordam berish: asl mahsulotlar, aniq narxlar va tez yetkazib berish.</p>' +
        '<ul class="info-list">' +
          '<li><span>✅</span><div><b>Asl mahsulotlar</b><small>Mashhur brendlarning sifatli kosmetikasi</small></div></li>' +
          '<li><span>🏷️</span><div><b>Halol narxlar</b><small>Eski narx va chegirma foizi har bir mahsulotda ko\'rsatiladi</small></div></li>' +
          '<li><span>💜</span><div><b>Mijozlarga e\'tibor</b><small>Savollaringizga har kuni javob beramiz</small></div></li>' +
        '</ul>' +
        '<p><small>Bu — o\'quv maqsadidagi demo loyiha. Buyurtmalar faqat brauzeringizning LocalStorage xotirasida saqlanadi.</small></p>' +
      '</div>';
  } else if (type === 'contact') {
    html = '<h2 class="m-title">Aloqa</h2>' +
      '<ul class="info-list">' +
        '<li><span>📞</span><div><b>+998 71 200 00 00</b><small>Har kuni 09:00 — 21:00</small></div></li>' +
        '<li><span>✉️</span><div><b>info@zulfiyashop.uz</b><small>24 soat ichida javob beramiz</small></div></li>' +
        '<li><span>📍</span><div><b>Toshkent shahri, Amir Temur ko\'chasi</b><small>Dushanba — shanba, 10:00 — 19:00</small></div></li>' +
        '<li><span>💬</span><div><b>Telegram va Instagram: @zulfiyashop</b><small>Tezkor yordam uchun yozing</small></div></li>' +
      '</ul>' +
      '<p class="info-text" style="margin-top:12px"><small>Eslatma: bu demo loyiha, ko\'rsatilgan aloqa ma\'lumotlari namunaviy.</small></p>';
  } else {
    html = '<h2 class="m-title">Yetkazib berish</h2>' +
      '<ul class="info-list">' +
        '<li><span>🚚</span><div><b>Bepul yetkazib berish</b><small>' + money(FREE_DELIVERY_FROM) + ' dan yuqori buyurtmalarga</small></div></li>' +
        '<li><span>💰</span><div><b>Yetkazib berish narxi</b><small>Boshqa buyurtmalar uchun ' + money(DELIVERY_FEE) + '</small></div></li>' +
        '<li><span>⏱️</span><div><b>Muddat</b><small>Toshkent bo\'ylab 1—2 kun, viloyatlarga 2—5 kun</small></div></li>' +
        '<li><span>💳</span><div><b>To\'lov</b><small>Mahsulotni qabul qilganda naqd pul yoki karta orqali</small></div></li>' +
        '<li><span>↩️</span><div><b>Qaytarish</b><small>Ochilmagan mahsulotni 7 kun ichida qaytarish mumkin</small></div></li>' +
      '</ul>';
  }
  openModal(html, false, 'info');
}

/* ---------------------------------------------------------
   12. XABARLAR
   --------------------------------------------------------- */
function toast(message) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  el.toasts.appendChild(node);
  while (el.toasts.children.length > 3) el.toasts.removeChild(el.toasts.firstChild);
  setTimeout(() => {
    node.classList.add('out');
    setTimeout(() => node.remove(), 300);
  }, 2400);
}

/* ---------------------------------------------------------
   13. BANNER SLAYDER
   --------------------------------------------------------- */
const slider = { index: 0, count: 0, timer: null, startX: 0 };

function goSlide(i) {
  slider.index = (i + slider.count) % slider.count;
  el.sliderTrack.style.transform = 'translateX(-' + (slider.index * 100) + '%)';
  $$('button', el.dots).forEach((d, n) => d.classList.toggle('active', n === slider.index));
  $$('.slide', el.sliderTrack).forEach((s, n) => s.setAttribute('aria-hidden', String(n !== slider.index)));
}

function startSlider() {
  stopSlider();
  slider.timer = setInterval(() => goSlide(slider.index + 1), 6000);
}

function stopSlider() {
  if (slider.timer) { clearInterval(slider.timer); slider.timer = null; }
}

function initSlider() {
  slider.count = $$('.slide', el.sliderTrack).length;
  el.dots.innerHTML = Array.from({ length: slider.count }, (_, n) =>
    '<button type="button" data-action="dot" data-i="' + n + '" aria-label="' + (n + 1) + '-banner"></button>'
  ).join('');
  goSlide(0);
  startSlider();
  el.slider.addEventListener('mouseenter', stopSlider);
  el.slider.addEventListener('mouseleave', startSlider);
  el.slider.addEventListener('touchstart', e => { slider.startX = e.touches[0].clientX; stopSlider(); }, { passive: true });
  el.slider.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - slider.startX;
    if (Math.abs(dx) > 45) goSlide(slider.index + (dx < 0 ? 1 : -1));
    startSlider();
  }, { passive: true });
}

/* ---------------------------------------------------------
   14. HODISALAR
   --------------------------------------------------------- */
const ACTIONS = {
  add: (t, id) => addToCart(id),
  fav: (t, id) => toggleFav(id),
  view: (t, id) => openProduct(id),
  inc: (t, id) => setQty(id, cartQty(id) + 1),
  dec: (t, id) => setQty(id, cartQty(id) - 1),
  remove: (t, id) => {
    const p = BY_ID.get(id);
    removeFromCart(id);
    if (p) toast('«' + p.name + "» savatchadan o'chirildi");
  },
  'clear-cart': () => { if (cart.length) { clearCart(); toast('Savatcha tozalandi'); } },
  'buy-now': (t, id) => {
    if (!cartQty(id)) addToCart(id);
    closeModal();
    setTimeout(openCheckout, 60);
  },
  'open-cart': () => { closeModal(); openDrawer(); },
  'close-cart': () => closeDrawer(),
  checkout: () => openCheckout(),
  continue: () => { closeDrawer(); closeModal(); if (state.view === 'home') goCatalog(); else showView(state.view); },
  'go-home': () => { closeDrawer(); closeModal(); resetState(); showView('home'); },
  'go-fav': () => { closeDrawer(); closeModal(); showView('fav'); },
  'go-catalog': () => { closeDrawer(); closeModal(); goCatalog(); },
  'go-makeup': () => { closeDrawer(); closeModal(); goMakeup(); },
  category: t => { closeDrawer(); closeModal(); goCategory(t.dataset.cat); },
  flag: t => { closeDrawer(); closeModal(); goFlag(t.dataset.flag); },
  chip: t => { state.cat = t.dataset.cat; renderCatalog(); },
  'reset-filters': () => { const g = state.group; resetState(); state.group = g; renderCatalog(); },
  sug: (t, id) => {
    const p = BY_ID.get(id);
    if (!p) return;
    el.searchInput.value = p.name;
    hideSuggest();
    applySearch();
  },
  'open-profile': () => { closeDrawer(); closeModal(); openProfile(); },
  'close-modal': () => closeModal(),
  info: t => openInfo(t.dataset.info),
  'clear-orders': () => { orders = []; storage.set(KEYS.orders, orders); openProfile(); toast('Buyurtmalar tarixi tozalandi'); },
  'clear-favs': () => { favs = []; saveFavs(); updateBadges(); syncCards(); renderFav(); toast('Sevimlilar tozalandi'); },
  'fav-to-cart': () => {
    if (!favs.length) return;
    favs.forEach(id => {
      const item = cart.find(i => i.id === id);
      if (item) item.qty = Math.min(99, item.qty + 1);
      else cart.push({ id: id, qty: 1 });
    });
    onCartChange();
    bump(el.cartBadge);
    toast("Sevimlilar savatchaga qo'shildi");
    openDrawer();
  },
  'slide-prev': () => { goSlide(slider.index - 1); startSlider(); },
  'slide-next': () => { goSlide(slider.index + 1); startSlider(); },
  dot: t => { goSlide(Number(t.dataset.i)); startSlider(); },
  top: () => window.scrollTo({ top: 0, behavior: 'smooth' })
};

function onClick(e) {
  if (e.target === el.modal) { closeModal(); return; }
  if (!e.target.closest('.search')) hideSuggest();

  const t = e.target.closest('[data-action]');
  if (!t) return;
  const handler = ACTIONS[t.dataset.action];
  if (!handler) return;
  if (t.tagName === 'A') e.preventDefault();
  handler(t, Number(t.dataset.id));
}

function onInput(e) {
  const t = e.target;
  if (t === el.searchInput) {
    updateSuggest();
    applySearchDebounced();
    return;
  }
  if (t === el.minPrice || t === el.maxPrice) {
    state.min = el.minPrice.value;
    state.max = el.maxPrice.value;
    renderGridDebounced();
    return;
  }
  if (t.id === 'fPhone') {
    t.value = fmtPhone(t.value.replace(/\D/g, ''));
    setFieldError(t, '');
    return;
  }
  if (t.id === 'fName' || t.id === 'fAddress') setFieldError(t, '');
}

function onChange(e) {
  const t = e.target;
  if (t === el.sortSelect) { state.sort = t.value; renderCatalogGrid(); }
  else if (t === el.onlyDeals) { state.deals = t.checked; renderCatalogGrid(); }
  else if (t === el.onlyPopular) { state.popular = t.checked; renderCatalogGrid(); }
}

function onSubmit(e) {
  if (e.target === el.searchForm) {
    e.preventDefault();
    hideSuggest();
    applySearch();
    return;
  }
  if (e.target.id === 'orderForm') {
    e.preventDefault();
    handleOrderSubmit(e.target);
  }
}

function onKeydown(e) {
  if (e.key !== 'Escape') return;
  if (modalOpen) closeModal();
  else if (drawerOpen) closeDrawer();
  else hideSuggest();
}

const applySearchDebounced = debounce(applySearch, 280);
const renderGridDebounced = debounce(renderCatalogGrid, 250);

/* ---------------------------------------------------------
   15. BOSHLASH
   --------------------------------------------------------- */
function init() {
  const ids = [
    'navbar', 'searchForm', 'searchInput', 'suggest', 'favBtn', 'cartBtn',
    'favBadge', 'cartBadge', 'slider', 'sliderTrack', 'dots', 'catTiles',
    'dealsGrid', 'popularGrid', 'newGrid',
    'catalogTitle', 'catalogCount', 'chips', 'sortSelect', 'minPrice', 'maxPrice',
    'onlyDeals', 'onlyPopular',
    'catalogGrid', 'catalogEmpty', 'favGrid', 'favEmpty', 'favCount', 'favActions',
    'overlay', 'drawer', 'drawerCount', 'cartBody', 'cartFooter',
    'modal', 'modalBox', 'modalBody', 'toasts', 'toTop', 'year'
  ];
  ids.forEach(id => { el[id] = document.getElementById(id); });

  el.year.textContent = String(new Date().getFullYear());

  renderCategoryTiles();
  renderHome();
  initSlider();
  updateBadges();
  syncCards();
  updateNav();

  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('submit', onSubmit);
  document.addEventListener('keydown', onKeydown);

  window.addEventListener('scroll', () => {
    el.navbar.classList.toggle('scrolled', window.scrollY > 8);
    el.toTop.hidden = window.scrollY < 600;
  }, { passive: true });

  /* Boshqa oynada o'zgarish bo'lsa — ma'lumotlarni yangilash */
  window.addEventListener('storage', e => {
    if (e.key === KEYS.cart) {
      cart = sanitizeCart(storage.get(KEYS.cart, []));
      updateBadges(); syncCards();
      if (drawerOpen) renderCart();
    } else if (e.key === KEYS.fav) {
      favs = sanitizeFavs(storage.get(KEYS.fav, []));
      updateBadges(); syncCards();
      if (state.view === 'fav') renderFav();
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();