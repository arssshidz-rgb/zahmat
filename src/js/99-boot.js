/* ============================================================
   مهسا · boot: theme, session, global event delegation, shortcuts
   ============================================================ */

(function boot() {
  /* ---------------- 1. theme + meta ---------------- */
  function applyTheme() {
    const theme = (M.Store.state.settings && M.Store.state.settings.theme) || 'light';
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0B1220' : '#1D4ED8');
  }

  /* ---------------- 2. global action dispatcher ---------------- */
  function runAction(el, ev) {
    const name = el.dataset.act || el.dataset.action2;
    if (!name) return false;
    const fn = M.Actions[name];
    if (!fn) {
      console.warn('[mahsa] action not registered:', name);
      return false;
    }
    try {
      fn(el.dataset, el, ev);
    } catch (err) {
      console.error('[action]', name, err);
      M.toast('خطا در اجرای عملیات: ' + (err.message || ''), 'error', 4000);
    }
    return true;
  }

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-act]');
    if (!el) return;
    if (el.disabled) return;
    const tag = el.tagName;
    if (tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA') return; // handled by change/input
    if (runAction(el, ev)) {
      if (el.dataset.stop !== 'false') ev.preventDefault();
    }
  });

  document.addEventListener('change', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-act], [data-change]');
    if (!el) return;
    if (el.dataset.act) {
      const fn = M.Actions[el.dataset.act];
      if (fn) {
        try { fn(el.dataset, el, ev); } catch (err) { console.error('[change]', err); M.toast('خطا: ' + err.message, 'error'); }
        return;
      }
    }
    if (el.dataset.change) {
      const fn = M.Actions[el.dataset.change];
      if (fn) {
        try { fn(el.dataset, el, ev); } catch (err) { console.error('[change]', err); }
      }
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      const top = M.UI.topModal && M.UI.topModal();
      if (top) { ev.stopPropagation(); top.close(); }
    }
  });

  /* ---------------- 3. search inputs ---------------- */
  const SEARCHES = {
    unitQ: (v) => { unitsState.q = v; unitsState.page = 1; },
    payQ: (v) => { payState.q = v; payState.page = 1; },
    tktQ: (v) => { tktState.q = v; },
    docQ: (v) => { docState.q = v; },
    admQ: (v) => { adminState.q = v; },
    usrQ: (v) => { adminState.q = v; },
    audQ: (v) => { auditState.q = v; },
    smsSearch: () => {},
  };

  let searchTimer = null;
  document.addEventListener('input', (ev) => {
    const id = ev.target && ev.target.id;
    if (!id || !SEARCHES[id]) return;
    const value = ev.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      SEARCHES[id](value);
      refreshKeepFocus(id, value);
    }, 260);
  });

  function refreshKeepFocus(id, value) {
    const active = document.activeElement;
    const selStart = active && active.selectionStart;
    M.Router.render();
    const next = document.getElementById(id);
    if (next) {
      next.focus();
      if (selStart !== null && selStart !== undefined && next.setSelectionRange) {
        try { next.setSelectionRange(selStart, selStart); } catch (e) { /* number inputs */ }
      }
      if (next.value !== value) next.value = value;
    }
  }

  /* ---------------- 4. keyboard shortcuts ---------------- */
  function isTyping(ev) {
    const t = ev.target;
    if (!t) return false;
    return ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable;
  }

  const GOTO = ['app/dashboard', 'app/units', 'app/billing', 'app/payments', 'app/expenses', 'app/tickets', 'app/chat', 'app/reports', 'app/settings'];

  document.addEventListener('keydown', (ev) => {
    const mod = ev.metaKey || ev.ctrlKey;
    if (mod && (ev.key === 'k' || ev.key === 'K')) {
      ev.preventDefault();
      if (M.Auth.session()) M.CommandPalette.open();
      return;
    }
    if (mod && ev.key === '/') {
      ev.preventDefault();
      const search = document.querySelector('#unitQ, #payQ, #tktQ, #admQ');
      if (search) search.focus();
      return;
    }
    if (ev.altKey && /^[1-9]$/.test(ev.key) && !isTyping(ev) && M.Auth.session()) {
      ev.preventDefault();
      const list = M.Shell.navFor(M.Auth.currentUser().role).flatMap((g) => g.items);
      const item = list[Number(ev.key) - 1];
      if (item) M.Router.go(item.route);
      return;
    }
    if (ev.key === 'g' && !isTyping(ev) && !mod && !ev.altKey) {
      pendingG = true;
      setTimeout(() => (pendingG = false), 900);
      return;
    }
    if (pendingG && !isTyping(ev) && M.Auth.session()) {
      const map = { d: 'app/dashboard', u: 'app/units', b: 'app/billing', p: 'app/payments', t: 'app/tickets', r: 'app/reports', s: 'app/settings' };
      const route = map[ev.key.toLowerCase()];
      pendingG = false;
      if (route) M.Router.go(route);
    }
  });
  let pendingG = false;

  /* ---------------- 4b. mobile sidebar backdrop ---------------- */
  function syncSidebarBackdrop() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    const open = sidebar.classList.contains('open');
    let backdrop = document.getElementById('sbBackdrop');
    if (open && !backdrop && window.innerWidth <= 900) {
      backdrop = document.createElement('div');
      backdrop.id = 'sbBackdrop';
      backdrop.className = 'sb-backdrop';
      backdrop.addEventListener('click', () => sidebar.classList.remove('open'));
      document.body.appendChild(backdrop);
    } else if (!open && backdrop) {
      backdrop.remove();
    }
  }
  document.addEventListener('click', (ev) => {
    if (ev.target.closest && ev.target.closest('[data-action="open-sidebar"], [data-action="close-sidebar"], [data-nav]')) {
      setTimeout(syncSidebarBackdrop, 0);
    }
  });
  window.addEventListener('resize', syncSidebarBackdrop);

  /* ---------------- 5. global helpers ---------------- */
  M.Actions['drawer.close'] = () => {
    const drawer = document.querySelector('.drawer-backdrop .drawer');
    if (drawer) {
      const close = drawer.querySelector('[data-drawer-close]');
      if (close) close.click();
    }
    const anyBackdrop = document.querySelectorAll('.modal-backdrop, .drawer-backdrop');
    if (anyBackdrop.length && M.UI.topModal && M.UI.topModal()) M.UI.topModal().close();
  };

  M.Actions['settings.saveProfile'] = () => {
    const form = document.getElementById('resProfileForm') || document.getElementById('profileForm');
    if (!form) return;
    const v = M.UI.formValues(form);
    const me = M.Auth.currentUser();
    M.Store.commit((s) => {
      const u = s.users.find((x) => x.id === me.id);
      if (!u) return;
      if (v.name) { u.name = v.name; u.avatarColor = M.colorFor ? M.colorFor(v.name) : u.avatarColor; }
      if (v.email !== undefined) u.email = v.email;
    });
    M.toast('پروفایل ذخیره شد.', 'success');
    M.Shell.mount({ force: true });
    M.Router.render();
  };

  /* money/date inputs get a nicer experience everywhere */
  document.addEventListener('focusin', (ev) => {
    if (ev.target && ev.target.matches && ev.target.matches('input[data-money]')) {
      ev.target.select();
    }
  });

  /* ---------------- 6. network + error handling ---------------- */
  window.addEventListener('error', (ev) => {
    console.error('[mahsa] runtime error', ev.error || ev.message);
  });
  window.addEventListener('unhandledrejection', (ev) => {
    console.error('[mahsa] unhandled rejection', ev.reason);
    const msg = (ev.reason && ev.reason.message) || '';
    if (msg) M.toast('خطای غیرمنتظره: ' + msg, 'error', 4000);
  });

  /* ---------------- 7. service worker (PWA) ---------------- */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol === 'file:') return;
    navigator.serviceWorker.register('sw.js').catch(() => { /* preview sandbox / no sw */ });
  }

  /* ---------------- 8. cross-tab sync ---------------- */
  window.addEventListener('storage', (ev) => {
    if (!ev.key) return;
    if (ev.key === M.Store.KEY || (M.storage && ev.key === M.storage.key?.('mahsa.state'))) {
      M.Store.reload && M.Store.reload();
    }
  });

  /* ---------------- 9. start ---------------- */
  function start() {
    applyTheme();
    const session = M.Auth.session();
    if (session) {
      const user = M.Auth.currentUser();
      if (!user) {
        M.Auth.logout();
      } else if (M.Auth.currentBuilding && !M.Auth.currentBuilding() && user.role !== 'owner' && user.role !== 'resident') {
        const first = M.S.buildingsOf(user.id)[0];
        if (first) M.Auth.switchBuilding(first.id);
      }
    }
    if (!location.hash) {
      location.hash = session && M.Auth.currentUser() ? '#/' + M.Shell.homeRoute() : '#/';
    }
    M.Router.start();
    registerSW();
    if (M.Store.state.settings.maintenanceMode && session) {
      M.toast('سامانه در حالت تعمیرات است؛ برخی بخش‌ها ممکن است در دسترس نباشند.', 'warn', 5000);
    }
    console.info('%c مهسا ', 'background:#1D4ED8;color:#fff;border-radius:4px', 'نسخه', M.config.version, '— آماده');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
