/* ============================================================
   مهسا · UI kit + hash router
   ============================================================ */

/* ------------------------------------------------------------------
   1. toasts
   ------------------------------------------------------------------ */
M.toast = function toast(message, type = 'info', duration = 3600) {
  const root = document.getElementById('toastRoot');
  if (!root) return;
  const icons = { success: 'checkCircle', error: 'xCircle', warn: 'alert', info: 'info' };
  const node = M.el('div', { class: `toast ${type}`, role: 'alert' });
  node.innerHTML = `<span class="t-icon">${M.icon(icons[type] || 'info', 17).__raw}</span>
    <span class="t-msg">${M.esc(message)}</span>
    <button class="t-close" aria-label="بستن">${M.icon('x', 14).__raw}</button>`;
  node.querySelector('.t-close').onclick = () => dismiss();
  root.appendChild(node);
  let timer = setTimeout(dismiss, duration);
  function dismiss() {
    clearTimeout(timer);
    node.classList.add('out');
    setTimeout(() => node.remove(), 260);
  }
  return dismiss;
};
M.UI = {};

/* ------------------------------------------------------------------
   2. modal / drawer / confirm
   ------------------------------------------------------------------ */
M.UI.modal = function modal(config = {}) {
  const {
    title = '', subtitle = '', body = '', footer = null, size = '',
    closable = true, onMount = null, className = '',
  } = config;
  const root = document.getElementById('modalRoot');
  const backdrop = M.el('div', { class: 'modal-backdrop' });
  backdrop.innerHTML = `<div class="modal-card ${size} ${className}" role="dialog" aria-modal="true" aria-label="${M.attr(title)}">
      <div class="modal-head">
        <div class="grow">
          ${title ? `<h2>${M.esc(title)}</h2>` : ''}
          ${subtitle ? `<div class="mh-sub">${M.esc(subtitle)}</div>` : ''}
        </div>
        ${closable ? `<button class="modal-close" aria-label="بستن">${M.icon('x', 16).__raw}</button>` : ''}
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
    </div>`;
  root.appendChild(backdrop);

  const api = {
    el: backdrop.querySelector('.modal-card'),
    body: backdrop.querySelector('.modal-body'),
    close() {
      backdrop.style.opacity = '0';
      backdrop.style.transition = 'opacity .18s';
      setTimeout(() => backdrop.remove(), 160);
      document.removeEventListener('keydown', onKey);
    },
  };
  function onKey(ev) {
    if (ev.key === 'Escape' && closable) api.close();
  }
  document.addEventListener('keydown', onKey);
  const closeBtn = backdrop.querySelector('.modal-close');
  if (closeBtn) closeBtn.onclick = () => api.close();
  backdrop.addEventListener('mousedown', (ev) => {
    if (ev.target === backdrop && closable) api.close();
  });
  if (typeof onMount === 'function') onMount(api.el, api);
  return api;
};

M.UI.confirm = function confirm({ title = 'تأیید عملیات', message = '', confirmText = 'تأیید', cancelText = 'انصراف', danger = false, icon = null }) {
  return new Promise((resolve) => {
    const m = M.UI.modal({
      title,
      size: 'slim',
      body: `<div class="row g12" style="align-items:flex-start">
          <span style="width:38px;height:38px;border-radius:10px;display:grid;place-items:center;flex:none;background:${
            danger ? 'var(--danger-soft);color:var(--danger)' : 'var(--blue-soft);color:var(--blue-deep)'
          }">${M.icon(icon || (danger ? 'alert' : 'help'), 19).__raw}</span>
          <div style="font-size:13.5px;line-height:1.9">${M.esc(message)}</div>
        </div>`,
      footer: `<button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-ok>${M.esc(confirmText)}</button>
        <button class="btn btn-ghost" data-cancel>${M.esc(cancelText)}</button>`,
      onMount(el) {
        el.querySelector('[data-ok]').onclick = () => { m.close(); resolve(true); };
        el.querySelector('[data-cancel]').onclick = () => { m.close(); resolve(false); };
      },
    });
  });
};

M.UI.drawer = function drawer({ title = '', subtitle = '', body = '', footer = null, wide = false, onMount = null }) {
  const root = document.getElementById('modalRoot');
  const wrap = M.el('div');
  wrap.innerHTML = `<div class="drawer-backdrop"></div>
    <aside class="drawer ${wide ? 'wide' : ''}">
      <div class="drawer-head">
        <div class="grow">
          <h2>${M.esc(title)}</h2>
          ${subtitle ? `<div class="mh-sub" style="font-size:12px;color:var(--muted);margin-top:3px">${M.esc(subtitle)}</div>` : ''}
        </div>
        <button class="modal-close" aria-label="بستن">${M.icon('x', 16).__raw}</button>
      </div>
      <div class="drawer-body">${body}</div>
      ${footer ? `<div class="drawer-foot">${footer}</div>` : ''}
    </aside>`;
  root.appendChild(wrap);
  const api = { el: wrap.querySelector('.drawer'), close: () => wrap.remove() };
  wrap.querySelector('.modal-close').onclick = api.close;
  wrap.querySelector('.drawer-backdrop').onclick = api.close;
  document.addEventListener('keydown', function esc(ev) {
    if (ev.key === 'Escape') { api.close(); document.removeEventListener('keydown', esc); }
  });
  if (typeof onMount === 'function') onMount(api.el, api);
  return api;
};

/* ------------------------------------------------------------------
   3. form building blocks
   ------------------------------------------------------------------ */
M.UI.field = function field({ label = '', name = '', type = 'text', value = '', placeholder = '', hint = '', required = false, attrs = '', options = null, rows = 3, addon = null, help = '' }) {
  const id = `f_${name}_${Math.random().toString(36).slice(2, 7)}`;
  let control = '';
  if (type === 'textarea') {
    control = `<textarea class="textarea" id="${id}" name="${name}" rows="${rows}" placeholder="${M.attr(placeholder)}" ${attrs}>${M.esc(value)}</textarea>`;
  } else if (type === 'select') {
    control = `<select class="select" id="${id}" name="${name}" ${attrs}>${(options || [])
      .map((o) => `<option value="${M.attr(o.value)}" ${String(o.value) === String(value) ? 'selected' : ''}>${M.esc(o.label)}</option>`)
      .join('')}</select>`;
  } else if (type === 'checkbox') {
    return `<label class="check ${name}-wrap"><input type="checkbox" name="${name}" id="${id}" ${value ? 'checked' : ''} ${attrs}/>
      <span>${M.esc(label)}${hint ? `<span class="hint" style="display:block">${M.esc(hint)}</span>` : ''}</span></label>`;
  } else if (type === 'switch') {
    return `<label class="switch"><input type="checkbox" name="${name}" id="${id}" ${value ? 'checked' : ''} ${attrs}/><span class="track"></span>
      <span style="font-size:13px;font-weight:600">${M.esc(label)}</span></label>`;
  } else {
    const money = type === 'money';
    control = `<input class="input ${money ? 'money-input' : ''}" id="${id}" name="${name}" type="${money ? 'text' : type}" inputmode="${money || type === 'number' || type === 'tel' ? 'numeric' : 'text'}"
      value="${M.attr(money ? (value ? M.fmtNum(value, { latin: true }) : '') : value)}" placeholder="${M.attr(placeholder)}" ${attrs}/>`;
  }
  const withAddon = addon
    ? `<div class="input-group">${control}<span class="addon">${M.esc(addon)}</span></div>`
    : control;
  return `<div class="field">
      ${label ? `<label for="${id}">${M.esc(label)}${required ? ' <span class="req">*</span>' : ''}</label>` : ''}
      ${withAddon}
      ${hint || help ? `<span class="hint">${M.esc(hint || help)}</span>` : ''}
    </div>`;
};

M.UI.formValues = function formValues(scope) {
  const out = {};
  M.$$('input,select,textarea', scope).forEach((el) => {
    if (!el.name) return;
    if (el.type === 'checkbox') out[el.name] = el.checked;
    else if (el.classList.contains('money-input')) out[el.name] = M.parseMoney(el.value);
    else out[el.name] = el.value.trim();
  });
  return out;
};

M.UI.bindMoneyInputs = function bindMoneyInputs(scope = document) {
  M.$$('.money-input', scope).forEach((input) => {
    if (input.dataset.moneyBound) return;
    input.dataset.moneyBound = '1';
    const format = () => {
      const raw = M.toEn(input.value).replace(/[^\d]/g, '');
      if (!raw) { input.value = ''; return; }
      const pos = input.selectionStart;
      const before = input.value.length;
      input.value = M.fmtNum(raw);
      const after = input.value.length;
      try { input.setSelectionRange(pos + (after - before), pos + (after - before)); } catch (e) {}
    };
    input.addEventListener('input', format);
  });
};

/** Jalali date field: 3 selects (day / month / year) */
M.UI.dateField = function dateField({ label = 'تاریخ', name = 'date', value = Date.now(), required = false }) {
  const d = new Date(value);
  const { jy, jm, jd } = M.toJalali(d);
  const years = [];
  const thisYear = M.toJalali().jy;
  for (let y = thisYear + 1; y >= thisYear - 6; y--) years.push(y);
  const days = M.jMonthDays(jy, jm);
  return `<div class="field">
    ${label ? `<label>${M.esc(label)}${required ? ' <span class="req">*</span>' : ''}</label>` : ''}
    <div class="row g6">
      <select class="select" name="${name}_d" data-jdate="d">${Array.from({ length: days }, (_, i) => i + 1)
        .map((d2) => `<option value="${d2}" ${d2 === jd ? 'selected' : ''}>${M.fmtNum(d2)}</option>`)
        .join('')}</select>
      <select class="select" name="${name}_m" data-jdate="m">${M.JALALI_MONTHS.map(
        (m, i) => `<option value="${i + 1}" ${i + 1 === jm ? 'selected' : ''}>${m}</option>`
      ).join('')}</select>
      <select class="select" name="${name}_y" data-jdate="y">${years
        .map((y) => `<option value="${y}" ${y === jy ? 'selected' : ''}>${M.fmtNum(y)}</option>`)
        .join('')}</select>
    </div>
  </div>`;
};

M.UI.readDate = function readDate(scope, name = 'date') {
  const y = Number(scope.querySelector(`[name="${name}_y"]`).value);
  const m = Number(scope.querySelector(`[name="${name}_m"]`).value);
  const d = Number(scope.querySelector(`[name="${name}_d"]`).value);
  return M.fromJalali(y, m, Math.min(d, M.jMonthDays(y, m))).getTime();
};

M.UI.empty = function empty({ icon = 'inbox', title = 'چیزی اینجا نیست', desc = '', action = '' }) {
  return `<div class="empty">
    <div class="em-icon">${M.icon(icon, 26).__raw}</div>
    <h4>${M.esc(title)}</h4>
    ${desc ? `<p>${M.esc(desc)}</p>` : ''}
    ${action}
  </div>`;
};

M.UI.avatar = function avatar(name, { size = '', color = null, cls = '' } = {}) {
  return `<span class="avatar ${size} ${cls}" style="background:${color || M.avatarColor(name)}">${M.esc(M.initials(name))}</span>`;
};

M.UI.badge = function badge(text, color = 'neutral', { dot = false, icon = null } = {}) {
  const map = { neutral: '', blue: 'badge-blue', green: 'badge-green', amber: 'badge-amber', red: 'badge-red', violet: 'badge-violet', teal: 'badge-teal', gold: 'badge-gold' };
  return `<span class="badge ${map[color] || ''}">${dot ? '<span class="dot"></span>' : ''}${icon ? M.icon(icon, 12).__raw : ''}${M.esc(text)}</span>`;
};

M.UI.statusBadge = function statusBadge(group, key) {
  const dict = M.C[group] || {};
  const item = dict[key] || { label: key, color: 'neutral' };
  return M.UI.badge(item.label, item.color, { dot: true });
};

M.UI.planBadge = function planBadge(building) {
  const plan = M.Perm.planLabel(building);
  return plan === 'برتر'
    ? `<span class="badge badge-gold">${M.icon('crown', 12).__raw} پلن برتر</span>`
    : `<span class="badge">پلن رایگان</span>`;
};

M.UI.kpi = function kpi({ label, value, sub = '', icon = 'activity', tone = '', spark = null, action = '' }) {
  return `<div class="kpi ${tone}" ${action ? `data-kpi-action="${M.attr(action)}" style="cursor:pointer"` : ''}>
    <div class="k-top">
      <span class="k-ico">${M.icon(icon, 16).__raw}</span>
      <span class="k-label">${M.esc(label)}</span>
    </div>
    <div class="k-value">${value}</div>
    ${sub ? `<div class="k-foot">${sub}</div>` : ''}
    ${spark ? `<div class="k-spark">${spark}</div>` : ''}
  </div>`;
};

M.UI.tabs = function tabs(items, active, dataAttr = 'data-tab') {
  return `<div class="tabs">${items
    .map(
      (i) =>
        `<button class="tab ${i.key === active ? 'active' : ''}" ${dataAttr}="${M.attr(i.key)}">${i.icon ? M.icon(i.icon, 15).__raw : ''}${M.esc(i.label)}${
          i.count !== undefined ? `<span class="cnt">${M.fmtNum(i.count)}</span>` : ''
        }</button>`
    )
    .join('')}</div>`;
};

M.UI.pagination = function pagination({ page, pages, total }) {
  if (pages <= 1) return '';
  const nums = [];
  const from = Math.max(1, page - 2), to = Math.min(pages, page + 2);
  for (let i = from; i <= to; i++) nums.push(i);
  return `<div class="row-b mt16" style="flex-wrap:wrap;gap:8px">
    <span class="tiny muted">${M.fmtNum(total)} مورد — صفحه ${M.fmtNum(page)} از ${M.fmtNum(pages)}</span>
    <div class="row g4">
      <button class="btn btn-sm btn-outline" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>${M.icon('chevronRight', 14).__raw}</button>
      ${nums.map((n) => `<button class="btn btn-sm ${n === page ? 'btn-primary' : 'btn-outline'}" data-page="${n}">${M.fmtNum(n)}</button>`).join('')}
      <button class="btn btn-sm btn-outline" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>${M.icon('chevronLeft', 14).__raw}</button>
    </div>
  </div>`;
};

M.UI.copyBtn = function copyBtn(text, label = 'کپی') {
  return `<button class="btn btn-xs btn-soft" data-copy="${M.attr(text)}">${M.icon('copy', 13).__raw} ${M.esc(label)}</button>`;
};

M.UI.bindCopy = function bindCopy(scope = document) {
  M.delegate(scope, 'click', '[data-copy]', async (ev, btn) => {
    const ok = await M.copyText(btn.dataset.copy);
    M.toast(ok ? 'کپی شد.' : 'کپی ناموفق بود؛ متن را دستی انتخاب کنید.', ok ? 'success' : 'error', 2000);
  });
};

/** small confirm-then-run helper for buttons with data-confirm */
M.UI.bindConfirms = function bindConfirms(scope = document, handler) {
  M.delegate(scope, 'click', '[data-confirm]', async (ev, btn) => {
    ev.preventDefault();
    const ok = await M.UI.confirm({ message: btn.dataset.confirm, danger: btn.dataset.confirmDanger === '1', confirmText: btn.dataset.confirmOk || 'تأیید' });
    if (ok) handler(btn);
  });
};

M.UI.progress = (percent, tone = '') => `<div class="progress ${tone}"><i style="width:${Math.max(0, Math.min(100, percent))}%"></i></div>`;

M.UI.statStrip = function statStrip(items) {
  return `<div class="stat-strip">${items
    .map((i) => `<div><div class="ss-label">${M.esc(i.label)}</div><div class="ss-value" ${i.color ? `style="color:${i.color}"` : ''}>${i.value}</div></div>`)
    .join('')}</div>`;
};

M.UI.emojiHit = (text) => /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(String(text || ''));

/* ------------------------------------------------------------------
   4. router
   ------------------------------------------------------------------ */
M.Router = (function () {
  const routes = new Map();
  let current = { path: '', params: {} };
  let mountEl = null;
  let onAfter = null;

  function parse() {
    const hash = location.hash.replace(/^#\/?/, '');
    const [path, query] = hash.split('?');
    const params = {};
    if (query) {
      new URLSearchParams(query).forEach((v, k) => (params[k] = v));
    }
    return { path: path || '', params };
  }

  function define(path, handler, options = {}) {
    routes.set(path, { handler, ...options });
  }

  function go(path, { replace = false } = {}) {
    const target = '#/' + String(path).replace(/^#?\//, '');
    if (replace) history.replaceState(null, '', target);
    else if (location.hash === target) render();
    else location.hash = target;
  }

  function resolve() {
    const { path, params } = parse();
    let route = routes.get(path);
    let matchedPath = path;
    if (!route) {
      // try prefix match: app/units/unt_1 → app/units
      const segments = path.split('/');
      while (segments.length > 1 && !route) {
        segments.pop();
        matchedPath = segments.join('/');
        route = routes.get(matchedPath);
      }
      if (route && path.slice(matchedPath.length + 1)) params.id = path.slice(matchedPath.length + 1);
    }
    if (!route) {
      route = routes.get('404');
      matchedPath = '404';
    }
    current = { path, matchedPath, params, route };
    return current;
  }

  function render() {
    const ctx = resolve();
    if (!ctx.route) return;
    // guards
    const session = M.Auth.session();
    if (ctx.route.requiresAuth && !session) {
      M.toast('برای ادامه وارد شوید.', 'warn');
      M.Landing && M.Landing.showLogin ? M.Landing.showLogin() : go('login');
      return;
    }
    if (ctx.route.role && session) {
      const user = M.Auth.currentUser();
      const allowed = Array.isArray(ctx.route.role) ? ctx.route.role.includes(user.role) : user.role === ctx.route.role;
      if (!allowed) {
        M.toast('دسترسی به این بخش برای نقش شما مجاز نیست.', 'error');
        go(M.Shell.homeRoute());
        return;
      }
    }
    if (!mountEl) mountEl = document.getElementById('pageMount');
    if (mountEl) mountEl.innerHTML = '<div style="padding:60px;text-align:center"><span class="spinner" style="width:22px;height:22px;color:var(--blue)"></span></div>';
    try {
      const out = ctx.route.handler(ctx.params, ctx);
      if (mountEl) {
        if (out && out.__raw !== undefined) mountEl.innerHTML = out.__raw;
        else if (typeof out === 'string') mountEl.innerHTML = out;
      }
      M.Shell && M.Shell.syncActive();
      if (ctx.route.after) setTimeout(() => ctx.route.after(ctx.params), 0);
      if (typeof out === 'function') out();
      M.Chart.attach(mountEl || document);
      M.UI.bindMoneyInputs(mountEl || document);
      M.UI.bindCopy(mountEl || document);
    } catch (err) {
      console.error('[router] render failed', err);
      if (mountEl)
        mountEl.innerHTML = `<div class="card card-pad" style="border-color:var(--danger)">
          <h3 style="color:var(--danger);font-size:15px">خطا در نمایش این صفحه</h3>
          <p class="small muted mt8">${M.esc(err.message)}</p>
          <button class="btn btn-sm btn-outline mt16" onclick="location.reload()">بارگذاری مجدد</button>
        </div>`;
    }
    document.title = (ctx.route.title ? ctx.route.title + ' — ' : '') + 'مهسا';
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function setMount(el) { mountEl = el; }

  function start() {
    window.addEventListener('hashchange', render);
    if (!location.hash) location.hash = '#/';
    render();
  }

  return { define, go, render, start, setMount, get current() { return current; }, routes, parse, onAfter: (fn) => (onAfter = fn) };
})();

/* Convenience page registry used by feature modules */
M.Pages = {};
M.definePage = (path, pageFn, options = {}) => {
  M.Router.define(path, (params, ctx) => {
    const fn = M.Pages[pageFn];
    if (!fn) return `<div class="card card-pad">صفحه <code>${M.esc(pageFn)}</code> هنوز ساخته نشده است.</div>`;
    return fn(params, ctx);
  }, options);
};

/* ------------------------------------------------------------------
   5. small view helpers shared by pages
   ------------------------------------------------------------------ */
M.View = {
  pageHead({ title = '', subtitle = '', breadcrumbs = [], actions = '', icon = null }) {
    return `<div class="page-head">
      <div>
        ${breadcrumbs.length ? `<div class="breadcrumbs">${breadcrumbs.map((b, i) => `<span>${M.esc(b)}</span>${i < breadcrumbs.length - 1 ? '<span class="sep">/</span>' : ''}`).join('')}</div>` : ''}
        <h1>${icon ? `<span style="color:var(--blue)">${M.icon(icon, 21).__raw}</span>` : ''}${M.esc(title)}</h1>
        ${subtitle ? `<div class="ph-sub">${M.esc(subtitle)}</div>` : ''}
      </div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ''}
    </div>`;
  },

  searchBox({ placeholder = 'جستجو…', value = '', id = 'q' }) {
    return `<div class="search-inp">${M.icon('search', 15).__raw}<input class="input" id="${id}" placeholder="${M.attr(placeholder)}" value="${M.attr(value)}"/></div>`;
  },

  planGate(featureKey, { title = '', desc = '', cta = true } = {}) {
    const f = M.C.FEATURES[featureKey] || {};
    const building = M.Auth.currentBuilding();
    return `<div class="lock-screen">
      <div class="ls-ico">${M.icon('crown', 28).__raw}</div>
      <h3>${M.esc(title || f.label || 'قابلیت ویژه')}</h3>
      <p>${M.esc(desc || 'این بخش در پلن برتر مهسا فعال است. با ارتقا، همه امکانات حرفه‌ای را بدون محدودیت استفاده کنید.')}</p>
      <ul class="ls-list">
        <li>${M.icon('checkCircle', 15).__raw} واحد نامحدود و مدیریت چند ساختمان</li>
        <li>${M.icon('checkCircle', 15).__raw} پرداخت آنلاین شارژ با درگاه بانکی</li>
        <li>${M.icon('checkCircle', 15).__raw} پیامک انبوه، کنتور، مجمع و گزارش PDF</li>
        <li>${M.icon('checkCircle', 15).__raw} حذف کامل تبلیغات از پنل</li>
      </ul>
      ${cta ? `<button class="btn btn-gold btn-lg" data-action="upgrade">${M.icon('crown', 16).__raw} ارتقا به پلن برتر — ${M.fmtNum(M.C.PLANS.premium.price)} تومان / سال</button>` : ''}
      <div class="mt16 tiny muted">${building ? `پلن فعلی: ${M.Perm.planLabel(building)} · بدون قرارداد، لغو در هر زمان` : ''}</div>
    </div>`;
  },

  adBanner() {
    return `<div class="ad-banner">
      <span class="ad-ico">${M.icon('sparkles', 17).__raw}</span>
      <div class="ad-text"><b>تبلیغ — پلن رایگان</b>با پلن برتر تبلیغات حذف می‌شود، پیامک و پرداخت آنلاین فعال می‌شود.</div>
      <button class="btn btn-sm btn-gold" data-action="upgrade">ارتقا</button>
    </div>`;
  },

  statCard({ label, value, sub = '', tone = '', icon = 'activity' }) {
    return M.UI.kpi({ label, value, sub, tone, icon });
  },
};
