/* ============================================================
   مهسا · App shell: sidebar, topbar, command palette,
   notification center, theme, plan upgrade
   ============================================================ */

/* ------------------------------------------------------------------
   1. plan service (upgrade flow)
   ------------------------------------------------------------------ */
M.Plan = {
  price(months = 12) {
    return Math.round((M.C.PLANS.premium.price / 12) * months);
  },
  upgrade(buildingId, months = 12) {
    const building = M.S.building(buildingId);
    if (!building) return { ok: false, error: 'ساختمان یافت نشد.' };
    const base = Math.max(Date.now(), building.planExpiresAt || 0);
    M.Store.commit((s) => {
      const b = s.buildings.find((x) => x.id === buildingId);
      b.plan = 'premium';
      b.planStartedAt = b.planStartedAt || Date.now();
      b.planExpiresAt = base + months * 30 * 86400000;
      s.notifications.unshift({
        id: M.uid('ntf'), userId: b.managerId, buildingId, type: 'system',
        title: 'پلن برتر فعال شد 🎉', body: `اعتبار تا ${M.jDate(b.planExpiresAt)}`,
        link: 'settings', read: false, at: Date.now(),
      });
    });
    M.Audit.log('plan.upgrade', 'building', buildingId, { months });
    return { ok: true, expiresAt: M.S.building(buildingId).planExpiresAt };
  },
  downgrade(buildingId) {
    M.Store.commit((s) => {
      const b = s.buildings.find((x) => x.id === buildingId);
      if (b) { b.plan = 'free'; b.planExpiresAt = null; }
    });
    M.Audit.log('plan.downgrade', 'building', buildingId);
  },
};

/* ------------------------------------------------------------------
   2. shell
   ------------------------------------------------------------------ */
M.Shell = (function () {
  let mounted = false;

  const NAV = {
    manager: [
      { group: 'عمومی', items: [
        { key: 'dashboard', label: 'داشبورد', icon: 'grid', route: 'app/dashboard' },
        { key: 'chat', label: 'گفتگو', icon: 'chat', route: 'app/chat' },
        { key: 'announcements', label: 'اطلاعیه‌ها', icon: 'megaphone', route: 'app/announcements' },
        { key: 'tickets', label: 'خرابی و درخواست', icon: 'ticket', route: 'app/tickets', badge: 'openTickets' },
      ]},
      { group: 'مالی', items: [
        { key: 'billing', label: 'صدور شارژ', icon: 'receipt', route: 'app/billing' },
        { key: 'payments', label: 'پرداخت‌ها', icon: 'card', route: 'app/payments', badge: 'pendingPayments' },
        { key: 'expenses', label: 'هزینه‌ها', icon: 'wallet', route: 'app/expenses' },
        { key: 'accounting', label: 'حسابداری و صندوق', icon: 'calculator', route: 'app/accounting' },
        { key: 'reports', label: 'گزارش‌ها', icon: 'chart', route: 'app/reports', plan: 'advancedReports' },
      ]},
      { group: 'ساختمان', items: [
        { key: 'units', label: 'واحدها و ساکنین', icon: 'units', route: 'app/units' },
        { key: 'meters', label: 'کنتورها', icon: 'meter', route: 'app/meters' },
        { key: 'reservations', label: 'رزرو امکانات', icon: 'calendar', route: 'app/reservations', badge: 'pendingReservations' },
        { key: 'polls', label: 'مجمع و رأی‌گیری', icon: 'vote', route: 'app/polls', plan: 'polls' },
        { key: 'documents', label: 'اسناد و مدارک', icon: 'folder', route: 'app/documents' },
        { key: 'assets', label: 'تجهیزات و سرویس', icon: 'wrench', route: 'app/assets' },
        { key: 'staff', label: 'کارکنان و پیمانکاران', icon: 'users', route: 'app/staff' },
      ]},
      { group: 'ابزارها', items: [
        { key: 'sms', label: 'پیامک', icon: 'sms', route: 'app/sms', plan: 'sms' },
        { key: 'settings', label: 'تنظیمات', icon: 'settings', route: 'app/settings' },
        { key: 'audit', label: 'گزارش فعالیت', icon: 'activity', route: 'app/audit' },
      ]},
    ],
    accountant: [
      { group: 'عمومی', items: [
        { key: 'dashboard', label: 'داشبورد', icon: 'grid', route: 'app/dashboard' },
        { key: 'chat', label: 'گفتگو', icon: 'chat', route: 'app/chat' },
        { key: 'tickets', label: 'خرابی و درخواست', icon: 'ticket', route: 'app/tickets' },
      ]},
      { group: 'مالی', items: [
        { key: 'billing', label: 'صدور شارژ', icon: 'receipt', route: 'app/billing' },
        { key: 'payments', label: 'پرداخت‌ها', icon: 'card', route: 'app/payments' },
        { key: 'expenses', label: 'هزینه‌ها', icon: 'wallet', route: 'app/expenses' },
        { key: 'accounting', label: 'حسابداری و صندوق', icon: 'calculator', route: 'app/accounting' },
        { key: 'reports', label: 'گزارش‌ها', icon: 'chart', route: 'app/reports', plan: 'advancedReports' },
      ]},
      { group: 'ساختمان', items: [
        { key: 'units', label: 'واحدها و ساکنین', icon: 'units', route: 'app/units' },
        { key: 'documents', label: 'اسناد و مدارک', icon: 'folder', route: 'app/documents' },
      ]},
      { group: 'ابزارها', items: [{ key: 'audit', label: 'گزارش فعالیت', icon: 'activity', route: 'app/audit' }]},
    ],
    staff: [
      { group: 'عمومی', items: [
        { key: 'dashboard', label: 'داشبورد', icon: 'grid', route: 'app/dashboard' },
        { key: 'tickets', label: 'خرابی و درخواست', icon: 'ticket', route: 'app/tickets', badge: 'openTickets' },
        { key: 'chat', label: 'گفتگو', icon: 'chat', route: 'app/chat' },
      ]},
      { group: 'ساختمان', items: [
        { key: 'assets', label: 'تجهیزات و سرویس', icon: 'wrench', route: 'app/assets' },
        { key: 'meters', label: 'کنتورها', icon: 'meter', route: 'app/meters' },
        { key: 'reservations', label: 'رزرو امکانات', icon: 'calendar', route: 'app/reservations' },
      ]},
    ],
    resident: [
      { group: 'خانه', items: [
        { key: 'home', label: 'خانه', icon: 'home', route: 'me/home' },
        { key: 'invoices', label: 'شارژ و پرداخت', icon: 'receipt', route: 'me/invoices' },
        { key: 'tickets', label: 'درخواست و خرابی', icon: 'ticket', route: 'me/tickets' },
      ]},
      { group: 'ارتباط', items: [
        { key: 'chat', label: 'گفتگوی ساختمان', icon: 'chat', route: 'me/chat' },
        { key: 'announcements', label: 'اطلاعیه‌ها', icon: 'megaphone', route: 'me/announcements' },
      ]},
      { group: 'ساختمان', items: [
        { key: 'reservations', label: 'رزرو امکانات', icon: 'calendar', route: 'me/reservations' },
        { key: 'polls', label: 'مجمع و رأی‌گیری', icon: 'vote', route: 'me/polls' },
        { key: 'documents', label: 'اسناد ساختمان', icon: 'folder', route: 'me/documents' },
      ]},
      { group: 'حساب من', items: [
        { key: 'profile', label: 'پروفایل', icon: 'user', route: 'me/profile' },
      ]},
    ],
    owner: [
      { group: 'سامانه', items: [
        { key: 'overview', label: 'نمای کلی', icon: 'grid', route: 'admin/overview' },
        { key: 'buildings', label: 'ساختمان‌ها', icon: 'building', route: 'admin/buildings' },
        { key: 'users', label: 'کاربران', icon: 'users', route: 'admin/users' },
        { key: 'revenue', label: 'درآمد و پلن‌ها', icon: 'trending', route: 'admin/revenue' },
        { key: 'feedback', label: 'بازخوردها', icon: 'star', route: 'admin/feedback' },
        { key: 'settings', label: 'تنظیمات سامانه', icon: 'settings', route: 'admin/settings' },
      ]},
    ],
  };

  const BADGES = {
    openTickets: () => {
      const b = M.Auth.currentBuilding();
      return b ? M.S.tickets(b.id).filter((t) => ['open', 'in_progress'].includes(t.status)).length : 0;
    },
    pendingPayments: () => {
      const b = M.Auth.currentBuilding();
      return b ? M.Pay.stats(b.id).pending.length : 0;
    },
    pendingReservations: () => {
      const b = M.Auth.currentBuilding();
      return b ? M.S.reservations(b.id).filter((r) => r.status === 'pending').length : 0;
    },
  };

  function navFor(role) {
    return NAV[role] || NAV.manager;
  }

  function homeRoute() {
    const user = M.Auth.currentUser();
    if (!user) return '';
    if (user.role === 'owner') return 'admin/overview';
    if (user.role === 'resident') return 'me/home';
    return 'app/dashboard';
  }

  function currentKey() {
    const path = M.Router.current.matchedPath || '';
    return path.split('/').pop() || '';
  }

  function sidebarHtml() {
    const user = M.Auth.currentUser();
    const role = user ? user.role : 'manager';
    const building = M.Auth.currentBuilding();
    const groups = navFor(role);
    const active = currentKey();
    const planLabel = M.Perm.planLabel(building);
    const isPremium = planLabel === 'برتر';

    const groupsHtml = groups
      .map((g) => {
        const items = g.items
          .filter((item) => !item.perm || M.Perm.can(item.perm))
          .map((item) => {
            const locked = item.plan && !M.Perm.feature(item.plan).allowed;
            let badge = '';
            if (item.badge && BADGES[item.badge]) {
              const n = BADGES[item.badge]();
              if (n > 0) badge = `<span class="sb-count">${M.fmtNum(n)}</span>`;
            }
            return `<button class="sb-item ${item.key === active ? 'active' : ''}" data-nav="${M.attr(item.route)}">
              ${M.icon(item.icon, 17).__raw}<span class="grow">${M.esc(item.label)}</span>
              ${badge}${locked ? `<span class="lock" title="ویژه پلن برتر">${M.icon('lock', 14).__raw}</span>` : ''}
            </button>`;
          })
          .join('');
        return items ? `<div class="sb-group-label">${M.esc(g.group)}</div>${items}` : '';
      })
      .join('');

    const buildingSwitcher =
      role === 'owner' || role === 'resident' || !building
        ? ''
        : `<div class="bld-switch">
            <button data-action="switch-building-menu">
              <span class="bs-ico">${M.icon('building', 15).__raw}</span>
              <span class="grow" style="text-align:right">
                <span class="bs-name">${M.esc(building.name)}</span>
                <span class="bs-code">کد ساختمان: ${M.toFa(building.code)}</span>
              </span>
              ${M.icon('chevronsUpDown', 14).__raw}
            </button>
            <div class="bld-menu" id="bldMenu" hidden></div>
          </div>`;

    return `<div class="sb-head">
        <button class="sb-logo" data-nav="${M.esc(homeRoute())}">
          <span class="mark">${M.icon('layers', 16).__raw}</span> مهسا
        </button>
        <button class="icon-btn tb-burger" data-action="close-sidebar" style="margin-inline-start:auto">${M.icon('x', 17).__raw}</button>
      </div>
      ${buildingSwitcher}
      ${building && role !== 'owner' ? `<div class="sb-plan ${isPremium ? 'gold' : ''}" data-action="plan-info">
          ${M.icon(isPremium ? 'crown' : 'sparkles', 14).__raw}
          <span class="grow">پلن ${planLabel}<small>${isPremium ? `تا ${M.jDate(building.planExpiresAt)}` : `تا ${M.fmtNum(M.C.PLANS.free.unitLimit)} واحد`}</small></span>
        </div>` : ''}
      <nav class="sb-nav">${groupsHtml}</nav>
      <div class="sb-foot">
        <button class="sb-user" data-action="user-menu">
          ${M.UI.avatar(user ? user.name : '؟', { color: user ? user.avatarColor : null })}
          <span class="grow" style="text-align:right">
            <span class="u-name">${M.esc(user ? user.name : '')}</span>
            <span class="u-role">${M.esc(M.label('ROLES', role))}</span>
          </span>
          ${M.icon('more', 16).__raw}
        </button>
      </div>`;
  }

  function topbarHtml() {
    const user = M.Auth.currentUser();
    const unread = user ? M.S.unreadCount(user.id) : 0;
    const active = currentKey();
    let title = '';
    navFor(user ? user.role : 'manager').forEach((g) =>
      g.items.forEach((i) => { if (i.key === active) title = i.label; })
    );
    const theme = M.Store.state.settings.theme;
    return `<button class="icon-btn tb-burger" data-action="open-sidebar" aria-label="منو">${M.icon('menu', 18).__raw}</button>
      <div class="grow" style="min-width:0">
        <div class="tb-title truncate">${M.esc(title || 'مهسا')}</div>
        <div class="tb-sub truncate" id="tbSub">${M.esc(new Date().toLocaleDateString('fa-IR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</div>
      </div>
      <div class="tb-left">
        <button class="search-trigger" data-action="command">
          ${M.icon('search', 15).__raw}<span>جستجو یا فرمان…</span><span class="kbd">⌘K</span>
        </button>
        <button class="icon-btn" data-action="toggle-theme" title="تغییر تم">${M.icon(theme === 'dark' ? 'sun' : 'moon', 18).__raw}</button>
        <button class="icon-btn" data-action="notifications" title="اعلان‌ها">
          ${M.icon('bell', 18).__raw}${unread ? `<span class="dot-badge">${M.fmtNum(unread)}</span>` : ''}
        </button>
        <button class="icon-btn" data-action="help" title="راهنما">${M.icon('help', 18).__raw}</button>
      </div>`;
  }

  let mountedRole = null;
  function mount({ force = false } = {}) {
    const root = document.getElementById('appRoot');
    if (!root) return;
    const role = (M.Auth.currentUser() || {}).role || null;
    if (mounted && !force && role === mountedRole) return;
    if (mounted && role !== mountedRole) force = true;
    mountedRole = role;
    const landing = document.getElementById('landingRoot');
    if (landing) landing.hidden = true;
    root.hidden = false;
    root.classList.remove('auth-mode');
    root.innerHTML = `<aside class="sidebar" id="sidebar">${sidebarHtml()}</aside>
      <div class="main">
        <header class="topbar" id="topbar">${topbarHtml()}</header>
        <main class="content" id="main"><div class="content-inner" id="pageMount"></div></main>
      </div>`;
    M.Router.setMount(document.getElementById('pageMount'));
    bindShellEvents();
    mounted = true;
    M.Chart.attach(root);
  }

  function unmount() {
    const root = document.getElementById('appRoot');
    if (root) { root.hidden = true; root.innerHTML = ''; }
    mounted = false;
  }

  function syncActive() {
    if (!mounted) return;
    const active = currentKey();
    M.$$('.sb-item', document).forEach((b) => {
      const route = b.dataset.nav || '';
      b.classList.toggle('active', route.split('/').pop() === active);
    });
    const top = document.getElementById('topbar');
    if (top) top.innerHTML = topbarHtml();
  }

  function refreshSidebar() {
    const sb = document.getElementById('sidebar');
    if (sb) { sb.innerHTML = sidebarHtml(); bindBuildingMenu(); }
    syncActive();
  }

  function bindShellEvents() {
    const root = document.getElementById('appRoot');
    M.delegate(root, 'click', '[data-nav]', (ev, btn) => {
      M.Router.go(btn.dataset.nav);
      document.getElementById('sidebar').classList.remove('open');
    });
    M.delegate(root, 'click', '[data-action]', (ev, btn) => {
      const action = btn.dataset.action;
      if (action === 'user-menu') userMenu();
      else if (action === 'notifications') notificationCenter();
      else if (action === 'command') CommandPalette.open();
      else if (action === 'toggle-theme') M.Theme.toggle();
      else if (action === 'help') helpCenter();
      else if (action === 'switch-building-menu') toggleBuildingMenu();
      else if (action === 'open-sidebar') document.getElementById('sidebar').classList.add('open');
      else if (action === 'close-sidebar') document.getElementById('sidebar').classList.remove('open');
      else if (action === 'plan-info') planInfo();
      else if (action === 'upgrade') upgradeFlow();
    });
    bindBuildingMenu();
  }

  function bindBuildingMenu() {
    const menu = document.getElementById('bldMenu');
    if (!menu) return;
    const buildings = M.S.buildingsOf((M.Auth.currentUser() || {}).id);
    const currentB = M.Auth.currentBuilding();
    menu.innerHTML =
      buildings
        .map(
          (b) =>
            `<button data-bld="${b.id}" class="${currentB && b.id === currentB.id ? 'on' : ''}">
              ${M.icon('building', 14).__raw}<span class="grow truncate">${M.esc(b.name)}</span>
              <span class="tiny muted">${M.fmtNum(M.S.units(b.id).length)} واحد</span>
            </button>`
        )
        .join('') +
      `<button class="bm-add" data-action="new-building">${M.icon('plus', 14).__raw} افزودن ساختمان</button>`;
    M.$$('[data-bld]', menu).forEach((btn) => {
      btn.onclick = () => {
        M.Auth.switchBuilding(btn.dataset.bld);
        menu.hidden = true;
        mounted = false;
        mount({ force: true });
        M.Router.render();
        M.toast('ساختمان فعال تغییر کرد.', 'success', 2000);
      };
    });
    const addBtn = menu.querySelector('[data-action="new-building"]');
    if (addBtn) addBtn.onclick = () => { menu.hidden = true; newBuildingFlow(); };
  }

  function toggleBuildingMenu() {
    const menu = document.getElementById('bldMenu');
    if (menu) menu.hidden = !menu.hidden;
  }

  /* ---------------- user menu ---------------- */
  function userMenu() {
    const user = M.Auth.currentUser();
    if (!user) return;
    const building = M.Auth.currentBuilding();
    M.UI.modal({
      title: 'حساب کاربری',
      size: 'slim',
      body: `<div class="row g12 mb16">
          ${M.UI.avatar(user.name, { size: 'avatar-lg', color: user.avatarColor })}
          <div class="grow">
            <div style="font-weight:800">${M.esc(user.name)}</div>
            <div class="small muted">${M.esc(M.label('ROLES', user.role))} · ${M.toFa(user.mobile)}</div>
          </div>
        </div>
        <div class="panel-soft mb12" style="font-size:12px">
          <div class="row-b"><span class="muted">ساختمان فعال</span><b>${M.esc(building ? building.name : '—')}</b></div>
          <div class="row-b mt4"><span class="muted">پلن</span><b>${M.esc(M.Perm.planLabel(building))}</b></div>
        </div>
        <div class="col g6">
          <button class="btn btn-outline btn-block" data-m="profile">${M.icon('user', 15).__raw} پروفایل و رمز عبور</button>
          <button class="btn btn-outline btn-block" data-m="theme">${M.icon('moon', 15).__raw} ظاهر ${M.Store.state.settings.theme === 'dark' ? 'روشن' : 'تاریک'}</button>
          <button class="btn btn-outline btn-block" data-m="backup">${M.icon('database', 15).__raw} پشتیبان‌گیری از داده‌ها</button>
          <button class="btn btn-danger btn-block" data-m="logout">${M.icon('logout', 15).__raw} خروج از حساب</button>
        </div>`,
      onMount(el, api) {
        el.querySelector('[data-m="profile"]').onclick = () => { api.close(); M.Router.go(user.role === 'resident' ? 'me/profile' : 'app/settings'); };
        el.querySelector('[data-m="theme"]').onclick = () => { M.Theme.toggle(); api.close(); };
        el.querySelector('[data-m="backup"]').onclick = () => { api.close(); M.Export.backup(); };
        el.querySelector('[data-m="logout"]').onclick = async () => {
          const ok = await M.UI.confirm({ title: 'خروج از حساب', message: 'از حساب کاربری خارج می‌شوید؟', confirmText: 'خروج', danger: true });
          if (!ok) return;
          M.Auth.logout();
          api.close();
          M.Shell.unmount();
          M.Landing.show();
          M.Router.go('');
          M.toast('از حساب خارج شدید.', 'info');
        };
      },
    });
  }

  /* ---------------- notifications ---------------- */
  function notificationCenter() {
    const user = M.Auth.currentUser();
    if (!user) return;
    const list = M.S.notifications(user.id).slice(0, 60);
    const body = list.length
      ? `<div class="list" id="notifList">${list
          .map(
            (n) => `<div class="list-row clickable ${n.read ? '' : 'unread'}" data-notif="${n.id}" data-link="${M.attr(n.link || '')}">
              <span class="avatar avatar-sm" style="background:var(--${(M.C.NOTIF_TYPES[n.type] || {}).color || 'blue'}-soft);color:var(--${
              (M.C.NOTIF_TYPES[n.type] || {}).color || 'blue'
            })">${
              M.icon((M.C.NOTIF_TYPES[n.type] || {}).icon || 'info', 14)
                .__raw
            }</span>
              <div class="lr-main"><div class="lr-title">${M.esc(n.title)}</div><div class="lr-sub">${M.esc(n.body)}</div></div>
              <div class="lr-side tiny muted nowrap">${M.relTime(n.at)}</div>
            </div>`
          )
          .join('')}</div>`
      : M.UI.empty({ icon: 'bell', title: 'اعلانی ندارید', desc: 'هر اتفاق مهمی مثل شارژ جدید یا پیام ساکن، اینجا نمایش داده می‌شود.' });
    M.UI.drawer({
      title: 'اعلان‌ها',
      subtitle: `${M.fmtNum(list.filter((n) => !n.read).length)} اعلان خوانده‌نشده`,
      wide: true,
      body,
      footer: list.length
        ? `<button class="btn btn-outline btn-sm" data-n="all">علامت‌گذاری همه به‌عنوان خوانده‌شده</button>
           <button class="btn btn-ghost btn-sm" data-n="clear">پاک‌سازی همه</button>`
        : '',
      onMount(el, drawer) {
        M.$$('[data-notif]', el).forEach((row) => {
          row.onclick = () => {
            M.Notify.markRead(row.dataset.notif);
            const link = row.dataset.link;
            drawer.close();
            if (link) goToFeatureLink(link);
            else M.Router.render();
          };
        });
        const all = el.querySelector('[data-n="all"]');
        if (all) all.onclick = () => { M.Notify.markAllRead(user.id); drawer.close(); M.toast('همه اعلان‌ها خوانده شد.', 'success'); };
        const clear = el.querySelector('[data-n="clear"]');
        if (clear)
          clear.onclick = async () => {
            if (await M.UI.confirm({ message: 'همه اعلان‌ها پاک شوند؟', danger: true })) {
              M.Notify.clear(user.id);
              drawer.close();
            }
          };
      },
    });
  }

  function goToFeatureLink(link) {
    const user = M.Auth.currentUser();
    const prefix = user.role === 'owner' ? 'admin' : user.role === 'resident' ? 'me' : 'app';
    const table = {
      invoices: user.role === 'resident' ? 'me/invoices' : 'app/billing',
      payments: 'app/payments',
      tickets: user.role === 'resident' ? 'me/tickets' : 'app/tickets',
      announcements: user.role === 'resident' ? 'me/announcements' : 'app/announcements',
      reservations: user.role === 'resident' ? 'me/reservations' : 'app/reservations',
      polls: user.role === 'resident' ? 'me/polls' : 'app/polls',
      units: 'app/units',
      settings: 'app/settings',
    };
    M.Router.go(table[link] || `${prefix}/${link}`);
  }

  /* ---------------- help ---------------- */
  function helpCenter() {
    const faqs = [
      ['چطور برای واحدها شارژ صادر کنم؟', 'از منوی «صدور شارژ» دوره را انتخاب کنید، اقلام و مبلغ کل هر قلم را وارد کنید و «صدور فاکتور» را بزنید. سیستم مبلغ را بر اساس روش تقسیم (مساوی، متراژ یا ضریب شارژ) بین واحدها توزیع می‌کند.'],
      ['ساکنین چطور وارد می‌شوند؟', 'کد ساختمان را به ساکنین بدهید؛ آن‌ها با کد ساختمان + شماره واحد + شماره موبایل ثبت‌شده وارد می‌شوند و کد یک‌بارمصرف دریافت می‌کنند.'],
      ['داده‌ها کجا ذخیره می‌شوند؟', 'این نسخه داده‌ها را به‌صورت محلی و رمزنگاری‌شده در مرورگر شما نگه می‌دارد. از تنظیمات می‌توانید هر لحظه فایل پشتیبان JSON بگیرید یا آن را بازیابی کنید.'],
      ['پرداخت آنلاین واقعی است؟', 'درگاه پرداخت در حالت سندباکس اجرا می‌شود تا بدون مرچنت‌آیدی واقعی هم بتوانید کل چرخه پرداخت را تست کنید. برای اتصال واقعی، کلید زرین‌پال را در تنظیمات وارد کنید.'],
      ['چطور به پلن برتر ارتقا بدهم؟', 'روی نشان پلن در نوار کناری بزنید و «ارتقا» را انتخاب کنید. پرداخت در حالت سندباکس انجام می‌شود و پلن بلافاصله فعال می‌گردد.'],
      ['پیامک واقعاً ارسال می‌شود؟', 'ارسال پیامک از طریق سرویس کاوه‌نگار قابل اتصال است. در حالت سندباکس، پیام‌ها فقط در تاریخچه ثبت می‌شوند و اعتبار مصرف می‌شود.'],
    ];
    M.UI.modal({
      title: 'راهنمای مهسا',
      subtitle: 'پاسخ پرتکرارترین سؤال‌ها',
      size: 'wide',
      body: `<div class="faq-list" style="margin:0">
        ${faqs
          .map(
            ([q, a]) => `<div class="faq-item"><button class="faq-q">${M.esc(q)}<span class="chev">${M.icon('chevronDown', 16).__raw}</span></button>
              <div class="faq-a"><p style="padding:0 18px 17px;font-size:13px;color:var(--muted);line-height:1.95">${M.esc(a)}</p></div></div>`
          )
          .join('')}
      </div>
      <div class="panel-soft mt16" style="font-size:12px">
        <b>میان‌بُرهای کیبورد:</b> <span class="kbd">⌘K</span> جستجوی سریع،
        <span class="kbd">Esc</span> بستن پنجره،
        <span class="kbd">Alt+1..9</span> پرش بین بخش‌ها
      </div>`,
      onMount(el) {
        M.$$('.faq-q', el).forEach((q) => {
          q.onclick = () => q.parentElement.classList.toggle('open');
        });
      },
    });
  }

  /* ---------------- plan info / upgrade ---------------- */
  function planInfo() {
    const b = M.Auth.currentBuilding();
    if (!b) return;
    const premium = M.Perm.planLabel(b) === 'برتر';
    const features = Object.entries(M.C.FEATURES).map(
      ([k, f]) => `<div>${M.icon(premium || f.minPlan === 'free' ? 'checkCircle' : 'lock', 14).__raw}
        <span>${M.esc(f.label)}</span></div>`
    );
    M.UI.modal({
      title: 'پلن ساختمان',
      subtitle: b.name,
      body: `<div class="plan-card">
          <div class="row-b">
            <div>
              <div class="price-tag">${premium ? 'پلن برتر' : 'پلن رایگان'}</div>
              <div class="price-amount" style="font-size:26px">${premium ? `تا ${M.jDate(b.planExpiresAt)}` : '۰ تومان'}</div>
            </div>
            ${premium ? M.UI.badge('فعال', 'green', { dot: true }) : `<button class="btn btn-gold" data-p="up">${M.icon('crown', 15).__raw} ارتقا به برتر</button>`}
          </div>
          <div class="plan-features">${features.join('')}</div>
        </div>
        <div class="panel-soft mt16 small muted" style="line-height:1.9">
          پرداخت در حالت سندباکس انجام می‌شود؛ برای اتصال درگاه واقعی، مرچنت‌آیدی زرین‌پال را در
          <b>تنظیمات → یکپارچه‌سازی</b> وارد کنید.
        </div>`,
      onMount(el, api) {
        const up = el.querySelector('[data-p="up"]');
        if (up) up.onclick = () => { api.close(); upgradeFlow(); };
      },
    });
  }

  function upgradeFlow() {
    const b = M.Auth.currentBuilding();
    if (!b) return;
    const monthsOptions = [1, 3, 6, 12].map((m) => ({ value: m, label: `${M.fmtNum(m)} ماه — ${M.fmtToman(M.Plan.price(m))}` }));
    M.UI.modal({
      title: 'ارتقا به پلن برتر',
      subtitle: 'پرداخت امن درگاه (حالت سندباکس)',
      body: `<div class="panel-soft mb16">
          <div class="row-b"><span class="muted small">ساختمان</span><b>${M.esc(b.name)}</b></div>
          <div class="row-b mt4"><span class="muted small">پلن فعلی</span><b>${M.esc(M.Perm.planLabel(b))}</b></div>
        </div>
        ${M.UI.field({ label: 'مدت اشتراک', name: 'months', type: 'select', value: 12, options: monthsOf(monthsOptions) })}
        <div class="plan-features">${Object.values(M.C.FEATURES)
          .map((f) => `<div>${M.icon('checkCircle', 14).__raw}<span>${M.esc(f.label)}</span></div>`)
          .join('')}</div>`,
      footer: `<button class="btn btn-gold grow" data-pay>${M.icon('card', 15).__raw} پرداخت و فعال‌سازی</button>
        <button class="btn btn-ghost" data-cancel>بعداً</button>`,
      onMount(el, api) {
        el.querySelector('[data-cancel]').onclick = () => api.close();
        el.querySelector('[data-pay]').onclick = async () => {
          const months = Number(el.querySelector('[name="months"]').value);
          api.close();
          const ok = await M.Gateway.open({ amount: M.Plan.price(months), title: 'ارتقا به پلن برتر', subtitle: `${M.fmtNum(months)} ماه اشتراک ${b.name}` });
          if (ok) {
            M.Plan.upgrade(b.id, months);
            M.toast('پلن برتر فعال شد 🎉', 'success', 4000);
            refreshSidebar();
            M.Router.render();
          } else M.toast('پرداخت لغو شد.', 'warn');
        };
      },
    });
  }

  function monthsOf(opts) {
    return opts;
  }

  function newBuildingFlow() {
    M.UI.modal({
      title: 'افزودن ساختمان جدید',
      subtitle: 'برای شرکت‌های مدیریت ساختمان',
      body: M.UI.field({ label: 'نام ساختمان', name: 'name', placeholder: 'مثلاً برج نگین', required: true }) +
        M.UI.field({ label: 'تعداد واحد', name: 'units', type: 'number', value: 8, hint: 'در پلن رایگان حداکثر ۱۰ واحد' }),
      footer: `<button class="btn btn-primary" data-create>ایجاد ساختمان</button><button class="btn btn-ghost" data-cancel>انصراف</button>`,
      onMount(el, api) {
        el.querySelector('[data-cancel]').onclick = () => api.close();
        el.querySelector('[data-create]').onclick = () => {
          const name = el.querySelector('[name="name"]').value.trim();
          const count = Math.max(1, Math.min(100, Number(el.querySelector('[name="units"]').value) || 1));
          if (!name) return M.toast('نام ساختمان را وارد کنید.', 'error');
          const user = M.Auth.currentUser();
          if (M.S.buildingsOf(user.id).length >= 1 && !M.S.buildingsOf(user.id).every((x) => x.plan === 'premium')) {
            const free = M.S.buildingsOf(user.id).filter((x) => x.plan !== 'premium');
            if (free.length >= 1) {
              M.toast('مدیریت چند ساختمان هم‌زمان ویژه پلن برتر است.', 'warn', 4000);
            }
          }
          const id = M.uid('bld');
          M.Store.commit((s) => {
            s.buildings.push({
              id, code: M.numericCode(5), goldCode: M.numericCode(6), managerId: user.id, name,
              address: '', city: '', province: '', district: '', postalCode: '',
              floors: Math.ceil(count / 2), unitCount: count, totalArea: count * 110, builtYear: M.toJalali().jy,
              plan: 'free', planStartedAt: null, planExpiresAt: null, createdAt: Date.now(),
              billingConfig: { method: 'equal', dueDay: 10, penaltyRate: 0, graceDays: 5, autoInvoice: false, baseCharge: 700000, currency: 'تومان' },
              settings: { maskPhones: false, allowResidentChat: true, allowResidentTickets: true, allowResidentReservations: true, allowResidentDocs: true, lateFee: false },
              staffIds: [],
            });
            for (let i = 1; i <= count; i++) {
              s.units.push({
                id: M.uid('unt'), buildingId: id, number: String(i), floor: Math.ceil(i / 2), area: 110,
                coefficient: Math.round((1 / count) * 10000) / 100, rooms: 2, parking: 0, storage: 0,
                occupancy: 'empty', residentsCount: 0, ownerName: '', ownerPhone: '', tenantName: '',
                tenantPhone: '', accessCode: M.numericCode(6), intercom: String(100 + i), moveInDate: Date.now(), note: '', userId: null,
              });
            }
            const u = s.users.find((x) => x.id === user.id);
            if (u) u.buildingIds.push(id);
          });
          M.Auth.switchBuilding(id);
          api.close();
          mount({ force: true });
          M.Router.go('app/dashboard');
          M.toast('ساختمان جدید ایجاد شد.', 'success');
        };
      },
    });
  }

  return { mount, unmount, syncActive, refreshSidebar, homeRoute, navFor, NAV, currentKey, userMenu, notificationCenter, helpCenter, upgradeFlow, planInfo, newBuildingFlow };
})();

/* ------------------------------------------------------------------
   3. theme
   ------------------------------------------------------------------ */
M.Theme = {
  apply(theme = null) {
    const t = theme || M.Store.state.settings.theme || 'light';
    const resolved = t === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
    document.documentElement.dataset.theme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0c1424' : '#1D4ED8');
  },
  set(theme) {
    M.Store.commit((s) => (s.settings.theme = theme), { silent: true });
    this.apply(theme);
  },
  toggle() {
    const current = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    this.set(current);
    M.toast(current === 'dark' ? 'حالت تاریک فعال شد.' : 'حالت روشن فعال شد.', 'info', 1600);
    const top = document.getElementById('topbar');
    if (top && M.Shell) M.Shell.syncActive();
    M.Router.render();
  },
};

/* ------------------------------------------------------------------
   4. command palette
   ------------------------------------------------------------------ */
M.CommandPalette = (function () {
  let open = false;

  function commands() {
    const user = M.Auth.currentUser();
    if (!user) return [];
    const building = M.Auth.currentBuilding();
    const list = [];
    const role = user.role;

    // navigation
    M.Shell.navFor(role).forEach((g) =>
      g.items.forEach((i) =>
        list.push({
          group: 'رفتن به', label: i.label, icon: i.icon, sub: g.group, run: () => M.Router.go(i.route),
        })
      )
    );

    // actions
    const actions = [];
    if (role !== 'resident' && M.Perm.can('billing:manage'))
      actions.push({ label: 'صدور شارژ دوره جدید', icon: 'receipt', run: () => M.Router.go('app/billing') });
    if (role !== 'resident' && M.Perm.can('announcements:manage'))
      actions.push({ label: 'ثبت اطلاعیه', icon: 'megaphone', run: () => M.Router.go('app/announcements') });
    if (role !== 'resident') actions.push({ label: 'افزودن هزینه', icon: 'wallet', run: () => M.Router.go('app/expenses') });
    if (role === 'resident') actions.push({ label: 'پرداخت شارژ', icon: 'card', run: () => M.Router.go('me/invoices') });
    actions.push({ label: 'تغییر تم روشن / تاریک', icon: 'moon', run: () => M.Theme.toggle() });
    actions.push({ label: 'پشتیبان‌گیری (JSON)', icon: 'download', run: () => M.Export.backup() });
    actions.push({ label: 'راهنما و سوالات متداول', icon: 'help', run: () => M.Shell.helpCenter() });
    if (role !== 'resident') actions.push({ label: 'ارتقا به پلن برتر', icon: 'crown', run: () => M.Shell.upgradeFlow() });
    actions.push({ label: 'خروج از حساب', icon: 'logout', run: () => M.Shell.userMenu() });
    actions.forEach((a) => list.push({ group: 'فرمان‌ها', ...a }));

    // records
    if (building && role !== 'owner') {
      M.S.units(building.id).forEach((u) =>
        list.push({
          group: 'واحدها', label: `واحد ${u.number} — ${u.ownerName || (u.occupancy === 'empty' ? 'خالی' : 'بدون نام')}`,
          icon: 'door', sub: `طبقه ${M.fmtNum(u.floor)}`, run: () => M.Router.go('app/units?unit=' + u.id),
        })
      );
    }
    return list;
  }

  function openPalette() {
    if (open) return;
    open = true;
    const root = document.getElementById('commandRoot');
    const items = commands();
    let selected = 0;
    let filtered = items;

    const wrap = M.el('div', { class: 'cmd-backdrop' });
    wrap.innerHTML = `<div class="cmd">
      <div class="cmd-input-wrap">${M.icon('search', 18).__raw}
        <input class="cmd-input" placeholder="جستجوی صفحه، واحد، ساکن یا فرمان…" autocomplete="off"/>
        <span class="kbd">Esc</span>
      </div>
      <div class="cmd-list"></div>
      <div class="cmd-foot"><span>${M.icon('arrowUpRight', 12).__raw} Enter اجرا</span><span>↑↓ حرکت</span><span>⌘K بستن</span></div>
    </div>`;
    root.appendChild(wrap);
    const input = wrap.querySelector('.cmd-input');
    const listEl = wrap.querySelector('.cmd-list');

    function renderList() {
      if (!filtered.length) {
        listEl.innerHTML = `<div class="cmd-empty">چیزی پیدا نشد.</div>`;
        return;
      }
      selected = Math.min(selected, filtered.length - 1);
      let html = '';
      let lastGroup = '';
      filtered.forEach((item, i) => {
        if (item.group !== lastGroup) {
          html += `<div class="cmd-group">${M.esc(item.group)}</div>`;
          lastGroup = item.group;
        }
        html += `<div class="cmd-item ${i === selected ? 'sel' : ''}" data-i="${i}">
          ${M.icon(item.icon || 'chevronLeft', 16).__raw}
          <span class="grow">${M.esc(item.label)}</span>
          ${item.sub ? `<span class="ci-sub">${M.esc(item.sub)}</span>` : ''}
        </div>`;
      });
      listEl.innerHTML = html;
      const selEl = listEl.querySelector('.cmd-item.sel');
      if (selEl) selEl.scrollIntoView({ block: 'nearest' });
    }

    function close() {
      open = false;
      wrap.remove();
      document.removeEventListener('keydown', onKey, true);
    }

    function runSelected() {
      const item = filtered[selected];
      if (!item) return;
      close();
      setTimeout(() => item.run(), 10);
    }

    function onKey(ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); close(); }
      else if (ev.key === 'ArrowDown') { ev.preventDefault(); selected = Math.min(filtered.length - 1, selected + 1); renderList(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); selected = Math.max(0, selected - 1); renderList(); }
      else if (ev.key === 'Enter') { ev.preventDefault(); runSelected(); }
    }

    input.addEventListener('input', () => {
      const q = input.value.trim();
      filtered = !q
        ? items
        : items.filter((i) => M.search(i.label, q) || M.search(i.group, q) || M.search(i.sub || '', q));
      selected = 0;
      renderList();
    });
    document.addEventListener('keydown', onKey, true);
    wrap.addEventListener('mousedown', (ev) => { if (ev.target === wrap) close(); });
    listEl.addEventListener('click', (ev) => {
      const item = ev.target.closest('.cmd-item');
      if (!item) return;
      selected = Number(item.dataset.i);
      runSelected();
    });
    renderList();
    input.focus();
  }

  return { open: openPalette, close: () => {} };
})();

/* ------------------------------------------------------------------
   5. sandbox payment gateway (shared UI)
   ------------------------------------------------------------------ */
M.Gateway = {
  open({ amount = 0, title = 'پرداخت', subtitle = '', merchant = null }) {
    return new Promise((resolve) => {
      const merchantId = merchant || M.Store.state.settings.zarinpalMerchant || 'sandbox-merchant';
      const orderId = 'MAHSA-' + M.numericCode(8);
      const m = M.UI.modal({
        title: '',
        size: 'slim',
        closable: true,
        body: `<div style="text-align:center;padding:6px 0 4px">
            <div class="row g8" style="justify-content:center;margin-bottom:14px">
              <span style="width:34px;height:34px;border-radius:10px;background:var(--gold-soft);color:var(--gold);display:grid;place-items:center">${M.icon('shieldCheck', 18).__raw}</span>
              <b style="font-size:15px">درگاه پرداخت زرین‌پال</b>
              <span class="badge badge-amber" style="font-size:10px">سندباکس</span>
            </div>
            <div class="panel-soft mb12">
              <div class="small muted">${M.esc(title)}</div>
              <div style="font-size:26px;font-weight:900;letter-spacing:-1px;margin:6px 0">${M.fmtToman(amount)}</div>
              ${subtitle ? `<div class="tiny muted">${M.esc(subtitle)}</div>` : ''}
            </div>
            <div class="row-b tiny muted" style="border-bottom:1px dashed var(--line);padding-bottom:8px;margin-bottom:8px">
              <span>پذیرنده</span><span class="ltr">${M.esc(merchantId)}</span>
            </div>
            <div class="row-b tiny muted" style="margin-bottom:14px">
              <span>شناسه سفارش</span><span class="ltr">${orderId}</span>
            </div>
            <div class="grid grid-2" style="gap:8px">
              <button class="btn btn-green" data-gw="ok">${M.icon('check', 16).__raw} پرداخت موفق</button>
              <button class="btn btn-outline" data-gw="cancel">لغو پرداخت</button>
            </div>
            <div class="tiny muted mt12" style="line-height:1.8">
              این یک درگاه شبیه‌سازی‌شده است. برای اتصال واقعی، کلید پذیرنده را در تنظیمات وارد کنید.
            </div>
          </div>`,
        onMount(el, api) {
          el.querySelector('[data-gw="ok"]').onclick = () => { api.close(); resolve(true); };
          el.querySelector('[data-gw="cancel"]').onclick = () => { api.close(); resolve(false); };
        },
      });
    });
  },
};
