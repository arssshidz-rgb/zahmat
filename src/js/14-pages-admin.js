/* ============================================================
   مهسا · Pages: platform owner console
   ============================================================ */

const adminState = { q: '', plan: 'all', tab: 'overview' };

function platformStats() {
  const s = M.Store.state;
  const buildings = s.buildings;
  const premium = buildings.filter((b) => b.plan === 'premium' && (!b.planExpiresAt || b.planExpiresAt > Date.now()));
  const units = s.units;
  const users = s.users;
  const mrr = premium.length * (M.C.PLANS.premium.price / 12);
  const arpu = premium.length ? Math.round(M.C.PLANS.premium.price / premium.length) : 0;
  return {
    buildings: buildings.length,
    premium: premium.length,
    free: buildings.length - premium.length,
    units: units.length,
    users: users.length,
    residents: users.filter((u) => u.role === 'resident').length,
    managers: users.filter((u) => u.role === 'manager').length,
    mrr: Math.round(mrr),
    arr: Math.round(mrr * 12),
    arpu,
    conversion: buildings.length ? Math.round((premium.length / buildings.length) * 100) : 0,
    feedbackAvg: s.feedback.length ? Math.round((M.sum(s.feedback, (f) => f.rating) / s.feedback.length) * 10) / 10 : 0,
    invoices: s.invoices.length,
    payments: s.payments.filter((p) => p.status === 'confirmed').length,
    gmv: M.sum(s.payments.filter((p) => p.status === 'confirmed'), (p) => p.amount),
  };
}

M.Pages.adminOverview = function adminOverview() {
  const st = platformStats();
  const s = M.Store.state;
  const recentBuildings = [...s.buildings].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
  const signupSeries = M.recentPeriods(6).map((p) => {
    const list = s.buildings.filter((b) => M.periodOf(b.createdAt) === p);
    return { period: p, count: list.length };
  });
  const feedback = s.feedback.slice(0, 4);

  return (
    M.View.pageHead({
      title: 'کنسول سامانه',
      subtitle: 'نمای کلی پلتفرم مهسا',
      icon: 'server',
      actions: `<button class="btn btn-outline btn-sm" data-act="admin.exportAll">${M.icon('download', 15).__raw} خروجی کل داده</button>`,
    }) +
    `<div class="kpi-grid">
      ${M.UI.kpi({ label: 'ساختمان‌ها', value: M.fmtNum(st.buildings), icon: 'building', sub: `${M.fmtNum(st.premium)} برتر · ${M.fmtNum(st.free)} رایگان` })}
      ${M.UI.kpi({ label: 'واحدهای تحت پوشش', value: M.fmtNum(st.units), icon: 'units', tone: 'teal' })}
      ${M.UI.kpi({ label: 'کاربران', value: M.fmtNum(st.users), icon: 'users', tone: 'violet', sub: `${M.fmtNum(st.residents)} ساکن` })}
      ${M.UI.kpi({ label: 'درآمد ماهانه (MRR)', value: M.fmtMoney(st.mrr), icon: 'trending', tone: 'green', sub: `${M.fmtNum(st.conversion)}٪ تبدیل به برتر` })}
    </div>
    <div class="grid grid-2 mb16">
      <div class="card">
        <div class="card-head"><h3>رشد ساختمان‌های جدید</h3></div>
        <div class="card-body">${M.Chart.bars({
          labels: signupSeries.map((x) => M.periodShort(x.period)),
          series: [{ name: 'ساختمان جدید', values: signupSeries.map((x) => x.count), color: 'var(--blue)' }],
          height: 200,
          format: (v) => M.fmtNum(Math.round(v)),
        })}</div>
      </div>
      <div class="card">
        <div class="card-head"><h3>ترکیب پلن‌ها</h3></div>
        <div class="card-body">
          ${M.Chart.donut({
            size: 150, thickness: 16,
            centerValue: M.fmtNum(st.buildings), centerLabel: 'ساختمان',
            data: [
              { label: 'برتر', value: st.premium, color: 'var(--gold)' },
              { label: 'رایگان', value: st.free, color: 'var(--blue)' },
            ],
          })}
          ${M.Chart.legend([{ label: `برتر (${M.fmtNum(st.premium)})`, color: 'var(--gold)' }, { label: `رایگان (${M.fmtNum(st.free)})`, color: 'var(--blue)' }])}
        </div>
      </div>
    </div>
    <div class="grid grid-2">
      <div class="card">
        <div class="card-head"><h3>آخرین ساختمان‌ها</h3><button class="link-btn" data-act="admin.tab" data-key="buildings">همه</button></div>
        <div class="list">${recentBuildings.map((b) => {
          const manager = M.S.user(b.managerId);
          return `<div class="list-row clickable" data-act="admin.building" data-id="${b.id}">
            <span class="avatar avatar-sm" style="background:var(--blue-soft);color:var(--blue-deep)">${M.icon('building', 13).__raw}</span>
            <div class="lr-main"><div class="lr-title">${M.esc(b.name)}</div>
            <div class="lr-sub">${M.esc(manager ? manager.name : '—')} · ${M.fmtNum(M.S.units(b.id).length)} واحد · ${M.jDate(b.createdAt)}</div></div>
            ${M.Perm.planLabel(b) === 'برتر' ? M.UI.badge('برتر', 'gold') : M.UI.badge('رایگان', 'neutral')}
          </div>`;
        }).join('')}</div>
      </div>
      <div class="card">
        <div class="card-head"><h3>بازخوردها</h3><span class="badge badge-amber">${M.icon('star', 11).__raw} ${M.fmtNum(st.feedbackAvg, { decimals: 1 })}</span></div>
        <div class="list">${feedback.length ? feedback.map((f) => `<div class="list-row">
          <div class="lr-main"><div class="lr-title">${M.esc(f.text || 'بدون متن')}</div>
          <div class="lr-sub">${'★'.repeat(f.rating || 0)} ${f.rating ? `(${M.fmtNum(f.rating)})` : ''} · ${M.relTime(f.at)}</div></div>
        </div>`).join('') : `<div class="list-row"><div class="tiny muted">بازخوردی ثبت نشده.</div></div>`}</div>
      </div>
    </div>
    <div class="card mt16">
      <div class="card-head"><h3>سلامت سامانه</h3></div>
      <div class="card-body">
        <div class="grid grid-3" style="gap:10px">
          ${[
            ['حجم داده محلی', M.fmtBytes(M.storage.bytes()), 'database', ''],
            ['پرداخت‌های تأییدشده', M.fmtNum(st.payments), 'card', 'green'],
            ['مجموع گردش مالی (GMV)', M.fmtMoney(st.gmv), 'trending', 'teal'],
          ].map(([l, v, i, t]) => `<div class="panel-soft"><div class="row g8">${M.icon(i, 15).__raw}<span class="tiny muted">${l}</span></div>
            <div style="font-size:17px;font-weight:900;margin-top:6px">${v}</div></div>`).join('')}
        </div>
      </div>
    </div>`
  );
};

M.Actions['admin.exportAll'] = () => M.Export.backup();
M.Actions['admin.tab'] = (data) => { M.Router.go('admin/' + data.key); };

M.Pages.adminBuildings = function adminBuildings() {
  const s = M.Store.state;
  const list = s.buildings.filter((b) => {
    const manager = M.S.user(b.managerId);
    const hit = M.search(b.name, adminState.q) || M.search(manager ? manager.name : '', adminState.q) || M.search(b.code, adminState.q);
    const plan = adminState.plan === 'all' || (adminState.plan === 'premium' ? M.Perm.planLabel(b) === 'برتر' : M.Perm.planLabel(b) === 'رایگان');
    return hit && plan;
  });
  return (
    M.View.pageHead({ title: 'ساختمان‌ها', subtitle: `${M.fmtNum(s.buildings.length)} ساختمان ثبت‌شده`, icon: 'building' }) +
    `<div class="filters">
      ${M.View.searchBox({ placeholder: 'جستجوی نام، مدیر یا کد ساختمان…', value: adminState.q, id: 'admQ' })}
      <select class="select" data-act="admin.filterPlan">
        <option value="all">همه پلن‌ها</option>
        <option value="premium" ${adminState.plan === 'premium' ? 'selected' : ''}>پلن برتر</option>
        <option value="free" ${adminState.plan === 'free' ? 'selected' : ''}>پلن رایگان</option>
      </select>
    </div>
    <div class="card">
      <div class="tbl-wrap"><table class="tbl admin-tbl">
        <thead><tr><th>ساختمان</th><th>مدیر</th><th>کد</th><th>واحد</th><th>پلن</th><th>شارژ ماه</th><th>افزایش</th><th></th></tr></thead>
        <tbody>${list.map((b) => {
          const manager = M.S.user(b.managerId);
          const units = M.S.units(b.id).length;
          return `<tr>
            <td><b>${M.esc(b.name)}</b><div class="tiny muted">${M.esc(b.city || '')}</div></td>
            <td>${M.esc(manager ? manager.name : '—')}<div class="tiny muted ltr">${manager ? M.toFa(manager.mobile) : ''}</div></td>
            <td class="code-pill tiny">${M.toFa(b.code)}</td>
            <td class="num">${M.fmtNum(units)}</td>
            <td>${M.Perm.planLabel(b) === 'برتر' ? M.UI.badge('برتر', 'gold', { icon: 'crown' }) : M.UI.badge('رایگان', 'neutral')}</td>
            <td class="num">${M.fmtMoney(M.sum(M.S.payments(b.id).filter((p) => p.status === 'confirmed'), (p) => p.amount))}</td>
            <td class="tiny">${M.jDate(b.createdAt)}</td>
            <td><div class="cell-actions">
              <button class="btn btn-xs btn-soft" data-act="admin.building" data-id="${b.id}">جزئیات</button>
            </div></td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
      ${!list.length ? M.UI.empty({ icon: 'building', title: 'ساختمانی پیدا نشد' }) : ''}
    </div>`
  );
};

M.Actions['admin.filterPlan'] = (data, el) => { adminState.plan = el.value; M.Router.render(); };

M.Actions['admin.building'] = (data) => {
  const b = M.S.building(data.id);
  const manager = M.S.user(b.managerId);
  const units = M.S.units(b.id);
  const payments = M.S.payments(b.id).filter((p) => p.status === 'confirmed');
  M.UI.drawer({
    title: b.name,
    subtitle: `کد ${M.toFa(b.code)} · ${M.fmtNum(units.length)} واحد`,
    wide: true,
    body: `<div class="grid grid-2 mb16" style="gap:10px">
        ${M.UI.statStrip([
          { label: 'واحدها', value: M.fmtNum(units.length) },
          { label: 'وصول کل', value: M.fmtMoney(M.sum(payments, (p) => p.amount)) },
        ])}
      </div>
      <div class="info-grid">
        <div class="info-item"><div class="ii-label">مدیر</div><div class="ii-value">${M.esc(manager ? manager.name : '—')}</div></div>
        <div class="info-item"><div class="ii-label">موبایل مدیر</div><div class="ii-value ltr">${manager ? M.toFa(manager.mobile) : '—'}</div></div>
        <div class="info-item"><div class="ii-label">پلن</div><div class="ii-value">${M.Perm.planLabel(b)}</div></div>
        <div class="info-item"><div class="ii-label">انقضا</div><div class="ii-value">${b.planExpiresAt ? M.jDate(b.planExpiresAt) : '—'}</div></div>
        <div class="info-item"><div class="ii-label">آدرس</div><div class="ii-value">${M.esc(b.address || '—')}</div></div>
        <div class="info-item"><div class="ii-label">تاریخ ثبت</div><div class="ii-value">${M.jDate(b.createdAt)}</div></div>
      </div>
      <div class="row g8 mt16">
        ${M.Perm.planLabel(b) === 'برتر'
          ? `<button class="btn btn-outline btn-sm" data-act="admin.setPlan" data-id="${b.id}" data-plan="free">بازگشت به رایگان</button>`
          : `<button class="btn btn-gold btn-sm" data-act="admin.setPlan" data-id="${b.id}" data-plan="premium">فعال‌سازی پلن برتر</button>`}
        <button class="btn btn-outline btn-sm" data-act="admin.impersonate" data-id="${b.id}">ورود به‌عنوان این ساختمان</button>
      </div>
      <div class="label mt16 mb8">اعضای ساختمان</div>
      <div class="list card">${M.Store.state.users
        .filter((u) => (u.buildingIds || []).includes(b.id))
        .map((u) => `<div class="list-row">${M.UI.avatar(u.name, { size: 'avatar-sm', color: u.avatarColor })}
          <div class="lr-main"><div class="lr-title">${M.esc(u.name)}</div><div class="lr-sub ltr">${M.toFa(u.mobile)}</div></div>
          ${M.UI.badge(M.label('ROLES', u.role), u.role === 'manager' ? 'blue' : u.role === 'resident' ? 'green' : 'teal')}
        </div>`).join('')}</div>`,
    footer: `<button class="btn btn-ghost btn-sm" data-act="drawer.close">بستن</button>`,
  });
};

M.Actions['admin.setPlan'] = (data) => {
  if (data.plan === 'premium') M.Plan.upgrade(data.id, 12);
  else M.Plan.downgrade(data.id);
  M.toast('پلن ساختمان تغییر کرد.', 'success');
  M.Router.render();
};

M.Actions['admin.impersonate'] = (data) => {
  const b = M.S.building(data.id);
  const manager = M.Store.state.users.find((u) => u.id === b.managerId);
  if (!manager) return M.toast('مدیر ساختمان پیدا نشد.', 'error');
  M.storage.set('session', { userId: manager.id, buildingId: b.id, at: Date.now(), impersonated: true });
  location.reload();
};

M.Pages.adminUsers = function adminUsers() {
  const s = M.Store.state;
  const list = s.users.filter((u) => {
    const hit = M.search(u.name, adminState.q) || M.search(u.mobile, adminState.q);
    const roleOk = adminState.plan === 'all' || u.role === adminState.plan;
    return hit && roleOk;
  });
  return (
    M.View.pageHead({ title: 'کاربران', subtitle: `${M.fmtNum(s.users.length)} حساب`, icon: 'users' }) +
    `<div class="filters">
      ${M.View.searchBox({ placeholder: 'جستجوی نام یا موبایل…', value: adminState.q, id: 'usrQ' })}
      <select class="select" data-act="admin.filterRole">
        <option value="all">همه نقش‌ها</option>
        ${Object.entries(M.C.ROLES).map(([k, v]) => `<option value="${k}" ${adminState.plan === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select>
    </div>
    <div class="card">
      <div class="tbl-wrap"><table class="tbl admin-tbl">
        <thead><tr><th>نام</th><th>نقش</th><th>موبایل</th><th>ساختمان</th><th>وضعیت</th><th>آخرین ورود</th><th></th></tr></thead>
        <tbody>${list.map((u) => {
          const b = M.S.building((u.buildingIds || [])[0]);
          return `<tr>
            <td><div class="row g8">${M.UI.avatar(u.name, { size: 'avatar-sm', color: u.avatarColor })}<b>${M.esc(u.name)}</b></div></td>
            <td>${M.UI.badge(M.label('ROLES', u.role), u.role === 'manager' ? 'blue' : u.role === 'owner' ? 'violet' : u.role === 'resident' ? 'green' : 'teal')}</td>
            <td class="ltr tiny">${M.toFa(u.mobile)}</td>
            <td class="small">${M.esc(b ? b.name : '—')}</td>
            <td>${u.status === 'blocked' ? M.UI.badge('مسدود', 'red', { dot: true }) : M.UI.badge('فعال', 'green', { dot: true })}</td>
            <td class="tiny">${u.lastLoginAt ? M.relTime(u.lastLoginAt) : '—'}</td>
            <td><div class="cell-actions">
              <button class="btn btn-xs btn-outline" data-act="admin.toggleBlock" data-id="${u.id}">${u.status === 'blocked' ? 'رفع مسدودی' : 'مسدود'}</button>
            </div></td>
          </tr>`;
        }).join('')}</tbody>
      </table></div>
    </div>`
  );
};

M.Actions['admin.filterRole'] = (data, el) => { adminState.plan = el.value; M.Router.render(); };
M.Actions['admin.toggleBlock'] = (data) => {
  M.Store.commit((s) => {
    const u = s.users.find((x) => x.id === data.id);
    if (!u) return;
    if (u.role === 'owner') return;
    u.status = u.status === 'blocked' ? 'active' : 'blocked';
  });
  M.toast('وضعیت کاربر تغییر کرد.', 'success');
  M.Router.render();
};

M.Pages.adminRevenue = function adminRevenue() {
  const st = platformStats();
  const s = M.Store.state;
  const premiumBuildings = s.buildings.filter((b) => M.Perm.planLabel(b) === 'برتر');
  return (
    M.View.pageHead({ title: 'درآمد و پلن‌ها', subtitle: 'تحلیل اشتراک‌ها', icon: 'trending' }) +
    `<div class="kpi-grid">
      ${M.UI.kpi({ label: 'درآمد ماهانه', value: M.fmtMoney(st.mrr), icon: 'trending', tone: 'green' })}
      ${M.UI.kpi({ label: 'درآمد سالانه (ARR)', value: M.fmtMoney(st.arr), icon: 'chart' })}
      ${M.UI.kpi({ label: 'مشترکین برتر', value: M.fmtNum(st.premium), icon: 'crown', tone: 'gold' })}
      ${M.UI.kpi({ label: 'نرخ تبدیل', value: `${M.fmtNum(st.conversion)}٪`, icon: 'percent', tone: 'violet' })}
    </div>
    <div class="card">
      <div class="card-head"><h3>مشترکین فعال</h3></div>
      <div class="tbl-wrap"><table class="tbl admin-tbl">
        <thead><tr><th>ساختمان</th><th>مدیر</th><th>واحد</th><th>شروع</th><th>انقضا</th><th>ارزش سالانه</th></tr></thead>
        <tbody>${premiumBuildings.map((b) => {
          const manager = M.S.user(b.managerId);
          return `<tr><td><b>${M.esc(b.name)}</b></td><td>${M.esc(manager ? manager.name : '—')}</td>
            <td class="num">${M.fmtNum(M.S.units(b.id).length)}</td>
            <td class="tiny">${b.planStartedAt ? M.jDate(b.planStartedAt) : '—'}</td>
            <td class="tiny">${b.planExpiresAt ? M.jDate(b.planExpiresAt) : '—'}</td>
            <td class="num">${M.fmtMoney(M.C.PLANS.premium.price)}</td></tr>`;
        }).join('') || `<tr><td colspan="6"><div class="tiny muted center" style="padding:20px">مشترک برتری وجود ندارد.</div></td></tr>`}</tbody>
      </table></div>
    </div>
    <div class="grid grid-2 mt16">
      <div class="card">
        <div class="card-head"><h3>پیش‌بینی رشد</h3></div>
        <div class="card-body">
          ${M.Chart.line({
            labels: M.recentPeriods(6).map((p) => M.periodShort(p)),
            series: [{ name: 'MRR', values: M.recentPeriods(6).map((p, i) => Math.round(st.mrr * (0.5 + i * 0.1))), color: 'var(--green)' }],
            height: 200,
          })}
          <div class="tiny muted mt8">${M.icon('info', 12).__raw} مدل ساده رشد خطی بر اساس مشترکین فعلی.</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>قیمت‌گذاری</h3></div>
        <div class="card-body">
          <div class="plan-features">
            ${Object.values(M.C.FEATURES).map((f) => `<div>${M.icon('checkCircle', 14).__raw}<span>${M.esc(f.label)}</span></div>`).join('')}
          </div>
          <hr class="divider"/>
          <div class="row-b"><span class="muted small">قیمت پلن برتر</span><b>${M.fmtToman(M.C.PLANS.premium.price)} / سال</b></div>
          <div class="row-b mt4"><span class="muted small">معادل ماهانه</span><b>${M.fmtToman(M.C.PLANS.premium.price / 12)}</b></div>
        </div>
      </div>
    </div>`
  );
};

M.Pages.adminFeedback = function adminFeedback() {
  const list = M.Store.state.feedback.slice().sort((a, b) => b.at - a.at);
  const avg = list.length ? Math.round((M.sum(list, (f) => f.rating) / list.length) * 10) / 10 : 0;
  return (
    M.View.pageHead({ title: 'بازخوردها', subtitle: `${M.fmtNum(list.length)} نظر · میانگین ${M.fmtNum(avg, { decimals: 1 })} از ۵`, icon: 'star' }) +
    `<div class="card"><div class="list">${list.length
      ? list.map((f) => {
          const u = M.S.user(f.userId);
          return `<div class="list-row">
            <span class="avatar avatar-sm" style="background:var(--amber-soft);color:var(--amber)">${M.icon('star', 13).__raw}</span>
            <div class="lr-main"><div class="lr-title">${M.esc(f.text || 'بدون متن')}</div>
            <div class="lr-sub">${M.esc(u ? u.name : 'کاربر مهمان')} · ${M.relTime(f.at)} · ${'★'.repeat(f.rating || 0)}</div></div>
            ${M.UI.badge(M.fmtNum(f.rating || 0) + ' از ۵', 'amber')}
          </div>`;
        }).join('')
      : M.UI.empty({ icon: 'star', title: 'بازخوردی ثبت نشده' })}</div></div>`
  );
};

M.Pages.adminSettings = function adminSettings() {
  const st = M.Store.state.settings;
  return (
    M.View.pageHead({ title: 'تنظیمات سامانه', icon: 'settings' }) +
    `<div class="card"><div class="card-head"><h3>پلتفرم</h3></div>
      <div class="card-body"><form id="platForm">
        <div class="form-grid">
          ${M.UI.field({ label: 'نام پلتفرم', name: 'platformName', value: st.platformName })}
          ${M.UI.field({ label: 'تلفن پشتیبانی', name: 'supportPhone', value: st.supportPhone })}
          ${M.UI.field({ label: 'ایمیل پشتیبانی', name: 'supportEmail', value: st.supportEmail })}
          ${M.UI.field({ label: 'هزینه هر پیامک (تومان)', name: 'smsPrice', type: 'money', value: st.smsPrice })}
        </div>
        <div class="toggle-row">
          <div><div class="tr-title">حالت تعمیرات</div><div class="tr-sub">دسترسی ساکنین و مدیران موقتاً بسته شود.</div></div>
          <label class="switch"><input type="checkbox" data-setting-global="maintenanceMode" ${st.maintenanceMode ? 'checked' : ''}/><span class="track"></span></label>
        </div>
        <div class="toggle-row">
          <div><div class="tr-title">اجازه ثبت‌نام جدید</div><div class="tr-sub">ساختمان جدید می‌تواند ثبت‌نام کند.</div></div>
          <label class="switch"><input type="checkbox" data-setting-global="allowResidentSignup" ${st.allowResidentSignup ? 'checked' : ''}/><span class="track"></span></label>
        </div>
      </form></div>
      <div class="card-foot"><button class="btn btn-primary" data-act="admin.savePlatform">ذخیره</button></div>
    </div>
    <div class="danger-zone mt16">
      <h4>${M.icon('alert', 14).__raw} عملیات حساس</h4>
      <p>پاک‌سازی کل داده‌های پلتفرم یا بازسازی داده‌های نمونه.</p>
      <div class="row g8">
        <button class="btn btn-sm btn-outline" data-act="data.demo">بازسازی داده نمونه</button>
        <button class="btn btn-sm btn-danger" data-act="data.wipe">پاک‌سازی کامل</button>
      </div>
    </div>`
  );
};

M.Actions['admin.savePlatform'] = () => {
  const form = document.getElementById('platForm');
  const v = M.UI.formValues(form);
  M.Store.commit((s) => {
    s.settings.platformName = v.platformName;
    s.settings.supportPhone = v.supportPhone;
    s.settings.supportEmail = v.supportEmail;
    s.settings.smsPrice = v.smsPrice;
  });
  M.toast('تنظیمات سامانه ذخیره شد.', 'success');
};
