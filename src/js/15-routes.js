/* ============================================================
   مهسا · Routes: landing, auth, manager/staff, resident, owner
   ============================================================ */

(function routes() {
  const STAFF = ['manager', 'accountant', 'staff'];
  const ME = ['resident'];
  const OWNER = ['owner'];

  const NAV_TITLES = {
    dashboard: 'داشبورد', units: 'واحدها و ساکنین', billing: 'صدور شارژ', payments: 'پرداخت‌ها',
    expenses: 'هزینه‌ها', accounting: 'حسابداری و صندوق', reports: 'گزارش‌ها', announcements: 'اطلاعیه‌ها',
    tickets: 'خرابی و درخواست', chat: 'گفتگو', meters: 'کنتورها', reservations: 'رزرو امکانات',
    polls: 'مجمع و رأی‌گیری', documents: 'اسناد و مدارک', assets: 'تجهیزات و سرویس',
    staff: 'کارکنان و پیمانکاران', settings: 'تنظیمات', audit: 'گزارش فعالیت', sms: 'پیامک',
  };

  /* pages that live inside the authenticated shell */
  function shellRoute(path, pageName, roles, extra = {}) {
    M.Router.define(
      path,
      (params, ctx) => {
        if (!M.Auth.session()) return '';
        M.Shell.mount();
        const fn = M.Pages[pageName];
        if (!fn) {
          return `<div class="card card-pad">${M.UI.empty({
            icon: 'alert', title: 'این صفحه در دست ساخت است',
            desc: `صفحه «${M.toFa(pageName)}» هنوز پیاده‌سازی نشده.`,
          })}</div>`;
        }
        try {
          return fn(params, ctx);
        } catch (err) {
          console.error('[page]', pageName, err);
          return `<div class="card card-pad" style="border-color:var(--danger)">
            <h3 style="color:var(--danger);font-size:15px">خطا در نمایش صفحه</h3>
            <p class="small muted mt8">${M.esc(err.message)}</p>
            <button class="btn btn-sm btn-outline mt16" data-act="nav.go" data-route="${M.esc(M.Shell.homeRoute())}">بازگشت به خانه</button>
          </div>`;
        }
      },
      { requiresAuth: true, role: roles, title: extra.title || NAV_TITLES[pageName] || '', ...extra }
    );
  }

  /* ---------------- public ---------------- */
  M.Router.define(
    '',
    () => {
      M.Shell.unmount();
      M.Router.setMount(null);
      M.Landing.show();
      return {};
    },
    { title: 'مدیریت هوشمند ساختمان' }
  );

  M.Router.define('login', () => { M.Router.setMount(null); M.AuthPages.login(); return {}; }, { title: 'ورود' });
  M.Router.define('resident-login', () => { M.Router.setMount(null); M.AuthPages.resident(); return {}; }, { title: 'ورود ساکنین' });
  M.Router.define('register', () => { M.Router.setMount(null); M.AuthPages.register(); return {}; }, { title: 'ثبت‌نام' });
  M.Router.define('forgot', () => { M.Router.setMount(null); M.AuthPages.forgotFlow(); return {}; }, { title: 'بازیابی رمز' });

  /* ---------------- manager / accountant / staff ---------------- */
  shellRoute('app/dashboard', 'dashboard', STAFF);
  shellRoute('app/units', 'units', STAFF);
  shellRoute('app/billing', 'billing', STAFF);
  shellRoute('app/payments', 'payments', STAFF);
  shellRoute('app/expenses', 'expenses', ['manager', 'accountant']);
  shellRoute('app/accounting', 'accounting', ['manager', 'accountant']);
  shellRoute('app/reports', 'reports', ['manager', 'accountant']);
  shellRoute('app/announcements', 'announcements', ['manager']);
  shellRoute('app/tickets', 'tickets', STAFF);
  shellRoute('app/chat', 'chat', STAFF);
  shellRoute('app/meters', 'meters', ['manager', 'staff']);
  shellRoute('app/reservations', 'reservations', ['manager', 'staff']);
  shellRoute('app/polls', 'polls', ['manager']);
  shellRoute('app/documents', 'documents', STAFF);
  shellRoute('app/assets', 'assets', ['manager', 'staff']);
  shellRoute('app/staff', 'staff', ['manager']);
  shellRoute('app/sms', 'sms', ['manager']);
  shellRoute('app/audit', 'audit', ['manager', 'accountant']);
  shellRoute('app/settings', 'settings', ['manager']);

  /* ---------------- resident portal ---------------- */
  shellRoute('me/home', 'resHome', ME, { title: 'خانه' });
  shellRoute('me/invoices', 'resInvoices', ME, { title: 'شارژ و پرداخت' });
  shellRoute('me/tickets', 'resTickets', ME, { title: 'درخواست و خرابی' });
  shellRoute('me/chat', 'resChat', ME, { title: 'گفتگوی ساختمان' });
  shellRoute('me/announcements', 'resAnnouncements', ME, { title: 'اطلاعیه‌ها' });
  shellRoute('me/reservations', 'resReservations', ME, { title: 'رزرو امکانات' });
  shellRoute('me/polls', 'resPolls', ME, { title: 'مجمع و رأی‌گیری' });
  shellRoute('me/documents', 'resDocuments', ME, { title: 'اسناد ساختمان' });
  shellRoute('me/profile', 'resProfile', ME, { title: 'پروفایل' });

  /* ---------------- platform owner ---------------- */
  shellRoute('admin/overview', 'adminOverview', OWNER, { title: 'نمای کلی' });
  shellRoute('admin/buildings', 'adminBuildings', OWNER, { title: 'ساختمان‌ها' });
  shellRoute('admin/users', 'adminUsers', OWNER, { title: 'کاربران' });
  shellRoute('admin/revenue', 'adminRevenue', OWNER, { title: 'درآمد' });
  shellRoute('admin/feedback', 'adminFeedback', OWNER, { title: 'بازخوردها' });
  shellRoute('admin/settings', 'adminSettings', OWNER, { title: 'تنظیمات سامانه' });

  /* ---------------- 404 ---------------- */
  M.Router.define(
    '404',
    () =>
      `<div class="card card-pad center" style="max-width:480px;margin:60px auto">
        <div style="font-size:44px;font-weight:900;color:var(--blue)">۴۰۴</div>
        <h2 style="font-size:17px;margin:8px 0">صفحه پیدا نشد</h2>
        <p class="small muted">آدرسی که باز کردید وجود ندارد یا جابه‌جا شده است.</p>
        <button class="btn btn-primary mt16" data-act="nav.go" data-route="">بازگشت به خانه</button>
      </div>`,
    { title: 'صفحه پیدا نشد' }
  );
})();

/* ------------------------------------------------------------------
   shared actions used across pages
   ------------------------------------------------------------------ */
M.Actions['nav.go'] = (data) => {
  const route = data.route === undefined ? '' : data.route;
  if (!route) {
    M.Router.go('');
    return;
  }
  M.Router.go(route);
};

M.Actions['common.entityAudit'] = (data) => {
  const list = M.Audit.query({ entityId: data.id, limit: 40 });
  M.UI.drawer({
    title: 'تاریخچه تغییرات',
    subtitle: `${M.fmtNum(list.length)} رویداد`,
    body: list.length
      ? `<div class="timeline">${list.map((a) => `<div class="tl-item">
          <div class="tl-dot" style="background:var(--${M.Audit.color(a.action)})"></div>
          <div class="tl-body"><div class="tl-title">${M.esc(M.Audit.label(a.action))}</div>
          <div class="tl-sub">${M.jDateTime(a.at)} · ${M.esc(a.actorName || '—')}</div></div>
        </div>`).join('')}</div>`
      : M.UI.empty({ icon: 'activity', title: 'رویدادی ثبت نشده' }),
  });
};

/* global period selector: billing + meters share one action */
M.Actions['common.period'] = (data, el) => {
  const value = el.value;
  if (data.target === 'meterPeriod') {
    meterState.period = value;
  } else {
    billingState.period = value;
  }
  M.Router.render();
};
