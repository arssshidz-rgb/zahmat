/* ============================================================
   مهسا · Core utilities
   namespace: window.M
   ============================================================ */
'use strict';

const M = (window.M = window.M || {});

/* ------------------------------------------------------------------
   1. tiny DOM helpers
   ------------------------------------------------------------------ */
M.$ = (sel, root = document) => root.querySelector(sel);
M.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

M.el = function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class' || k === 'className') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) node.setAttribute(k, '');
    else node.setAttribute(k, v);
  }
  const list = Array.isArray(children) ? children : [children];
  for (const c of list) {
    if (c === null || c === undefined || c === false) continue;
    node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return node;
};

M.esc = function esc(s) {
  if (s === null || s === undefined) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

M.attr = (s) => M.esc(s).replace(/`/g, '&#96;');

/** safe html template: values are escaped unless wrapped in M.raw() */
M.raw = (s) => ({ __raw: String(s) });
M.h = function h(strings, ...vals) {
  let out = '';
  strings.forEach((str, i) => {
    out += str;
    if (i < vals.length) {
      const v = vals[i];
      if (v === null || v === undefined || v === false) return;
      if (Array.isArray(v)) out += v.map((x) => (x && x.__raw ? x.__raw : M.esc(x))).join('');
      else if (v.__raw !== undefined) out += v.__raw;
      else out += M.esc(v);
    }
  });
  return M.raw(out);
};

M.mount = function mount(target, content) {
  const node = typeof target === 'string' ? M.$(target) : target;
  if (!node) return null;
  if (content && content.__raw !== undefined) node.innerHTML = content.__raw;
  else if (typeof content === 'string') node.innerHTML = content;
  else if (content instanceof Node) {
    node.textContent = '';
    node.appendChild(content);
  }
  return node;
};

M.on = function on(target, event, handler, opts) {
  const node = typeof target === 'string' ? M.$(target) : target;
  if (!node) return () => {};
  node.addEventListener(event, handler, opts);
  return () => node.removeEventListener(event, handler, opts);
};

/** event delegation: M.delegate(root, 'click', '[data-x]', handler) */
M.delegate = function delegate(root, event, selector, handler) {
  const node = typeof root === 'string' ? M.$(root) : root;
  if (!node) return;
  node.addEventListener(event, (ev) => {
    const target = ev.target.closest(selector);
    if (target && node.contains(target)) handler(ev, target);
  });
};

/* ------------------------------------------------------------------
   2. numbers, money, text
   ------------------------------------------------------------------ */
const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

M.toFa = (input) => String(input ?? '').replace(/[0-9]/g, (d) => FA_DIGITS[+d]);
M.toEn = (input) =>
  String(input ?? '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

M.fmtNum = (n, opts = {}) => {
  const num = Number(n);
  if (!Number.isFinite(num)) return '۰';
  const fixed = opts.decimals !== undefined ? num.toFixed(opts.decimals) : String(Math.round(num));
  const [intPart, decPart] = fixed.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const out = decPart ? `${grouped}.${decPart}` : grouped;
  return opts.latin ? out : M.toFa(out);
};

M.fmtMoney = (n, opts = {}) => {
  const num = Math.round(Number(n) || 0);
  if (opts.short && Math.abs(num) >= 1_000_000) {
    return `${M.fmtNum(num / 1_000_000, { decimals: 1 })} م`;
  }
  if (opts.short && Math.abs(num) >= 1000) {
    return `${M.fmtNum(num / 1000, { decimals: 0 })} هـ`;
  }
  return M.fmtNum(num);
};

M.fmtToman = (n, opts = {}) => `${M.fmtMoney(n, opts)}${opts.noUnit ? '' : ' تومان'}`;

M.parseMoney = (str) => {
  const cleaned = M.toEn(String(str ?? '')).replace(/[^\d.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.round(n) : 0;
};

M.fmtBytes = (bytes) => {
  if (!bytes) return '۰';
  const units = ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${M.fmtNum(bytes / Math.pow(1024, i), { decimals: i ? 1 : 0 })} ${units[i]}`;
};

M.pct = (part, total, digits = 0) => {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10 ** (3 - Math.min(3, digits)) * 0;
};
M.percent = (part, total) => (!total ? 0 : Math.max(0, Math.min(100, (part / total) * 100)));
M.fmtPercent = (part, total, digits = 0) => `${M.fmtNum(M.percent(part, total).toFixed(digits))}٪`;

M.initials = (name) => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] || '') + (parts[1][0] || '');
};

M.titleCase = (s) => String(s || '').replace(/\b\w/g, (c) => c.toUpperCase());

M.slug = (s) =>
  String(s || '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\u0600-\u06FF-]/g, '')
    .toLowerCase();

M.plural = (n, one, many) => (Number(n) === 1 ? one : many);

/* ------------------------------------------------------------------
   3. dates — Gregorian <-> Jalali (Khayyam algorithm)
   ------------------------------------------------------------------ */
const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];
const JALALI_WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
M.JALALI_MONTHS = JALALI_MONTHS;
M.JALALI_WEEKDAYS = JALALI_WEEKDAYS;

const div = (a, b) => Math.floor(a / b);

function g2j(gy, gm, gd) {
  const gDaysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365 * gy + div(gy2 + 3, 4) - div(gy2 + 99, 100) + div(gy2 + 399, 400) + gd;
  for (let i = 0; i < gm - 1; i++) days += gDaysInMonth[i];
  let jy = -1595 + 33 * div(days, 12053);
  days %= 12053;
  jy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    jy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  let jm, jd;
  if (days < 186) {
    jm = 1 + div(days, 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + div(days - 186, 30);
    jd = 1 + ((days - 186) % 30);
  }
  return { jy, jm, jd };
}

function j2g(jy, jm, jd) {
  jy += 1595;
  let days = -355668 + 365 * jy + div(jy, 33) * 8 + div((jy % 33) + 3, 4) + jd;
  days += jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186;
  let gy = 400 * div(days, 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * div(--days, 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    gy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const gMonthDays = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 1;
  for (const daysIn of gMonthDays) {
    if (gd <= daysIn) break;
    gd -= daysIn;
    gm++;
  }
  return { gy, gm, gd };
}

M.jalali = { g2j, j2g };

M.jIsLeap = (jy) => {
  const { gy, gm, gd } = j2g(jy, 12, 30);
  const back = g2j(gy, gm, gd);
  return back.jy === jy && back.jm === 12;
};
M.jMonthDays = (jy, jm) => {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return M.jIsLeap(jy) ? 30 : 29;
};

M.toJalali = (dateLike = new Date()) => {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  return g2j(d.getFullYear(), d.getMonth() + 1, d.getDate());
};
M.fromJalali = (jy, jm, jd) => {
  const { gy, gm, gd } = j2g(jy, jm, jd);
  return new Date(gy, gm - 1, gd, 12, 0, 0);
};

const pad2 = (n) => (n < 10 ? '0' + n : '' + n);

/** default format: ۱۴۰۴/۰۸/۱۶ */
M.jFormat = (dateLike = new Date(), pattern = 'yyyy/mm/dd') => {
  const d = dateLike instanceof Date ? dateLike : new Date(dateLike);
  if (Number.isNaN(d.getTime())) return '—';
  const { jy, jm, jd } = g2j(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const map = {
    yyyy: String(jy),
    yy: String(jy).slice(2),
    mm: pad2(jm),
    m: String(jm),
    dd: pad2(jd),
    d: String(jd),
    MMMM: JALALI_MONTHS[jm - 1],
    HH: pad2(d.getHours()),
    H: String(d.getHours()),
    ii: pad2(d.getMinutes()),
    i: String(d.getMinutes()),
    ss: pad2(d.getSeconds()),
    DDDD: JALALI_WEEKDAYS[(d.getDay() + 1) % 7],
  };
  let out = pattern.replace(/yyyy|yy|MMMM|MM|mm|m|dd|d|HH|H|ii|i|ss|DDDD/g, (t) => map[t] ?? t);
  return M.toFa(out);
};

/** ۱۶ آبان ۱۴۰۴ */
M.jDate = (dateLike) => M.jFormat(dateLike, 'd MMMM yyyy');
/** ۱۶ آبان ۱۴۰۴ — ۱۴:۳۰ */
M.jDateTime = (dateLike) => `${M.jDate(dateLike)} — ${M.jFormat(dateLike, 'HH:ii')}`;
M.jTime = (dateLike) => M.jFormat(dateLike, 'HH:ii');

/** period key: 1404-08 (Gregorian month containing the date maps to Jalali month) */
M.periodOf = (dateLike = new Date()) => {
  const { jy, jm } = M.toJalali(dateLike);
  return `${jy}-${pad2(jm)}`;
};
M.periodLabel = (period) => {
  if (!period || !/^\d{4}-\d{2}$/.test(period)) return period || '—';
  const [y, m] = period.split('-').map(Number);
  return `${JALALI_MONTHS[m - 1]} ${M.toFa(y)}`;
};
M.periodShort = (period) => {
  const [y, m] = String(period || '').split('-').map(Number);
  if (!m) return '—';
  return `${JALALI_MONTHS[m - 1]} ${M.toFa(String(y).slice(2))}`;
};
M.periodStart = (period) => {
  const [y, m] = String(period).split('-').map(Number);
  return M.fromJalali(y, m, 1);
};
M.periodEnd = (period) => {
  const [y, m] = String(period).split('-').map(Number);
  return M.fromJalali(y, m, M.jMonthDays(y, m));
};
M.addPeriods = (period, delta) => {
  let [y, m] = String(period).split('-').map(Number);
  m += delta;
  while (m > 12) { m -= 12; y++; }
  while (m < 1) { m += 12; y--; }
  return `${y}-${pad2(m)}`;
};
M.recentPeriods = (count = 6, from = new Date()) => {
  const base = M.periodOf(from);
  const out = [];
  for (let i = count - 1; i >= 0; i--) out.push(M.addPeriods(base, -i));
  return out;
};
M.sameDay = (a, b) => {
  const d1 = new Date(a), d2 = new Date(b);
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
};
M.startOfDay = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
M.addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

M.relTime = (ts) => {
  const then = new Date(ts).getTime();
  if (!Number.isFinite(then)) return '—';
  const diff = Date.now() - then;
  const abs = Math.abs(diff);
  const min = 60000, hour = 3600000, day = 86400000;
  if (abs < min) return 'همین حالا';
  if (abs < hour) return `${M.fmtNum(Math.floor(abs / min))} دقیقه ${diff > 0 ? 'پیش' : 'بعد'}`;
  if (abs < day) return `${M.fmtNum(Math.floor(abs / hour))} ساعت ${diff > 0 ? 'پیش' : 'بعد'}`;
  if (abs < 7 * day) return `${M.fmtNum(Math.floor(abs / day))} روز ${diff > 0 ? 'پیش' : 'بعد'}`;
  return M.jDate(then);
};

M.daysUntil = (dateLike) => {
  const target = M.startOfDay(new Date(dateLike)).getTime();
  const today = M.startOfDay(new Date()).getTime();
  return Math.round((target - today) / 86400000);
};

M.countdown = (dateLike) => {
  const d = M.daysUntil(dateLike);
  if (d < 0) return `${M.fmtNum(-d)} روز گذشته`;
  if (d === 0) return 'امروز';
  if (d === 1) return 'فردا';
  return `${M.fmtNum(d)} روز مانده`;
};

/* ------------------------------------------------------------------
   4. ids, crypto, hashing
   ------------------------------------------------------------------ */
M.uid = (prefix = 'id') => {
  const rnd =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  return `${prefix}_${rnd}`;
};
M.numericCode = (len = 4) => {
  let out = '';
  const bytes = new Uint8Array(len);
  (crypto.getRandomValues ? crypto : { getRandomValues: (b) => b.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(bytes);
  bytes.forEach((b) => (out += String(b % 10)));
  return out.slice(0, len);
};
M.token = (bytes = 18) => {
  const arr = new Uint8Array(bytes);
  (crypto.getRandomValues ? crypto : { getRandomValues: (b) => b.map(() => Math.floor(Math.random() * 256)) }).getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
};

const enc = new TextEncoder();

M.sha256 = async (text) => {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', enc.encode(text));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // deterministic fallback (not cryptographically strong, only for non-webcrypto contexts)
  let h1 = 0x811c9dc5, h2 = 0x1000193;
  for (let i = 0; i < text.length; i++) {
    h1 = (h1 ^ text.charCodeAt(i)) * 16777619 >>> 0;
    h2 = (h2 + text.charCodeAt(i) * (i + 7)) >>> 0;
  }
  return (h1.toString(16) + h2.toString(16)).padStart(32, '0').repeat(2).slice(0, 64);
};

/** PBKDF2-SHA256 → hex, 150k iterations by default */
M.hashPassword = async (password, salt, iterations = 150000) => {
  if (window.crypto && crypto.subtle && crypto.subtle.importKey) {
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: enc.encode(salt), iterations, hash: 'SHA-256' },
      key,
      256
    );
    return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return M.sha256(`${salt}:${password}:${iterations}`);
};

M.newSalt = () => M.token(16);

/** constant-time-ish comparison */
M.safeEqual = (a, b) => {
  const s1 = String(a || ''), s2 = String(b || '');
  if (s1.length !== s2.length) return false;
  let diff = 0;
  for (let i = 0; i < s1.length; i++) diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i);
  return diff === 0;
};

M.strength = (pwd) => {
  const p = String(pwd || '');
  let score = 0;
  if (p.length >= 8) score++;
  if (p.length >= 12) score++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++;
  if (/\d/.test(p)) score++;
  if (/[^\w\s]/.test(p)) score++;
  const labels = ['خیلی ضعیف', 'ضعیف', 'متوسط', 'خوب', 'قوی', 'عالی'];
  return { score, label: labels[Math.min(score, 5)], percent: (score / 5) * 100 };
};

/* ------------------------------------------------------------------
   5. validation
   ------------------------------------------------------------------ */
M.validate = {
  mobile(v, { optional = false } = {}) {
    const s = M.toEn(String(v || '')).replace(/[\s-]/g, '');
    if (!s) return optional ? null : 'شماره موبایل الزامی است.';
    if (!/^09\d{9}$/.test(s)) return 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.';
    return null;
  },
  required(v, label = 'این فیلد') {
    if (v === null || v === undefined || String(v).trim() === '') return `${label} الزامی است.`;
    return null;
  },
  min(v, n, label = 'مقدار') {
    if (M.parseMoney(v) < n) return `${label} باید حداقل ${M.fmtNum(n)} باشد.`;
    return null;
  },
  max(v, n, label = 'مقدار') {
    if (M.parseMoney(v) > n) return `${label} باید حداکثر ${M.fmtNum(n)} باشد.`;
    return null;
  },
  range(v, min, max, label = 'مقدار') {
    return M.validate.min(v, min, label) || M.validate.max(v, max, label);
  },
  email(v) {
    if (!v) return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v)) ? null : 'ایمیل معتبر نیست.';
  },
  nationalId(v) {
    const s = M.toEn(String(v || '')).replace(/\D/g, '');
    if (!s) return null;
    if (s.length !== 10 || /^(\d)\1{9}$/.test(s)) return 'کد ملی معتبر نیست.';
    const check = +s[9];
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += +s[i] * (10 - i);
    const rem = sum % 11;
    if (!((rem < 2 && check === rem) || (rem >= 2 && check === 11 - rem))) return 'کد ملی معتبر نیست.';
    return null;
  },
  postalCode(v) {
    const s = M.toEn(String(v || '')).replace(/\D/g, '');
    if (!s) return null;
    return /^\d{10}$/.test(s) ? null : 'کد پستی باید ۱۰ رقم باشد.';
  },
  iban(v) {
    const s = M.toEn(String(v || '')).replace(/\s/g, '').toUpperCase();
    if (!s) return null;
    if (!/^IR\d{24}$/.test(s)) return 'شماره شبا باید IR + ۲۴ رقم باشد.';
    return null;
  },
  password(v) {
    const p = String(v || '');
    if (p.length < 8) return 'رمز عبور حداقل ۸ کاراکتر باشد.';
    if (!/[A-Za-z\u0600-\u06FF]/.test(p) || !/\d/.test(p)) return 'رمز عبور باید شامل حرف و رقم باشد.';
    return null;
  },
  code(v, len = 4) {
    const s = M.toEn(String(v || '')).replace(/\D/g, '');
    return s.length === len ? null : `کد باید ${M.fmtNum(len)} رقم باشد.`;
  },
};

M.validMobile = (v) => !M.validate.mobile(v);

/* ------------------------------------------------------------------
   6. collections & async helpers
   ------------------------------------------------------------------ */
M.clone = (obj) => (typeof structuredClone === 'function' ? structuredClone(obj) : JSON.parse(JSON.stringify(obj)));
M.sum = (arr, fn = (x) => x) => arr.reduce((a, b) => a + (Number(fn(b)) || 0), 0);
M.groupBy = (arr, fn) =>
  arr.reduce((acc, item) => {
    const k = typeof fn === 'function' ? fn(item) : item[fn];
    (acc[k] = acc[k] || []).push(item);
    return acc;
  }, {});
M.sortBy = (arr, fn, dir = 'asc') => {
  const get = typeof fn === 'function' ? fn : (x) => x[fn];
  return [...arr].sort((a, b) => {
    const va = get(a), vb = get(b);
    if (va === vb) return 0;
    const cmp = va > vb ? 1 : -1;
    return dir === 'asc' ? cmp : -cmp;
  });
};
M.uniq = (arr) => Array.from(new Set(arr));
M.chunk = (arr, size) => {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
};
M.search = (text, query) => {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  return M.toEn(String(text || '')).toLowerCase().includes(M.toEn(q).toLowerCase());
};
M.debounce = (fn, ms = 250) => {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
};
M.throttle = (fn, ms = 200) => {
  let last = 0, timer;
  return (...args) => {
    const now = Date.now();
    if (now - last >= ms) { last = now; fn(...args); }
    else {
      clearTimeout(timer);
      timer = setTimeout(() => { last = Date.now(); fn(...args); }, ms - (now - last));
    }
  };
};
M.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
M.pick = (obj, keys) => keys.reduce((acc, k) => (obj[k] !== undefined && (acc[k] = obj[k]), acc), {});
M.omit = (obj, keys) => Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));

M.download = (filename, content, mime = 'application/octet-stream') => {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};

M.readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

M.copyText = async (text) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) {
    return false;
  }
};

/* ------------------------------------------------------------------
   7. safe storage
   ------------------------------------------------------------------ */
const NS = 'mahsa.v1.';
M.storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(NS + key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(NS + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('[storage] write failed', e);
      return false;
    }
  },
  remove(key) {
    try { localStorage.removeItem(NS + key); } catch (e) {}
  },
  keys() {
    try {
      return Object.keys(localStorage).filter((k) => k.startsWith(NS)).map((k) => k.slice(NS.length));
    } catch (e) { return []; }
  },
  bytes() {
    try {
      return Object.keys(localStorage)
        .filter((k) => k.startsWith(NS))
        .reduce((sum, k) => sum + (localStorage.getItem(k) || '').length, 0);
    } catch (e) { return 0; }
  },
};

/* ------------------------------------------------------------------
   8. icons (inline SVG dictionary, 24×24, stroke based)
   ------------------------------------------------------------------ */
const ICONS = {
  home: 'M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5',
  building: 'M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M15 9h3a2 2 0 0 1 2 2v10M8 7h3M8 11h3M8 15h3M2 21h20',
  units: 'M3 21V7l6-4 6 4v14M3 21h18M15 21V11l6 3v7M7 9h1M7 13h1M7 17h1M18 15h1M18 18h1',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  wallet: 'M3 7a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM16 12h3M3 9h18',
  receipt: 'M5 3v18l2.5-2 2.5 2 2-2 2 2 2.5-2 2.5 2V3l-2.5 2L14 3l-2 2-2-2-2.5 2zM9 8h6M9 12h6M9 16h3',
  card: 'M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20M6 15h4',
  chart: 'M3 3v18h18M7 15l4-5 3 3 5-7',
  trending: 'M22 7l-8.5 8.5-4-4L2 19M16 7h6v6',
  megaphone: 'M3 11v2a1 1 0 0 0 1 1h2l11 6V4L6 10H4a1 1 0 0 0-1 1M18 8a4 4 0 0 1 0 8',
  wrench: 'M14.7 6.3a4 4 0 1 0 5 5L21 21H3l7-7',
  ticket: 'M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2 2 2 0 0 0 0 4 2 2 0 0 1 0 4 2 2 0 0 1-2 2H6a2 2 0 0 1-2-2 2 2 0 0 0 0-4 2 2 0 0 1 0-4zM10 10v4',
  chat: 'M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-4-1L3 21l1.7-4.5A8.4 8.4 0 0 1 3.6 11 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z',
  message: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.1-1.1a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7A2 2 0 0 1 22 17z',
  sms: 'M8 3h8a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM9 18h6M8 7h8',
  meter: 'M12 14l4-4M12 21a9 9 0 1 1 9-9M12 12h.01',
  calendar: 'M3 9h18M7 3v3M17 3v3M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  vote: 'M9 12l2 2 4-4M4 20h16M6 16V8l6-4 6 4v8',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  check: 'M20 6 9 17l-5-5',
  checkCircle: 'M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4l-10 10-3-3',
  x: 'M18 6 6 18M6 6l12 12',
  xCircle: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM15 9l-6 6M9 9l6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.6V4.4a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.2a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1z',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  print: 'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M6 14h12v7H6z',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v3M14 20h3M20 20h1',
  lock: 'M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7a4 4 0 1 1 8 0v4',
  unlock: 'M5 11h14a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7a4 4 0 0 1 7.5-2',
  key: 'M15 6h.01M12 9l-9 9v3h3l9-9M15 3a6 6 0 1 1-3 11L9 12',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff: 'M17.9 17.9A10.4 10.4 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 5.1-5.9M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22M9.9 9.9a3 3 0 0 0 4.2 4.2',
  copy: 'M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
  external: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  login: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3',
  chevronDown: 'M6 9l6 6 6-6',
  chevronUp: 'M18 15l-6-6-6 6',
  chevronLeft: 'M15 18l-6-6 6-6',
  chevronRight: 'M9 18l6-6-6-6',
  arrowLeft: 'M19 12H5M12 19l-7-7 7-7',
  arrowRight: 'M5 12h14M12 5l7 7-7 7',
  arrowUpRight: 'M7 17 17 7M7 7h10v10',
  more: 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM19 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM5 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  menu: 'M3 12h18M3 6h18M3 18h18',
  star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
  crown: 'M2 18h20L20 6l-5 4-3-7-3 7-5-4z',
  sparkles: 'M12 3l1.8 4.6L18 9.5l-4.2 1.9L12 16l-1.8-4.6L6 9.5l4.2-1.9zM19 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9zM5 16l.6 1.4 1.4.6-1.4.6L5 20l-.6-1.4L3 18l1.4-.6z',
  alert: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  refresh: 'M23 4v6h-6M1 20v-6h6M20.5 9A9 9 0 0 0 5.6 5.6L1 10M3.5 15A9 9 0 0 0 18.4 18.4L23 14',
  filter: 'M22 3H2l8 9.5V19l4 2v-8.5z',
  sort: 'M11 5h10M11 9h7M11 13h4M3 17l3 3 3-3M6 4v16',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  paperclip: 'M21.4 11.05 12.25 20.2a6 6 0 0 1-8.49-8.49l9.2-9.19a4 4 0 0 1 5.65 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h6',
  image: 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5L5 21',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  mapPin: 'M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6',
  hash: 'M4 9h16M4 15h16M10 3 8 21M16 3l-2 18',
  layers: 'M12 2 2 8l10 6 10-6zM2 16l10 6 10-6M2 12l10 6 10-6',
  database: 'M12 8c4.97 0 9-1.34 9-3s-4.03-3-9-3-9 1.34-9 3 4.03 3 9 3zM3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3',
  activity: 'M22 12h-4l-3 9L9 3l-3 9H2',
  zap: 'M13 2 3 14h9l-1 8 10-12h-9z',
  droplet: 'M12 2.7 6.5 8.2a7.8 7.8 0 1 0 11 0z',
  flame: 'M12 22a7 7 0 0 0 7-7c0-5-4-7-4-12 0 0-4 2-4 7 0-2-3-3-3-3s1 3-1 5a7 7 0 0 0 5 10z',
  car: 'M5 17h14M6 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 17a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4 13l1.5-5A2 2 0 0 1 7.4 6.5h9.2A2 2 0 0 1 18.5 8L20 13v4H4z',
  box: 'M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.2 13.9 7 22l5-3 5 3-1.2-8.1',
  briefcase: 'M4 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12h20',
  calculator: 'M5 2h14a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM7 6h10v3H7zM8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13l3.5 7v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z',
  archive: 'M3 4h18v4H3zM5 8v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4',
  book: 'M4 4a2 2 0 0 1 2-2h14v20H6a2 2 0 0 1-2-2zM8 2v20',
  door: 'M4 21V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v17M2 21h20M13 12h.01',
  siren: 'M12 2a7 7 0 0 0-7 7v6h14V9a7 7 0 0 0-7-7zM4 18h16a2 2 0 0 1 0 4H4a2 2 0 0 1 0-4zM12 2V0',
  shieldCheck: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
  repeat: 'M17 2l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3',
  command: 'M18 3a3 3 0 0 0-3 3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z',
  server: 'M4 2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM4 14h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zM6 6h.01M6 18h.01',
  percent: 'M19 5 5 19M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM17.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  tag: 'M20.6 13.4 12 22l-9-9V3h10zM7.5 7.5h.01',
  smile: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01',
  truck: 'M1 3h15v13H1zM16 8h4l3 3v5h-7M5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  wifi: 'M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01M2 9a16 16 0 0 1 20 0',
  cloud: 'M18 18a4 4 0 0 0 0-8 6 6 0 0 0-11.6-1.5A4 4 0 0 0 6 18z',
  scale: 'M12 3v18M7 21h10M5 7l-3 7h6zM19 7l-3 7h6zM5 7h14',
  wrench2: 'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12.5 8.5 20 16a2 2 0 0 1 0 3 2 2 0 0 1-3 0l-7.5-7.5',
  chevronsUpDown: 'M7 15l5 5 5-5M7 9l5-5 5 5',
  smartphone: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
  credit: 'M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20M6 15h4',
  apartment: 'M3 21h18M6 21V7l6-4 6 4v14M10 9h4M10 13h4M10 17h4',
  gauge: 'M12 21a9 9 0 1 1 9-9M12 12l4-4M12 12h.01',
  printer: 'M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M6 14h12v7H6z',
  sparkle: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z',
};

M.icon = function icon(name, size = 18, cls = '') {
  const path = ICONS[name] || ICONS.info;
  return M.raw(
    `<svg class="i ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
  );
};
M.hasIcon = (name) => !!ICONS[name];
M.ICONS = ICONS;

/* ------------------------------------------------------------------
   9. misc UI-free helpers
   ------------------------------------------------------------------ */
M.colorFor = (seed) => {
  const s = String(seed || 'x');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360;
  return `hsl(${h} 62% 46%)`;
};
M.avatarColor = (seed) => {
  const s = String(seed || 'x');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 37 + s.charCodeAt(i)) % 360;
  return `hsl(${h} 58% 46%)`;
};
M.debounceSearch = M.debounce;
M.log = (...args) => {
  if (M.config && M.config.debug) console.log('%c[مهسا]', 'color:#1D4ED8;font-weight:bold', ...args);
};

M.config = { debug: false, appName: 'مهسا', version: '3.0.0', buildDate: '2026-12-07' };
