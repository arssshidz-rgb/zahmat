/* ============================================================
   مهسا · Pages: dashboard, units, billing, payments
   ============================================================ */

/* action registry (single delegated dispatcher, bound once in boot) */
M.Actions = M.Actions || {};

/* shared page helpers */
M.H = {
  b() {
    return M.Auth.currentBuilding();
  },
  noBuilding() {
    return `<div class="card card-pad">${M.UI.empty({
      icon: 'building',
      title: 'هنوز ساختمانی انتخاب نشده',
      desc: 'برای شروع، یک ساختمان بسازید یا از منوی کناری ساختمان فعال را انتخاب کنید.',
      action: `<button class="btn btn-primary" data-act="shell.newBuilding">ساخت ساختمان</button>`,
    })}</div>`;
  },
  unitLabel(u) {
    if (!u) return '—';
    return `واحد ${M.fmtNum(u.number)}`;
  },
  occupantName(u) {
    if (!u) return '—';
    if (u.occupancy === 'empty') return 'خالی';
    return u.occupancy === 'tenant' ? u.tenantName || u.ownerName || '—' : u.ownerName || '—';
  },
  occupantPhone(u) {
    if (!u) return '';
    return u.occupancy === 'tenant' ? u.tenantPhone || u.ownerPhone : u.ownerPhone;
  },
  money: (n) => `${M.fmtMoney(n)} <span class="tiny muted">ت</span>`,
  periodSelect(id, value, count = 12) {
    const list = M.recentPeriods(count);
    if (!list.includes(value)) list.unshift(value);
    return `<select class="select" style="width:auto" data-change="common.period" data-target="${id}" id="${id}">
      ${list
        .slice()
        .reverse()
        .map((p) => `<option value="${p}" ${p === value ? 'selected' : ''}>${M.periodLabel(p)}</option>`)
        .join('')}
    </select>`;
  },
  qrBox(text, size = 132) {
    return `<div class="qr-box"><div style="width:${size}px;height:${size}px" data-qr="${M.attr(text)}"></div></div>`;
  },
  renderQrs(scope = document) {
    M.$$('[data-qr]', scope).forEach((el) => {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      try {
        el.innerHTML = M.QR.toSvg(el.dataset.qr, { margin: 2 });
      } catch (e) {
        el.innerHTML = '<div class="tiny muted center">QR ناموجود</div>';
      }
    });
  },
  recepientOptions: () => [],
  auditLink: (entity, id) => `data-act="common.entityAudit" data-entity="${entity}" data-id="${id}"`,
};

/* ------------------------------------------------------------------
   dashboard
   ------------------------------------------------------------------ */
M.Pages.dashboard = function dashboard() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const user = M.Auth.currentUser();
  const ov = M.Reports.overview(b.id);
  const series = M.Reports.monthlyIncomeExpense(b.id, 6);
  const debtors = M.Billing.debtors(b.id).slice(0, 5);
  const tickets = M.S.tickets(b.id).filter((t) => ['open', 'in_progress', 'waiting'].includes(t.status)).slice(0, 4);
  const pending = M.Pay.stats(b.id).pending;
  const isPremium = M.Perm.planLabel(b) === 'برتر';
  const occupancy = M.Reports.occupancySplit(b.id);
  const aging = M.Billing.aging(b.id);
  const myTasks = user.role === 'staff' ? M.S.tickets(b.id).filter((t) => t.assigneeId === user.id && t.status !== 'closed') : [];

  if (user.role === 'staff') {
    return M.View.pageHead({
      title: 'میز کار من',
      subtitle: `${b.name} · ${M.jDate(new Date())}`,
      icon: 'grid',
      actions: `<button class="btn btn-outline btn-sm" data-act="nav.go" data-route="app/tickets">${M.icon('ticket', 15).__raw} همه درخواست‌ها</button>`,
    }) + `
      <div class="kpi-grid">
        ${M.UI.kpi({ label: 'کارهای من', value: M.fmtNum(myTasks.length), icon: 'ticket', tone: myTasks.length ? 'amber' : 'green', sub: 'درخواست باز ارجاع‌شده' })}
        ${M.UI.kpi({ label: 'کل درخواست‌های باز', value: M.fmtNum(ov.openTickets), icon: 'alert', tone: 'red', sub: 'در ساختمان' })}
        ${M.UI.kpi({ label: 'سرویس نزدیک', value: M.fmtNum(ov.upcomingServices.length), icon: 'wrench', sub: 'تجهیزات' })}
        ${M.UI.kpi({ label: 'رزرو در انتظار', value: M.fmtNum(ov.pendingReservations), icon: 'calendar', tone: 'violet' })}
      </div>
      <div class="grid grid-2">
        <div class="card"><div class="card-head"><h3>کارهای ارجاع‌شده به من</h3></div>
          <div class="list">${
            myTasks.length
              ? myTasks.map((t) => `<div class="list-row clickable" data-act="ticket.open" data-id="${t.id}">
                  <span class="avatar avatar-sm" style="background:var(--amber-soft);color:var(--amber)">${M.icon('wrench', 13).__raw}</span>
                  <div class="lr-main"><div class="lr-title">${M.esc(t.title)}</div>
                  <div class="lr-sub">واحد ${M.fmtNum((M.S.unit(t.unitId) || {}).number || 0)} · ${M.relTime(t.createdAt)}</div></div>
                  ${M.UI.statusBadge('TICKET_STATUS', t.status)}
                </div>`).join('')
              : M.UI.empty({ icon: 'checkCircle', title: 'کاری برای شما نیست', desc: 'همه درخواست‌ها رسیدگی شده‌اند.' })
          }</div></div>
        <div class="card"><div class="card-head"><h3>سرویس‌های پیش‌رو</h3></div>
          <div class="list">${ov.upcomingServices.length
            ? ov.upcomingServices.map((a) => `<div class="list-row">
                <span class="avatar avatar-sm" style="background:var(--teal-soft);color:var(--teal)">${M.icon('wrench', 13).__raw}</span>
                <div class="lr-main"><div class="lr-title">${M.esc(a.name)}</div><div class="lr-sub">${M.esc(a.vendor || '')}</div></div>
                <span class="badge ${M.daysUntil(a.nextServiceAt) < 7 ? 'badge-amber' : ''}">${M.countdown(a.nextServiceAt)}</span>
              </div>`).join('')
            : M.UI.empty({ icon: 'wrench', title: 'سرویسی در پیش نیست' })}</div></div>
      </div>`;
  }

  return (
    M.View.pageHead({
      title: `سلام ${user.name.split(' ')[0]} 👋`,
      subtitle: `${b.name} · ${M.periodLabel(ov.period)} · ${M.fmtNum(ov.unitCount)} واحد`,
      icon: null,
      actions: `
        <button class="btn btn-outline btn-sm" data-act="nav.go" data-route="app/reports">${M.icon('chart', 15).__raw} گزارش‌ها</button>
        <button class="btn btn-primary btn-sm" data-act="nav.go" data-route="app/billing">${M.icon('receipt', 15).__raw} صدور شارژ</button>`,
    }) +
    (!isPremium ? M.View.adBanner() : '') +
    `<div class="kpi-grid">
      ${M.UI.kpi({
        label: 'وصول شارژ ' + M.periodLabel(ov.period),
        value: `${M.fmtNum(ov.collectionRate)}٪`,
        sub: `${M.fmtMoney(ov.collected)} از ${M.fmtMoney(ov.invoiced)} تومان`,
        icon: 'trending', tone: ov.collectionRate >= 70 ? 'green' : ov.collectionRate >= 40 ? 'amber' : 'red',
        spark: M.Chart.spark(series.income, 'var(--green)'),
        action: 'app/billing',
      })}
      ${M.UI.kpi({
        label: 'بدهی معوق', value: M.fmtMoney(ov.debt), sub: `${M.fmtNum(ov.debtorsCount)} واحد بدهکار`, icon: 'wallet',
        tone: ov.debt > 0 ? 'red' : 'green', action: 'app/payments',
      })}
      ${M.UI.kpi({
        label: 'موجودی صندوق', value: M.fmtMoney(ov.fund), sub: `هزینه این ماه: ${M.fmtMoney(ov.expenseThisMonth)}`, icon: 'database', tone: 'teal', action: 'app/accounting',
      })}
      ${M.UI.kpi({
        label: 'خرابی‌های باز', value: M.fmtNum(ov.openTickets), sub: `${M.fmtNum(ov.pendingPayments)} پرداخت در انتظار تأیید`, icon: 'ticket',
        tone: ov.openTickets ? 'amber' : 'green', action: 'app/tickets', spark: null,
      })}
    </div>

    <div class="grid" style="grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);align-items:start">
      <div class="col g16">
        <div class="card">
          <div class="card-head">
            <h3>روند درآمد و هزینه</h3>
            <div class="row g6">
              <span class="badge badge-green"><span class="dot"></span>وصول</span>
              <span class="badge badge-red"><span class="dot"></span>هزینه</span>
            </div>
          </div>
          <div class="card-body">
            ${M.Chart.bars({
              labels: series.labels,
              series: [
                { name: 'وصول شارژ', values: series.income, color: 'var(--green)' },
                { name: 'هزینه‌ها', values: series.expense, color: 'var(--red, #DC2626)' },
              ],
              height: 230,
            })}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h3>بدهکاران</h3>
            <button class="link-btn" data-act="nav.go" data-route="app/payments">همه</button>
          </div>
          <div class="list">
            ${
              debtors.length
                ? debtors
                    .map(
                      (d) => `<div class="list-row clickable" data-act="unit.open" data-id="${d.unit.id}">
                  ${M.UI.avatar(M.H.occupantName(d.unit), { color: M.avatarColor(d.unit.ownerName || d.unit.number) })}
                  <div class="lr-main"><div class="lr-title">واحد ${M.fmtNum(d.unit.number)} — ${M.esc(M.H.occupantName(d.unit))}</div>
                  <div class="lr-sub">${M.esc(M.H.occupantPhone(d.unit))} · ${M.UI.statusBadge('OCCUPANCY', d.unit.occupancy)}</div></div>
                  <div class="lr-side"><b style="color:var(--danger)">${M.fmtMoney(d.debt)}</b>
                  <button class="btn btn-xs btn-soft" data-act="pay.manual" data-unit="${d.unit.id}">ثبت پرداخت</button></div>
                </div>`
                    )
                    .join('')
                : M.UI.empty({ icon: 'checkCircle', title: 'همه تسویه‌اند', desc: 'هیچ واحد بدهکاری وجود ندارد.' })
            }
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>خرابی‌ها و درخواست‌ها</h3><button class="link-btn" data-act="nav.go" data-route="app/tickets">مدیریت</button></div>
          <div class="list">
            ${
              tickets.length
                ? tickets
                    .map(
                      (t) => `<div class="list-row clickable" data-act="ticket.open" data-id="${t.id}">
                  <span class="avatar avatar-sm" style="background:var(--${M.C.TICKET_STATUS[t.status].color === 'neutral' ? 'paper-tint' : M.C.TICKET_STATUS[t.status].color + '-soft'});color:${
                        M.C.TICKET_STATUS[t.status].color === 'neutral' ? 'var(--muted)' : 'var(--' + M.C.TICKET_STATUS[t.status].color + ')'
                      }">${M.icon((M.C.TICKET_CATEGORIES.find((c) => c.key === t.category) || {}).icon || 'ticket', 13).__raw}</span>
                  <div class="lr-main"><div class="lr-title">${M.esc(t.title)}</div>
                  <div class="lr-sub">${M.label('TICKET_CATEGORIES', t.category)} · واحد ${M.fmtNum((M.S.unit(t.unitId) || {}).number || 0)} · ${M.relTime(t.createdAt)}</div></div>
                  ${M.UI.badge(M.C.PRIORITY[t.priority].label, M.C.PRIORITY[t.priority].color)}
                  ${M.UI.statusBadge('TICKET_STATUS', t.status)}
                </div>`
                    )
                    .join('')
                : M.UI.empty({ icon: 'checkCircle', title: 'درخواست بازی نیست' })
            }
          </div>
        </div>
      </div>

      <div class="col g16">
        <div class="card">
          <div class="card-head"><h3>دسترسی سریع</h3></div>
          <div class="card-body" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            ${[
              ['receipt', 'صدور شارژ', 'app/billing'],
              ['wallet', 'ثبت هزینه', 'app/expenses'],
              ['megaphone', 'اطلاعیه', 'app/announcements'],
              ['sms', 'ارسال پیامک', 'app/sms'],
              ['calendar', 'رزروها', 'app/reservations'],
              ['vote', 'مجمع', 'app/polls'],
            ]
              .map(
                ([icon, label, route]) => `<button class="btn btn-outline btn-sm" style="justify-content:flex-start" data-act="nav.go" data-route="${route}">
                ${M.icon(icon, 15).__raw} ${M.esc(label)}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>وضعیت واحدها</h3></div>
          <div class="card-body">
            ${M.Chart.donut({
              data: occupancy,
              size: 150,
              thickness: 16,
              centerValue: `${M.fmtNum(ov.occupantRate)}٪`,
              centerLabel: 'اشغال',
            })}
            ${M.Chart.legend(occupancy.map((o) => ({ label: `${o.label} (${M.fmtNum(o.value)})`, color: o.color })))}
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3>سنی بدهی</h3></div>
          <div class="card-body">
            ${M.Chart.hbars(
              [
                { label: 'جاری', amount: aging.current, color: 'var(--green)' },
                { label: '۱ تا ۳۰ روز', amount: aging.d30, color: 'var(--amber)' },
                { label: '۳۱ تا ۶۰ روز', amount: aging.d60, color: 'var(--amber)' },
                { label: '۶۱ تا ۹۰ روز', amount: aging.d90, color: 'var(--danger)' },
                { label: 'بیش از ۹۰ روز', amount: aging.more, color: 'var(--danger)' },
              ],
              (v) => M.fmtMoney(v)
            )}
          </div>
        </div>

        ${
          pending.length
            ? `<div class="card">
          <div class="card-head"><h3>در انتظار تأیید</h3><span class="badge badge-amber">${M.fmtNum(pending.length)}</span></div>
          <div class="list">${pending
            .slice(0, 3)
            .map(
              (p) => `<div class="list-row">
              <span class="avatar avatar-sm" style="background:var(--amber-soft);color:var(--amber)">${M.icon('card', 13).__raw}</span>
              <div class="lr-main"><div class="lr-title">${M.fmtMoney(p.amount)} تومان</div>
              <div class="lr-sub">واحد ${M.fmtNum((M.S.unit(p.unitId) || {}).number || 0)} · ${M.relTime(p.createdAt)}</div></div>
              <button class="btn btn-xs btn-green" data-act="pay.confirm" data-id="${p.id}">تأیید</button>
            </div>`
            )
            .join('')}</div>
        </div>`
            : ''
        }

        ${
          ov.upcomingServices.length
            ? `<div class="card">
          <div class="card-head"><h3>یادآوری سرویس</h3></div>
          <div class="list">${ov.upcomingServices
            .map(
              (a) => `<div class="list-row clickable" data-act="nav.go" data-route="app/assets">
              <span class="avatar avatar-sm" style="background:var(--teal-soft);color:var(--teal)">${M.icon('wrench', 13).__raw}</span>
              <div class="lr-main"><div class="lr-title">${M.esc(a.name)}</div><div class="lr-sub">${M.esc(a.vendor || '')}</div></div>
              <span class="badge ${M.daysUntil(a.nextServiceAt) < 10 ? 'badge-red' : 'badge-amber'}">${M.countdown(a.nextServiceAt)}</span>
            </div>`
            )
            .join('')}</div>
        </div>`
            : ''
        }
      </div>
    </div>`
  );
};

/* ------------------------------------------------------------------
   units
   ------------------------------------------------------------------ */
const unitsState = { q: '', occupancy: 'all', floor: 'all', sort: 'number', view: 'table', page: 1 };

M.Pages.units = function units() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const all = M.S.units(b.id);
  const floors = M.uniq(all.map((u) => u.floor)).sort((a, b2) => a - b2);
  let list = all.filter((u) => {
    const hit =
      M.search(u.number, unitsState.q) ||
      M.search(u.ownerName, unitsState.q) ||
      M.search(u.tenantName, unitsState.q) ||
      M.search(u.ownerPhone, unitsState.q) ||
      M.search(u.tenantPhone, unitsState.q);
    const occ = unitsState.occupancy === 'all' || u.occupancy === unitsState.occupancy;
    const fl = unitsState.floor === 'all' || String(u.floor) === String(unitsState.floor);
    return hit && occ && fl;
  });
  list = M.sortBy(list, unitsState.sort === 'number' ? (u) => Number(u.number) : unitsState.sort === 'debt' ? (u) => -M.Money.unitDebt(u.id) : (u) => Number(u.floor), 'asc');

  const perPage = 20;
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const page = Math.min(unitsState.page, pages);
  const visible = list.slice((page - 1) * perPage, page * perPage);
  const isPremium = M.Perm.planLabel(b) === 'برتر';
  const limitReached = M.Perm.unitLimitReached(b.id);

  const tableRows = visible
    .map((u) => {
      const debt = M.Money.unitDebt(u.id);
      return `<tr class="clickable" data-act="unit.open" data-id="${u.id}">
        <td><div class="row g8"><span class="avatar avatar-sm" style="background:var(--paper-tint);color:var(--ink);border-radius:8px">${M.fmtNum(u.number)}</span>
          <div><div style="font-weight:700">${M.esc(M.H.occupantName(u))}</div><div class="tiny muted">طبقه ${M.fmtNum(u.floor)} · ${M.fmtNum(u.area)} م²</div></div></div></td>
        <td>${M.UI.statusBadge('OCCUPANCY', u.occupancy)}</td>
        <td class="num">${M.fmtNum(u.coefficient, { decimals: 1 })}٪</td>
        <td class="ltr tiny">${u.ownerPhone ? M.toFa(u.ownerPhone) : '—'}</td>
        <td class="num">${debt > 0 ? `<b style="color:var(--danger)">${M.fmtMoney(debt)}</b>` : `<span class="badge badge-green">${M.icon('check', 11).__raw} تسویه</span>`}</td>
        <td>
          <div class="cell-actions">
            <button class="btn btn-icon btn-sm btn-ghost" title="ویرایش" data-act="unit.edit" data-id="${u.id}">${M.icon('edit', 15).__raw}</button>
            <button class="btn btn-icon btn-sm btn-ghost" title="صورتحساب" data-act="unit.statement" data-id="${u.id}">${M.icon('receipt', 15).__raw}</button>
            <button class="btn btn-icon btn-sm btn-ghost" title="ورود ساکن / QR" data-act="unit.access" data-id="${u.id}">${M.icon('qr', 15).__raw}</button>
          </div>
        </td>
      </tr>`;
    })
    .join('');

  const gridCards = visible
    .map((u) => {
      const debt = M.Money.unitDebt(u.id);
      const cls = u.occupancy === 'empty' ? 'vacant' : debt > 0 ? 'debt' : 'paid';
      return `<div class="unit-card ${cls}" data-act="unit.open" data-id="${u.id}">
        <div class="uc-top">
          <span class="uc-num">${M.fmtNum(u.number)}</span>
          <div class="grow"><div class="uc-name">${M.esc(M.H.occupantName(u))}</div><div class="uc-meta">طبقه ${M.fmtNum(u.floor)} · ${M.fmtNum(u.area)} متر</div></div>
        </div>
        <div class="uc-money"><span class="tiny muted">مانده</span><b style="color:${debt > 0 ? 'var(--danger)' : 'var(--green)'}">${M.fmtMoney(debt)}</b></div>
      </div>`;
    })
    .join('');

  return (
    M.View.pageHead({
      title: 'واحدها و ساکنین',
      subtitle: `${M.fmtNum(all.length)} واحد · ${M.fmtNum(all.filter((u) => u.occupancy !== 'empty').length)} واحد دارای ساکن`,
      icon: 'units',
      actions: `
        <button class="btn btn-outline btn-sm" data-act="units.export">${M.icon('download', 15).__raw} خروجی CSV</button>
        <button class="btn btn-outline btn-sm" data-act="units.import">${M.icon('upload', 15).__raw} ورود از CSV</button>
        <button class="btn btn-primary btn-sm" data-act="unit.new" ${limitReached ? 'disabled title="محدودیت پلن رایگان"' : ''}>${M.icon('plus', 15).__raw} واحد جدید</button>`,
    }) +
    `<div class="filters">
      ${M.View.searchBox({ placeholder: 'جستجوی شماره واحد، نام یا موبایل…', value: unitsState.q, id: 'unitQ' })}
      <select class="select" data-change="units.filter" data-key="occupancy">
        <option value="all" ${unitsState.occupancy === 'all' ? 'selected' : ''}>همه وضعیت‌ها</option>
        ${Object.entries(M.C.OCCUPANCY).map(([k, v]) => `<option value="${k}" ${unitsState.occupancy === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select>
      <select class="select" data-change="units.filter" data-key="floor">
        <option value="all">همه طبقات</option>
        ${floors.map((f) => `<option value="${f}" ${String(unitsState.floor) === String(f) ? 'selected' : ''}>طبقه ${M.fmtNum(f)}</option>`).join('')}
      </select>
      <div class="seg">
        <button class="${unitsState.view === 'table' ? 'on' : ''}" data-act="units.view" data-v="table">${M.icon('list', 14).__raw}</button>
        <button class="${unitsState.view === 'grid' ? 'on' : ''}" data-act="units.view" data-v="grid">${M.icon('grid', 14).__raw}</button>
      </div>
      ${limitReached && !isPremium ? `<span class="badge badge-amber">${M.icon('crown', 12).__raw} محدودیت ۱۰ واحد — ارتقا دهید</span>` : ''}
    </div>
    <div class="card">
      ${
        unitsState.view === 'table'
          ? `<div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>واحد / ساکن</th><th>وضعیت</th><th>ضریب شارژ</th><th>موبایل</th><th>مانده حساب</th><th></th></tr></thead>
            <tbody>${tableRows || `<tr><td colspan="6">${M.UI.empty({ icon: 'units', title: 'واحدی مطابق فیلتر پیدا نشد' })}</td></tr>`}</tbody>
          </table></div>`
          : `<div class="card-body"><div class="unit-grid">${gridCards || M.UI.empty({ icon: 'units', title: 'واحدی پیدا نشد' })}</div></div>`
      }
      ${M.UI.pagination({ page, pages, total: list.length })}
    </div>`
  );
};

M.Actions['units.filter'] = (data, el) => {
  unitsState[data.key] = el.value;
  unitsState.page = 1;
  M.Router.render();
};
M.Actions['units.view'] = (data) => { unitsState.view = data.v; M.Router.render(); };
M.Actions['units.export'] = () => M.Export.unitsCsv(M.H.b().id);
M.Actions['units.import'] = () => unitsImportFlow();

M.Actions['unit.open'] = (data) => unitDrawer(data.id);
M.Actions['unit.access'] = (data) => unitAccessModal(data.id);

M.Actions['unit.new'] = () => unitForm(null);
M.Actions['unit.edit'] = (data) => unitForm(data.id);

M.Actions['unit.delete'] = async (data) => {
  const u = M.S.unit(data.id);
  if (!u) return;
  const hasInv = M.S.invoicesOfUnit(u.id).length;
  const ok = await M.UI.confirm({
    title: 'حذف واحد',
    message: hasInv ? `این واحد ${M.fmtNum(hasInv)} فاکتور دارد. با حذف، سوابق مالی حذف نمی‌شوند ولی واحد از فهرست خارج می‌شود. ادامه می‌دهید؟` : 'این واحد حذف شود؟',
    danger: true,
    confirmText: 'حذف واحد',
  });
  if (!ok) return;
  M.Store.commit((s) => {
    s.units = s.units.filter((x) => x.id !== u.id);
    s.users = s.users.filter((x) => x.unitId !== u.id);
  });
  M.Audit.log('unit.delete', 'unit', u.id);
  M.toast('واحد حذف شد.', 'success');
  M.Router.render();
};

function unitForm(unitId) {
  const b = M.H.b();
  const u = unitId ? M.S.unit(unitId) : null;
  const isNew = !u;
  const nextNumber = isNew ? String((Math.max(0, ...M.S.units(b.id).map((x) => Number(x.number) || 0)) || 0) + 1) : u.number;
  const body = `<form id="unitForm">
    <div class="form-grid">
      ${M.UI.field({ label: 'شماره واحد', name: 'number', value: nextNumber, required: true, attrs: 'inputmode="numeric"' })}
      ${M.UI.field({ label: 'طبقه', name: 'floor', type: 'number', value: isNew ? Math.ceil(Number(nextNumber) / 2) : u.floor, required: true })}
      ${M.UI.field({ label: 'متراژ (متر مربع)', name: 'area', type: 'number', value: isNew ? 110 : u.area, required: true })}
      ${M.UI.field({ label: 'ضریب شارژ (درصد)', name: 'coefficient', type: 'number', value: isNew ? Math.round((100 / Math.max(1, M.S.units(b.id).length + 1)) * 10) / 10 : u.coefficient, hint: 'مجموع ضرایب باید نزدیک ۱۰۰ باشد.', attrs: 'step="0.1"' })}
      ${M.UI.field({ label: 'تعداد اتاق', name: 'rooms', type: 'number', value: isNew ? 2 : u.rooms })}
      ${M.UI.field({ label: 'وضعیت سکونت', name: 'occupancy', type: 'select', value: isNew ? 'owner' : u.occupancy, options: Object.entries(M.C.OCCUPANCY).map(([k, v]) => ({ value: k, label: v.label })) })}
      ${M.UI.field({ label: 'تعداد پارکینگ', name: 'parking', type: 'number', value: isNew ? 0 : u.parking })}
      ${M.UI.field({ label: 'تعداد انبار', name: 'storage', type: 'number', value: isNew ? 0 : u.storage })}
      <div class="span-2"><hr class="divider" style="margin:4px 0 14px"/></div>
      ${M.UI.field({ label: 'نام مالک', name: 'ownerName', value: isNew ? '' : u.ownerName, placeholder: 'نام و نام خانوادگی' })}
      ${M.UI.field({ label: 'موبایل مالک', name: 'ownerPhone', type: 'tel', value: isNew ? '' : u.ownerPhone, placeholder: '۰۹۱۲…', attrs: 'maxlength="11"' })}
      ${M.UI.field({ label: 'نام مستأجر', name: 'tenantName', value: isNew ? '' : u.tenantName })}
      ${M.UI.field({ label: 'موبایل مستأجر', name: 'tenantPhone', type: 'tel', value: isNew ? '' : u.tenantPhone, attrs: 'maxlength="11"' })}
      <div class="span-2">${M.UI.field({ label: 'یادداشت', name: 'note', type: 'textarea', rows: 2, value: isNew ? '' : u.note })}</div>
    </div>
  </form>`;
  M.UI.modal({
    title: isNew ? 'افزودن واحد' : `ویرایش واحد ${M.fmtNum(u.number)}`,
    subtitle: isNew ? 'مشخصات واحد و ساکن را وارد کنید' : undefined,
    size: 'wide',
    body,
    footer: `<button class="btn btn-primary" data-save>${M.icon('check', 15).__raw} ذخیره</button>
      ${!isNew ? `<button class="btn btn-danger" data-del>${M.icon('trash', 15).__raw} حذف</button>` : ''}
      <button class="btn btn-ghost" data-cancel>انصراف</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-cancel]').onclick = () => api.close();
      if (!isNew) el.querySelector('[data-del]').onclick = () => { api.close(); M.Actions['unit.delete']({ id: unitId }); };
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        const errs = [
          M.validate.required(v.number, 'شماره واحد'),
          M.S.units(b.id).some((x) => String(x.number) === String(v.number) && x.id !== unitId) ? 'واحدی با این شماره وجود دارد.' : null,
          M.validate.mobile(v.ownerPhone, { optional: true }),
          M.validate.mobile(v.tenantPhone, { optional: true }),
        ].filter(Boolean);
        if (errs.length) return M.toast(errs[0], 'error');
        const payload = {
          ...v,
          number: String(v.number),
          floor: Number(v.floor) || 1,
          area: Number(v.area) || 0,
          coefficient: Number(v.coefficient) || 0,
          rooms: Number(v.rooms) || 0,
          parking: Number(v.parking) || 0,
          storage: Number(v.storage) || 0,
          ownerPhone: M.toEn(v.ownerPhone || ''),
          tenantPhone: M.toEn(v.tenantPhone || ''),
        };
        if (payload.occupancy === 'empty') { payload.ownerName = ''; payload.tenantName = ''; payload.ownerPhone = ''; payload.tenantPhone = ''; }
        M.Store.commit((s) => {
          if (isNew) {
            s.units.push({
              id: M.uid('unt'), buildingId: b.id, ...payload, residentsCount: 0,
              accessCode: M.numericCode(6), intercom: '', moveInDate: Date.now(), userId: null,
            });
          } else {
            const t = s.units.find((x) => x.id === unitId);
            Object.assign(t, payload);
          }
        });
        M.Audit.log(isNew ? 'unit.create' : 'unit.update', 'unit', unitId || 'new');
        api.close();
        M.toast(isNew ? 'واحد اضافه شد.' : 'تغییرات ذخیره شد.', 'success');
        M.Router.render();
      };
    },
  });
}

function unitDrawer(unitId) {
  const u = M.S.unit(unitId);
  if (!u) return;
  const b = M.S.building(u.buildingId);
  const statement = M.Accounting.unitStatement(u.id);
  const invoices = M.S.invoicesOfUnit(u.id).sort((a, b2) => b2.issueDate - a.issueDate).slice(0, 6);
  const tickets = M.S.tickets(b.id).filter((t) => t.unitId === u.id).slice(0, 4);
  const readings = M.Store.state.readings.filter((r) => r.unitId === u.id).slice(-6).reverse();
  const debt = M.Money.unitDebt(u.id);

  const body = `<div class="row g12 mb16">
      ${M.UI.avatar(M.H.occupantName(u), { size: 'avatar-lg', color: M.avatarColor(u.ownerName || u.number) })}
      <div class="grow">
        <div style="font-weight:800;font-size:15px">واحد ${M.fmtNum(u.number)} — ${M.esc(M.H.occupantName(u))}</div>
        <div class="small muted">${M.UI.statusBadge('OCCUPANCY', u.occupancy)} <span style="margin:0 6px">·</span> طبقه ${M.fmtNum(u.floor)} · ${M.fmtNum(u.area)} متر · ضریب ${M.fmtNum(u.coefficient, { decimals: 1 })}٪</div>
      </div>
      <div class="center">
        <div class="tiny muted">مانده حساب</div>
        <div style="font-weight:900;font-size:17px;color:${debt > 0 ? 'var(--danger)' : 'var(--green)'}">${M.fmtMoney(debt)}</div>
      </div>
    </div>
    ${M.UI.statStrip([
      { label: 'جمع بدهی', value: M.fmtMoney(statement.totalDebit) },
      { label: 'جمع پرداخت', value: M.fmtMoney(statement.totalCredit) },
      { label: 'تعداد فاکتور', value: M.fmtNum(statement.invoices.length) },
    ])}
    <div class="grid grid-2 mt16" style="gap:12px">
      <div class="panel-soft">
        <div class="label mb8">اطلاعات تماس</div>
        <div class="small"><b>مالک:</b> ${M.esc(u.ownerName || '—')} <span class="ltr muted">${u.ownerPhone ? M.toFa(u.ownerPhone) : ''}</span></div>
        <div class="small mt4"><b>مستأجر:</b> ${M.esc(u.tenantName || '—')} <span class="ltr muted">${u.tenantPhone ? M.toFa(u.tenantPhone) : ''}</span></div>
        <div class="small mt4"><b>کد ورود ساکن:</b> <span class="code-pill">${M.toFa(u.accessCode || '—')}</span></div>
      </div>
      <div class="panel-soft">
        <div class="label mb8">مشخصات واحد</div>
        <div class="small">اتاق: ${M.fmtNum(u.rooms || 0)} · پارکینگ: ${M.fmtNum(u.parking || 0)} · انبار: ${M.fmtNum(u.storage || 0)}</div>
        <div class="small mt4">شماره داخلی: ${M.fmtNum(u.intercom || 0)}</div>
        <div class="small mt4">تاریخ سکونت: ${M.jDate(u.moveInDate)}</div>
      </div>
    </div>
    <div class="mt16">
      <div class="row-b mb8"><b class="small">آخرین فاکتورها</b>
        <button class="link-btn" data-act="unit.statement" data-id="${u.id}">صورتحساب کامل</button></div>
      ${invoices.length ? `<div class="tbl-wrap"><table class="tbl tbl-compact">
        <thead><tr><th>دوره</th><th>مبلغ</th><th>پرداخت</th><th>وضعیت</th></tr></thead>
        <tbody>${invoices
          .map(
            (i) => `<tr><td>${M.periodLabel(i.period)}</td><td class="num">${M.fmtMoney(i.total)}</td>
            <td class="num">${M.fmtMoney(i.paidAmount)}</td><td>${M.UI.statusBadge('INVOICE_STATUS', i.status)}</td></tr>`
          )
          .join('')}</tbody></table></div>` : '<div class="tiny muted">فاکتوری ثبت نشده است.</div>'}
    </div>
    ${tickets.length ? `<div class="mt16"><div class="label mb8">درخواست‌های این واحد</div>
      <div class="list card">${tickets
        .map(
          (t) => `<div class="list-row clickable" data-act="ticket.open" data-id="${t.id}">
        <div class="lr-main"><div class="lr-title">${M.esc(t.title)}</div><div class="lr-sub">${M.relTime(t.createdAt)}</div></div>
        ${M.UI.statusBadge('TICKET_STATUS', t.status)}</div>`
        )
        .join('')}</div></div>` : ''}
    ${readings.length ? `<div class="mt16"><div class="label mb8">آخرین قرائت کنتور</div>
      <div class="tbl-wrap"><table class="tbl tbl-compact"><thead><tr><th>دوره</th><th>نوع</th><th>مصرف</th><th>مبلغ</th></tr></thead>
      <tbody>${readings
        .map(
          (r) => `<tr><td>${M.periodLabel(r.period)}</td><td>${M.label('METER_TYPES', r.type)}</td>
          <td class="num">${M.fmtNum(r.consumption)}</td><td class="num">${M.fmtMoney(r.amount)}</td></tr>`
        )
        .join('')}</tbody></table></div></div>` : ''}
    <div class="mt16 center">${M.H.qrBox('mahsa://unit/' + b.code + '/' + u.number, 120)}<div class="tiny muted mt4">اسکن برای ورود سریع ساکن</div></div>`;

  M.UI.drawer({
    title: `واحد ${M.fmtNum(u.number)}`,
    subtitle: b.name,
    wide: true,
    body,
    footer: `<button class="btn btn-primary btn-sm" data-act="unit.edit" data-id="${u.id}">${M.icon('edit', 15).__raw} ویرایش</button>
      <button class="btn btn-outline btn-sm" data-act="pay.manual" data-unit="${u.id}">${M.icon('card', 15).__raw} ثبت پرداخت</button>
      <button class="btn btn-outline btn-sm" data-act="unit.statement" data-id="${u.id}">${M.icon('print', 15).__raw} صورتحساب</button>
      <span class="grow"></span>
      <button class="btn btn-ghost btn-sm" data-act="drawer.close">بستن</button>`,
    onMount(el) {
      M.H.renderQrs(el);
    },
  });
}

M.Actions['drawer.close'] = () => {
  const d = document.querySelector('.drawer');
  if (d) {
    const wrap = d.parentElement;
    wrap.querySelector('.drawer-backdrop').click();
  }
};

function unitAccessModal(unitId) {
  const u = M.S.unit(unitId);
  const b = M.S.building(u.buildingId);
  const link = `${location.origin}${location.pathname}#/resident`;
  M.UI.modal({
    title: 'ورود ساکن و QR',
    subtitle: `واحد ${M.fmtNum(u.number)} — ${M.esc(M.H.occupantName(u))}`,
    body: `<div class="center mb16">${M.H.qrBox(link, 150)}</div>
      <div class="panel-soft mb12">
        <div class="row-b"><span class="small muted">کد ساختمان</span><b class="code-pill">${M.toFa(b.code)}</b></div>
        <div class="row-b mt8"><span class="small muted">شماره واحد</span><b>${M.fmtNum(u.number)}</b></div>
        <div class="row-b mt8"><span class="small muted">موبایل ثبت‌شده</span><b class="ltr">${M.toFa(M.H.occupantPhone(u) || '—')}</b></div>
        <div class="row-b mt8"><span class="small muted">کد ورود سریع</span><b class="code-pill">${M.toFa(u.accessCode || '—')}</b></div>
      </div>
      <div class="auth-note">ساکن با باز کردن لینک، وارد کردن کد ساختمان، شماره واحد و موبایل خود، کد یک‌بارمصرف دریافت می‌کند.</div>`,
    footer: `<button class="btn btn-primary btn-sm" data-copy="${M.attr(`سلام، برای ورود به پنل مهسا: کد ساختمان ${b.code} — واحد ${u.number}`)}">${M.icon('copy', 15).__raw} کپی پیام دعوت</button>
      <button class="btn btn-outline btn-sm" data-act="sms.quick" data-unit="${u.id}">${M.icon('sms', 15).__raw} ارسال پیامک</button>`,
    onMount(el) {
      M.H.renderQrs(el);
      M.UI.bindCopy(el);
    },
  });
}

function unitsImportFlow() {
  M.UI.modal({
    title: 'ورود واحدها از CSV',
    subtitle: 'ستون‌ها: شماره,طبقه,متراژ,ضریب,وضعیت,مالک,موبایل‌مالک,مستأجر,موبایل‌مستأجر',
    body: `<div class="upload-zone" id="uz">
        ${M.icon('upload', 24).__raw}
        <div class="uz-title">فایل CSV را انتخاب کنید</div>
        <div class="uz-sub">حداکثر ۲ مگابایت، UTF-8</div>
        <input type="file" accept=".csv,text/csv" id="csvFile" style="display:none"/>
      </div>
      <div class="tiny muted mt12">نمونه:
        <div class="code-pill mt4" style="display:block;white-space:pre-wrap;line-height:1.9">1,1,110,8.5,owner,علی رضایی,09121234567,,</div>
      </div>`,
    footer: `<button class="btn btn-ghost" data-cancel>انصراف</button>`,
    onMount(el, api) {
      const zone = el.querySelector('#uz');
      const input = el.querySelector('#csvFile');
      zone.onclick = () => input.click();
      el.querySelector('[data-cancel]').onclick = () => api.close();
      input.onchange = async () => {
        const file = input.files[0];
        if (!file) return;
        const text = (await file.text()).replace(/^\ufeff/, '');
        const rows = text.split(/\r?\n/).filter((l) => l.trim());
        const b = M.H.b();
        let added = 0;
        M.Store.commit((s) => {
          rows.forEach((line) => {
            const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
            if (!cols[0] || !/^\d+$/.test(M.toEn(cols[0]))) return;
            const number = M.toEn(cols[0]);
            if (s.units.some((x) => x.buildingId === b.id && x.number === number)) return;
            s.units.push({
              id: M.uid('unt'), buildingId: b.id, number,
              floor: Number(M.toEn(cols[1])) || 1, area: Number(M.toEn(cols[2])) || 100,
              coefficient: Number(M.toEn(cols[3])) || 0, rooms: 2, parking: 0, storage: 0,
              occupancy: ['owner', 'tenant', 'empty'].includes(cols[4]) ? cols[4] : 'owner',
              residentsCount: 0, ownerName: cols[5] || '', ownerPhone: M.toEn(cols[6] || ''),
              tenantName: cols[7] || '', tenantPhone: M.toEn(cols[8] || ''),
              accessCode: M.numericCode(6), intercom: '', moveInDate: Date.now(), note: '', userId: null,
            });
            added++;
          });
        });
        api.close();
        M.toast(`${M.fmtNum(added)} واحد اضافه شد.`, added ? 'success' : 'warn');
        M.Router.render();
      };
    },
  });
}

/* ---------------- unit statement ---------------- */
M.Actions['unit.statement'] = (data) => {
  const u = M.S.unit(data.id);
  const b = M.S.building(u.buildingId);
  const statement = M.Accounting.unitStatement(u.id);
  M.Print.show({
    title: `صورتحساب واحد ${M.fmtNum(u.number)}`,
    html: M.Print.statementDoc({ building: b, unit: u, statement }),
  });
  M.Actions['drawer.close']();
};

/* ------------------------------------------------------------------
   billing — issue charges
   ------------------------------------------------------------------ */
const billingState = { period: M.periodOf(), overwrite: false, tab: 'issue' };

M.Pages.billing = function billingPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const period = billingState.period;
  const charges = M.S.charges(b.id);
  const invoices = M.S.invoices(b.id, period);
  const units = M.S.units(b.id);
  const totalInvoiced = M.sum(invoices, (i) => i.total);
  const totalPaid = M.sum(invoices, (i) => i.paidAmount);
  const lines = charges.map((c) => ({ chargeId: c.id, title: c.title, method: c.method, amount: c.defaultAmount }));
  const preview = M.Billing.preview(b.id, M.Store.state._billingDraft || lines);
  const existingCount = invoices.length;

  const tabs = M.UI.tabs(
    [
      { key: 'issue', label: 'صدور شارژ', icon: 'receipt' },
      { key: 'invoices', label: 'فاکتورهای دوره', icon: 'file', count: existingCount },
      { key: 'heads', label: 'سرفصل‌ها', icon: 'sliders', count: charges.length },
    ],
    billingState.tab,
    'data-act="billing.tab" data-key'
  );

  let content = '';
  if (billingState.tab === 'issue') {
    content = `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);align-items:start">
      <div class="card">
        <div class="card-head"><h3>اقلام شارژ ${M.periodLabel(period)}</h3>
          <button class="btn btn-xs btn-outline" data-act="billing.addLine">${M.icon('plus', 12).__raw} قلم</button></div>
        <div class="card-body">
          <div id="billingLines">
            ${(M.Store.state._billingDraft || lines)
              .map(
                (l, i) => `<div class="row g8 mb8" data-line="${i}">
                <input class="input input-sm grow" value="${M.attr(l.title)}" data-line-title placeholder="عنوان قلم"/>
                <select class="select input-sm" style="width:118px" data-line-method>
                  ${[['equal', 'مساوی'], ['area', 'متراژ'], ['coefficient', 'ضریب'], ['fixed', 'ثابت هر واحد']]
                    .map(([v, lab]) => `<option value="${v}" ${l.method === v ? 'selected' : ''}>${lab}</option>`)
                    .join('')}
                </select>
                <input class="input input-sm money-input" style="width:118px" value="${M.fmtNum(l.amount, { latin: true })}" data-line-amount placeholder="مبلغ کل"/>
                <button class="btn btn-icon btn-sm btn-ghost" data-act="billing.removeLine" data-i="${i}">${M.icon('x', 14).__raw}</button>
              </div>`
              )
              .join('')}
          </div>
          <div class="panel-soft mt12 row-b">
            <span class="small muted">جمع کل قابل توزیع</span>
            <b id="lineTotal">${M.fmtToman(M.sum((M.Store.state._billingDraft || lines), (l) => l.amount))}</b>
          </div>
          <div class="grid grid-2 mt12" style="gap:10px">
            <div class="panel-soft center">
              <div class="tiny muted">تعداد واحد</div><b>${M.fmtNum(units.length)}</b>
            </div>
            <div class="panel-soft center">
              <div class="tiny muted">میانگین هر واحد</div><b>${M.fmtToman(units.length ? Math.round(preview.grandTotal / units.length) : 0, { short: false })}</b>
            </div>
          </div>
        </div>
        <div class="card-foot">
          <label class="check mb12"><input type="checkbox" id="overwriteChk" ${billingState.overwrite ? 'checked' : ''}/>
            <span>بازنویسی فاکتورهای موجود این دوره (فقط فاکتورهای بدون پرداخت)</span></label>
          <div class="row g8">
            <button class="btn btn-primary grow" data-act="billing.generate">${M.icon('receipt', 16).__raw} صدور فاکتور برای ${M.fmtNum(units.length)} واحد</button>
            <button class="btn btn-outline" data-act="billing.lateFees" title="اعمال جریمه دیرکرد">${M.icon('alert', 15).__raw}</button>
          </div>
          <div class="tiny muted mt8">${M.icon('info', 12).__raw} پیش‌نمایش زیر بر اساس همین اقلام محاسبه شده است.</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>پیش‌نمایش تقسیم</h3><span class="badge badge-blue">${M.fmtToman(preview.grandTotal)}</span></div>
        <div class="tbl-wrap" style="max-height:420px;overflow:auto">
          <table class="tbl tbl-compact">
            <thead><tr><th>واحد</th><th>ساکن</th><th>متراژ</th><th>ضریب</th><th>مبلغ (تومان)</th></tr></thead>
            <tbody>${preview.rows
              .map(
                (r) => `<tr><td>${M.fmtNum(r.unit.number)}</td><td class="truncate" style="max-width:120px">${M.esc(M.H.occupantName(r.unit))}</td>
              <td class="num">${M.fmtNum(r.unit.area)}</td><td class="num">${M.fmtNum(r.unit.coefficient, { decimals: 1 })}</td>
              <td class="num"><b>${M.fmtMoney(r.total)}</b></td></tr>`
              )
              .join('')}</tbody>
          </table>
        </div>
      </div>
    </div>`;
  } else if (billingState.tab === 'invoices') {
    content = `<div class="card">
      <div class="card-head"><h3>فاکتورهای ${M.periodLabel(period)}</h3>
        <div class="row g6">
          <span class="badge badge-green">${M.fmtNum(invoices.filter((i) => i.status === 'paid').length)} تسویه</span>
          <span class="badge badge-red">${M.fmtNum(invoices.filter((i) => i.status !== 'paid').length)} باز</span>
          <button class="btn btn-xs btn-outline" data-act="billing.exportCsv">${M.icon('download', 12).__raw} CSV</button>
          <button class="btn btn-xs btn-outline" data-act="billing.printAll">${M.icon('print', 12).__raw} چاپ همه</button>
        </div>
      </div>
      ${M.UI.statStrip([
        { label: 'جمع فاکتورها', value: M.fmtToman(totalInvoiced) },
        { label: 'وصول‌شده', value: M.fmtToman(totalPaid), color: 'var(--green)' },
        { label: 'مانده', value: M.fmtToman(totalInvoiced - totalPaid), color: 'var(--danger)' },
        { label: 'وصول', value: M.fmtNum(M.percent(totalPaid, totalInvoiced)) + '٪' },
      ])}
      <div class="tbl-wrap">
        <table class="tbl">
          <thead><tr><th>فاکتور</th><th>واحد</th><th>ساکن</th><th>مبلغ</th><th>پرداخت</th><th>مانده</th><th>مهلت</th><th>وضعیت</th><th></th></tr></thead>
          <tbody>${
            invoices.length
              ? invoices
                  .map((inv) => {
                    const u = M.S.unit(inv.unitId) || {};
                    const left = Math.max(0, inv.total - inv.paidAmount);
                    return `<tr>
                      <td class="tiny mono">${M.esc(inv.number)}</td>
                      <td>${M.fmtNum(u.number || 0)}</td>
                      <td class="truncate" style="max-width:130px">${M.esc(M.H.occupantName(u))}</td>
                      <td class="num">${M.fmtMoney(inv.total)}</td>
                      <td class="num">${M.fmtMoney(inv.paidAmount)}</td>
                      <td class="num">${left > 0 ? `<b style="color:var(--danger)">${M.fmtMoney(left)}</b>` : '—'}</td>
                      <td class="tiny">${M.jDate(inv.dueDate)}</td>
                      <td>${M.UI.statusBadge('INVOICE_STATUS', inv.status)}</td>
                      <td><div class="cell-actions">
                        <button class="btn btn-icon btn-sm btn-ghost" title="چاپ" data-act="invoice.print" data-id="${inv.id}">${M.icon('print', 14).__raw}</button>
                        ${left > 0 ? `<button class="btn btn-icon btn-sm btn-ghost" title="ثبت پرداخت" data-act="invoice.pay" data-id="${inv.id}">${M.icon('card', 14).__raw}</button>` : ''}
                        <button class="btn btn-icon btn-sm btn-ghost" title="باطل" data-act="invoice.void" data-id="${inv.id}">${M.icon('x', 14).__raw}</button>
                      </div></td>
                    </tr>`;
                  })
                  .join('')
              : `<tr><td colspan="9">${M.UI.empty({ icon: 'receipt', title: 'برای این دوره فاکتوری صادر نشده', desc: 'از تب «صدور شارژ» فاکتورها را بسازید.', action: `<button class="btn btn-primary btn-sm" data-act="billing.tab" data-key="issue">صدور شارژ</button>` })}</td></tr>`
          }</tbody>
        </table>
      </div>
    </div>`;
  } else {
    content = `<div class="card">
      <div class="card-head"><h3>سرفصل‌های شارژ</h3>
        <button class="btn btn-sm btn-primary" data-act="charge.new">${M.icon('plus', 14).__raw} سرفصل جدید</button></div>
      <div class="list">${charges
        .map(
          (c) => `<div class="list-row">
          <span class="avatar avatar-sm" style="background:var(--blue-soft);color:var(--blue-deep)">${M.icon('tag', 13).__raw}</span>
          <div class="lr-main"><div class="lr-title">${M.esc(c.title)}</div>
          <div class="lr-sub">تقسیم: ${({ equal: 'مساوی', area: 'بر اساس متراژ', coefficient: 'بر اساس ضریب', fixed: 'ثابت' })[c.method]}</div></div>
          <b>${M.fmtToman(c.defaultAmount)}</b>
          <button class="btn btn-icon btn-sm btn-ghost" data-act="charge.edit" data-id="${c.id}">${M.icon('edit', 14).__raw}</button>
          <button class="btn btn-icon btn-sm btn-ghost" data-act="charge.delete" data-id="${c.id}">${M.icon('trash', 14).__raw}</button>
        </div>`
        )
        .join('')}</div>
      <div class="card-foot tiny muted">سرفصل‌ها قالب‌های ثابت شارژ ماهانه هستند؛ هر ماه می‌توانید مبلغ‌ها را در تب صدور تغییر دهید.</div>
    </div>`;
  }

  return (
    M.View.pageHead({
      title: 'شارژ و صورتحساب',
      subtitle: `${b.name} · روش پیش‌فرض: ${({ equal: 'مساوی', area: 'متراژ', coefficient: 'ضریب شارژ', fixed: 'ثابت' })[b.billingConfig.method]}`,
      icon: 'receipt',
      actions: `${M.H.periodSelect('periodSel', period)}
        <button class="btn btn-outline btn-sm" data-act="billing.settings">${M.icon('sliders', 15).__raw} تنظیمات شارژ</button>`,
    }) +
    tabs +
    content
  );
};

M.Actions['billing.tab'] = (data) => { billingState.tab = data.key; M.Router.render(); };
M.Actions['common.period'] = (data, el) => {
  billingState.period = el.value;
  M.Router.render();
};
M.Actions['billing.addLine'] = () => {
  const draft = M.Store.state._billingDraft || M.S.charges(M.H.b().id).map((c) => ({ chargeId: c.id, title: c.title, method: c.method, amount: c.defaultAmount }));
  draft.push({ chargeId: null, title: 'قلم جدید', method: 'equal', amount: 0 });
  M.Store.state._billingDraft = draft;
  M.Router.render();
};
M.Actions['billing.removeLine'] = (data) => {
  const draft = M.Store.state._billingDraft || [];
  draft.splice(Number(data.i), 1);
  M.Store.state._billingDraft = draft;
  M.Router.render();
};

/* keep draft in sync with inputs */
M.Actions['billing.syncDraft'] = () => {
  const rows = M.$$('#billingLines [data-line]');
  if (!rows.length) return;
  const draft = rows.map((row) => ({
    chargeId: null,
    title: row.querySelector('[data-line-title]').value,
    method: row.querySelector('[data-line-method]').value,
    amount: M.parseMoney(row.querySelector('[data-line-amount]').value),
  }));
  M.Store.state._billingDraft = draft;
};

M.Actions['billing.generate'] = async () => {
  M.Actions['billing.syncDraft']();
  const b = M.H.b();
  const draft = M.Store.state._billingDraft || M.S.charges(b.id).map((c) => ({ chargeId: c.id, title: c.title, method: c.method, amount: c.defaultAmount }));
  const total = M.sum(draft, (l) => l.amount);
  if (!total) return M.toast('مبلغ اقلام صفر است.', 'error');
  const period = billingState.period;
  const existing = M.S.invoices(b.id, period).length;
  const ok = await M.UI.confirm({
    title: 'صدور فاکتور شارژ',
    message: `برای ${M.fmtNum(M.S.units(b.id).length)} واحد در دوره ${M.periodLabel(period)} فاکتور صادر شود؟${
      existing ? ` (${M.fmtNum(existing)} فاکتور موجود است و بر اساس تنظیم بازنویسی رفتار می‌شود)` : ''
    }`,
    confirmText: 'صدور فاکتور',
  });
  if (!ok) return;
  const res = M.Billing.generate({ buildingId: b.id, period, lines: draft, overwrite: billingState.overwrite });
  if (!res.ok) return M.toast(res.error, 'error');
  M.Store.state._billingDraft = null;
  M.toast(`${M.fmtNum(res.created)} فاکتور صادر شد${res.skipped ? `، ${M.fmtNum(res.skipped)} مورد رد شد` : ''}.`, 'success', 4200);
  billingState.tab = 'invoices';
  M.Router.render();
};

M.Actions['billing.lateFees'] = async () => {
  const b = M.H.b();
  const rate = b.billingConfig.penaltyRate || 2;
  const ok = await M.UI.confirm({
    title: 'اعمال جریمه دیرکرد',
    message: `برای فاکتورهای معوق، جریمه ${M.fmtNum(rate)}٪ مبلغ باقی‌مانده اعمال شود؟`,
    confirmText: 'اعمال',
  });
  if (!ok) return;
  const res = M.Billing.applyLateFees(b.id, rate, b.billingConfig.graceDays || 0);
  M.toast(res.count ? `${M.fmtNum(res.count)} فاکتور جریمه شد (${M.fmtToman(res.total)}).` : 'فاکتور معوقی یافت نشد.', res.count ? 'success' : 'info');
  M.Router.render();
};

M.Actions['billing.exportCsv'] = () => M.Export.invoicesCsv(M.H.b().id, billingState.period);

M.Actions['billing.printAll'] = () => {
  const b = M.H.b();
  const invoices = M.S.invoices(b.id, billingState.period);
  if (!invoices.length) return M.toast('فاکتوری برای چاپ نیست.', 'warn');
  M.UI.modal({
    title: 'چاپ گروهی فاکتورها',
    body: `<p class="small muted mb12">${M.fmtNum(invoices.length)} فاکتور در یک سند چاپ می‌شود. برای هر واحد صفحه جدا در نظر گرفته می‌شود.</p>
      <label class="check"><input type="checkbox" id="onlyPaid"><span>فقط فاکتورهای پرداخت‌نشده</span></label>`,
    footer: `<button class="btn btn-primary" data-do>${M.icon('print', 15).__raw} ساخت سند</button>`,
    onMount(el, api) {
      el.querySelector('[data-do]').onclick = () => {
        const onlyUnpaid = el.querySelector('#onlyPaid').checked;
        const list = onlyUnpaid ? invoices.filter((i) => i.status !== 'paid') : invoices;
        api.close();
        const html = list
          .map((inv) => {
            const unit = M.S.unit(inv.unitId);
            return `<div style="page-break-after:always">${M.Print.invoiceDoc(inv, { building: b, unit })}</div>`;
          })
          .join('');
        M.Print.show({ title: 'فاکتورهای شارژ', html });
      };
    },
  });
};

M.Actions['invoice.print'] = (data) => {
  const inv = M.S.invoice(data.id);
  const b = M.S.building(inv.buildingId);
  M.Print.show({
    title: 'صورتحساب شارژ',
    html: M.Print.invoiceDoc(inv, { building: b, unit: M.S.unit(inv.unitId) }),
  });
};

M.Actions['invoice.void'] = async (data) => {
  const ok = await M.UI.confirm({ title: 'باطل کردن فاکتور', message: 'این فاکتور باطل شود؟ این عمل در گزارش فعالیت ثبت می‌شود.', danger: true, confirmText: 'باطل کن' });
  if (!ok) return;
  M.Billing.voidInvoice(data.id, 'ابطال توسط مدیر');
  M.toast('فاکتور باطل شد.', 'success');
  M.Router.render();
};

M.Actions['invoice.pay'] = (data) => payFlow(data.id);

M.Actions['billing.settings'] = () => {
  const b = M.H.b();
  M.UI.modal({
    title: 'تنظیمات شارژ',
    body: `<form>
      ${M.UI.field({ label: 'روش پیش‌فرض تقسیم', name: 'method', type: 'select', value: b.billingConfig.method, options: [
        { value: 'equal', label: 'مساوی بین واحدها' },
        { value: 'area', label: 'بر اساس متراژ' },
        { value: 'coefficient', label: 'بر اساس ضریب شارژ' },
      ] })}
      ${M.UI.field({ label: 'روز سررسید هر ماه', name: 'dueDay', type: 'number', value: b.billingConfig.dueDay })}
      ${M.UI.field({ label: 'مهلت تنفس (روز)', name: 'graceDays', type: 'number', value: b.billingConfig.graceDays })}
      ${M.UI.field({ label: 'درصد جریمه دیرکرد', name: 'penaltyRate', type: 'number', value: b.billingConfig.penaltyRate, attrs: 'step="0.1"', hint: 'برای فاکتورهای معوق اعمال می‌شود.' })}
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ذخیره</button>`,
    onMount(el, api) {
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        M.Store.commit((s) => {
          const t = s.buildings.find((x) => x.id === b.id);
          t.billingConfig = {
            ...t.billingConfig,
            method: v.method,
            dueDay: Number(v.dueDay) || 10,
            graceDays: Number(v.graceDays) || 0,
            penaltyRate: Number(v.penaltyRate) || 0,
          };
        });
        api.close();
        M.toast('تنظیمات شارژ ذخیره شد.', 'success');
        M.Router.render();
      };
    },
  });
};

M.Actions['charge.new'] = () => chargeForm(null);
M.Actions['charge.edit'] = (data) => chargeForm(data.id);

function chargeForm(id) {
  const b = M.H.b();
  const c = id ? M.Store.state.charges.find((x) => x.id === id) : null;
  M.UI.modal({
    title: c ? 'ویرایش سرفصل' : 'سرفصل جدید',
    body: `<form>
      ${M.UI.field({ label: 'عنوان', name: 'title', value: c ? c.title : '', required: true, placeholder: 'مثلاً شارژ ماهیانه' })}
      ${M.UI.field({ label: 'روش تقسیم', name: 'method', type: 'select', value: c ? c.method : 'equal', options: [
        { value: 'equal', label: 'مساوی بین واحدها' },
        { value: 'area', label: 'بر اساس متراژ' },
        { value: 'coefficient', label: 'بر اساس ضریب شارژ' },
        { value: 'fixed', label: 'مبلغ ثابت برای هر واحد' },
      ] })}
      ${M.UI.field({ label: 'مبلغ پیش‌فرض (تومان)', name: 'amount', type: 'money', value: c ? c.defaultAmount : 0 })}
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ذخیره</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.title) return M.toast('عنوان الزامی است.', 'error');
        M.Store.commit((s) => {
          if (c) {
            const t = s.charges.find((x) => x.id === id);
            t.title = v.title;
            t.method = v.method;
            t.defaultAmount = v.amount;
          } else {
            s.charges.push({ id: M.uid('chg'), buildingId: b.id, title: v.title, method: v.method, defaultAmount: v.amount, active: true, order: s.charges.length });
          }
        });
        api.close();
        M.toast('ذخیره شد.', 'success');
        M.Router.render();
      };
    },
  });
}

M.Actions['charge.delete'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'این سرفصل حذف شود؟ فاکتورهای قبلی تغییری نمی‌کنند.', danger: true });
  if (!ok) return;
  M.Store.commit((s) => { s.charges = s.charges.filter((c) => c.id !== data.id); });
  M.Router.render();
};

/* ------------------------------------------------------------------
   payments
   ------------------------------------------------------------------ */
const payState = { q: '', status: 'all', method: 'all', page: 1 };

M.Pages.payments = function paymentsPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const stats = M.Pay.stats(b.id);
  const all = M.S.payments(b.id).sort((x, y) => y.createdAt - x.createdAt);
  const list = all.filter((p) => {
    const u = M.S.unit(p.unitId) || {};
    const hit = M.search(M.H.occupantName(u), payState.q) || M.search(u.number, payState.q) || M.search(p.refId, payState.q);
    const st = payState.status === 'all' || p.status === payState.status;
    const mt = payState.method === 'all' || p.method === payState.method;
    return hit && st && mt;
  });
  const perPage = 15;
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const page = Math.min(payState.page, pages);
  const visible = list.slice((page - 1) * perPage, page * perPage);
  const debtors = M.Billing.debtors(b.id);

  return (
    M.View.pageHead({
      title: 'پرداخت‌ها',
      subtitle: `${M.fmtNum(all.length)} تراکنش · ${M.fmtNum(stats.pending.length)} در انتظار تأیید`,
      icon: 'card',
      actions: `<button class="btn btn-outline btn-sm" data-act="payments.export">${M.icon('download', 15).__raw} خروجی</button>
        <button class="btn btn-primary btn-sm" data-act="pay.manual">${M.icon('plus', 15).__raw} ثبت پرداخت دستی</button>`,
    }) +
    `<div class="kpi-grid">
      ${M.UI.kpi({ label: 'جمع وصول‌شده', value: M.fmtMoney(stats.totalConfirmed), icon: 'trending', tone: 'green', sub: `${M.fmtNum(stats.confirmed.length)} تراکنش تأییدشده` })}
      ${M.UI.kpi({ label: 'در انتظار تأیید', value: M.fmtMoney(stats.totalPending), icon: 'clock', tone: 'amber', sub: `${M.fmtNum(stats.pending.length)} تراکنش` })}
      ${M.UI.kpi({ label: 'بدهی کل', value: M.fmtMoney(M.Money.totalDebt(b.id)), icon: 'wallet', tone: 'red', sub: `${M.fmtNum(debtors.length)} واحد بدهکار` })}
      ${M.UI.kpi({ label: 'میانگین پرداخت', value: M.fmtMoney(stats.confirmed.length ? Math.round(stats.totalConfirmed / stats.confirmed.length) : 0), icon: 'activity', sub: 'به ازای هر تراکنش' })}
    </div>
    <div class="filters">
      ${M.View.searchBox({ placeholder: 'جستجوی واحد، ساکن یا کد پیگیری…', value: payState.q, id: 'payQ' })}
      <select class="select" data-act="payments.filter" data-key="status">
        <option value="all">همه وضعیت‌ها</option>
        ${Object.entries(M.C.PAY_STATUS).map(([k, v]) => `<option value="${k}" ${payState.status === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select>
      <select class="select" data-act="payments.filter" data-key="method">
        <option value="all">همه روش‌ها</option>
        ${Object.entries(M.C.PAY_METHODS).map(([k, v]) => `<option value="${k}" ${payState.method === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select>
    </div>
    <div class="grid" style="grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);align-items:start">
      <div class="card">
        <div class="card-head"><h3>تراکنش‌ها</h3></div>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>واحد / ساکن</th><th>مبلغ</th><th>روش</th><th>تاریخ</th><th>وضعیت</th><th>کد پیگیری</th><th></th></tr></thead>
          <tbody>${
            visible.length
              ? visible
                  .map((p) => {
                    const u = M.S.unit(p.unitId) || {};
                    return `<tr>
                    <td><div style="font-weight:700">واحد ${M.fmtNum(u.number || 0)}</div><div class="tiny muted">${M.esc(M.H.occupantName(u))}</div></td>
                    <td class="num"><b>${M.fmtMoney(p.amount)}</b></td>
                    <td>${M.UI.badge(M.label('PAY_METHODS', p.method), 'neutral', { icon: M.C.PAY_METHODS[p.method].icon })}</td>
                    <td class="tiny">${M.jDate(p.createdAt)}<div class="muted">${M.jTime(p.createdAt)}</div></td>
                    <td>${M.UI.statusBadge('PAY_STATUS', p.status)}</td>
                    <td class="tiny ltr">${M.esc(p.refId || '—')}</td>
                    <td><div class="cell-actions">
                      ${p.status === 'pending' ? `<button class="btn btn-xs btn-green" data-act="pay.confirm" data-id="${p.id}">تأیید</button>
                        <button class="btn btn-xs btn-danger" data-act="pay.reject" data-id="${p.id}">رد</button>` : ''}
                      ${p.status === 'confirmed' ? `<button class="btn btn-icon btn-sm btn-ghost" title="برگشت" data-act="pay.refund" data-id="${p.id}">${M.icon('repeat', 14).__raw}</button>` : ''}
                      ${p.receiptFileId ? `<button class="btn btn-icon btn-sm btn-ghost" title="رسید" data-act="pay.receipt" data-id="${p.id}">${M.icon('receipt', 14).__raw}</button>` : ''}
                    </div></td>
                  </tr>`;
                  })
                  .join('')
              : `<tr><td colspan="7">${M.UI.empty({ icon: 'card', title: 'تراکنشی مطابق فیلتر پیدا نشد' })}</td></tr>`
          }</tbody>
        </table></div>
        ${M.UI.pagination({ page, pages, total: list.length })}
      </div>
      <div class="col g16">
        <div class="card">
          <div class="card-head"><h3>بدهکاران</h3></div>
          <div class="list" style="max-height:320px;overflow:auto">
            ${debtors.length
              ? debtors
                  .map(
                    (d) => `<div class="list-row">
                  <div class="lr-main"><div class="lr-title">واحد ${M.fmtNum(d.unit.number)}</div>
                  <div class="lr-sub">${M.esc(M.H.occupantName(d.unit))}</div></div>
                  <div class="lr-side"><b style="color:var(--danger);font-size:12.5px">${M.fmtMoney(d.debt)}</b>
                  <button class="btn btn-xs btn-soft" data-act="pay.manual" data-unit="${d.unit.id}">پرداخت</button></div>
                </div>`
                  )
                  .join('')
              : M.UI.empty({ icon: 'checkCircle', title: 'بدهکاری نیست' })}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>توزیع روش پرداخت</h3></div>
          <div class="card-body">
            ${M.Chart.donut({
              size: 140,
              thickness: 15,
              centerValue: M.fmtNum(all.length),
              centerLabel: 'تراکنش',
              data: Object.keys(M.C.PAY_METHODS)
                .map((k, i) => ({
                  label: M.C.PAY_METHODS[k].label,
                  value: all.filter((p) => p.method === k).length,
                  color: ['var(--blue)', 'var(--green)', 'var(--amber)', 'var(--violet)'][i],
                }))
                .filter((d) => d.value > 0),
            })}
          </div>
        </div>
      </div>
    </div>`
  );
};

M.Actions['payments.filter'] = (data, el) => { payState[data.key] = el.value; payState.page = 1; M.Router.render(); };
M.Actions['payments.export'] = () => {
  const b = M.H.b();
  const rows = M.S.payments(b.id).map((p) => {
    const u = M.S.unit(p.unitId) || {};
    return [M.jDate(p.createdAt), u.number || '', M.H.occupantName(u), p.amount, M.label('PAY_METHODS', p.method), M.label('PAY_STATUS', p.status), p.refId || ''];
  });
  M.Export.csv(`payments-${M.periodOf()}.csv`, ['تاریخ', 'واحد', 'ساکن', 'مبلغ', 'روش', 'وضعیت', 'کد پیگیری'], rows);
};

M.Actions['pay.confirm'] = (data) => {
  const res = M.Pay.confirm(data.id);
  if (!res.ok) return M.toast(res.error, 'error');
  M.toast('پرداخت تأیید شد.', 'success');
  M.Router.render();
};

M.Actions['pay.reject'] = async (data) => {
  const ok = await M.UI.confirm({ title: 'رد پرداخت', message: 'این پرداخت رد شود؟', danger: true, confirmText: 'رد کن' });
  if (!ok) return;
  M.Pay.reject(data.id, 'رد توسط مدیر');
  M.toast('پرداخت رد شد.', 'info');
  M.Router.render();
};

M.Actions['pay.refund'] = async (data) => {
  const reason = await new Promise((resolve) => {
    M.UI.modal({
      title: 'برگشت پرداخت',
      body: `${M.UI.field({ label: 'دلیل برگشت', name: 'reason', placeholder: 'مثلاً واریز تکراری', required: true })}
        <div class="auth-note">${M.icon('alert', 14).__raw} با برگشت، مانده فاکتور دوباره افزایش پیدا می‌کند.</div>`,
      footer: `<button class="btn btn-danger" data-ok>ثبت برگشت</button><button class="btn btn-ghost" data-no>انصراف</button>`,
      onMount(el, api) {
        el.querySelector('[data-ok]').onclick = () => { const v = M.UI.formValues(el); if (!v.reason) return M.toast('دلیل را وارد کنید.', 'error'); api.close(); resolve(v.reason); };
        el.querySelector('[data-no]').onclick = () => { api.close(); resolve(null); };
      },
    });
  });
  if (!reason) return;
  const res = M.Pay.refund(data.id, reason);
  if (!res.ok) return M.toast(res.error, 'error');
  M.toast('پرداخت برگشت داده شد.', 'success');
  M.Router.render();
};

M.Actions['pay.receipt'] = (data) => {
  const p = M.Store.state.payments.find((x) => x.id === data.id);
  const src = p && p.receiptFileId ? M.Files.get(p.receiptFileId) : null;
  M.UI.modal({
    title: 'رسید پرداخت',
    body: src
      ? `<img src="${src}" style="width:100%;border-radius:10px;border:1px solid var(--line)"/>`
      : M.UI.empty({ icon: 'receipt', title: 'رسیدی بارگذاری نشده' }),
    footer: src ? `<a class="btn btn-outline btn-sm" download="receipt.png" href="${src}">${M.icon('download', 15).__raw} دانلود</a>` : '',
  });
};

M.Actions['pay.manual'] = (data = {}) => manualPayFlow(data.unit || null);

function manualPayFlow(preselectUnit) {
  const b = M.H.b();
  const units = M.S.units(b.id);
  const unitId = preselectUnit || (units[0] || {}).id;
  const unitInvoices = () => M.S.invoices(b.id).filter((i) => i.unitId === el.querySelector('[name="unit"]').value && i.status !== 'paid');
  const el = null;
  M.UI.modal({
    title: 'ثبت پرداخت دستی',
    subtitle: 'نقدی، کارت‌خوان یا رسید بانکی',
    body: `<form id="manualPay">
      ${M.UI.field({ label: 'واحد', name: 'unit', type: 'select', value: unitId, options: units.map((u) => ({ value: u.id, label: `واحد ${u.number} — ${M.H.occupantName(u)}` })) })}
      <div id="invWrap"></div>
      ${M.UI.field({ label: 'مبلغ (تومان)', name: 'amount', type: 'money', placeholder: 'مبلغ را وارد کنید' })}
      ${M.UI.field({ label: 'روش', name: 'method', type: 'select', value: 'cash', options: Object.entries(M.C.PAY_METHODS).filter(([k]) => k !== 'gateway').map(([k, v]) => ({ value: k, label: v.label })) })}
      ${M.UI.field({ label: 'توضیح', name: 'note', placeholder: 'مثلاً واریز به حساب صندوق' })}
      <div class="upload-zone" id="receiptZone" style="padding:14px">
        ${M.icon('paperclip', 18).__raw}<div class="uz-title">بارگذاری رسید (اختیاری)</div>
        <input type="file" accept="image/*" id="receiptFile" style="display:none"/>
      </div>
    </form>`,
    footer: `<button class="btn btn-primary" data-save>${M.icon('check', 15).__raw} ثبت و تأیید</button>
      <button class="btn btn-ghost" data-cancel>انصراف</button>`,
    onMount(modalEl, api) {
      M.UI.bindMoneyInputs(modalEl);
      const unitSel = modalEl.querySelector('[name="unit"]');
      const invWrap = modalEl.querySelector('#invWrap');
      let chosenInvoice = null;
      function renderInvoices() {
        const list = M.S.invoices(b.id).filter((i) => i.unitId === unitSel.value && i.status !== 'paid');
        invWrap.innerHTML = list.length
          ? `<div class="field"><label>فاکتور (اختیاری)</label><select class="select" name="invoice">
              <option value="">بدون فاکتور مشخص — به صندوق</option>
              ${list.map((i) => `<option value="${i.id}">${M.periodLabel(i.period)} — مانده ${M.fmtMoney(i.total - i.paidAmount)}</option>`).join('')}
            </select></div>`
          : `<div class="panel-soft tiny muted mb12">برای این واحد فاکتور پرداخت‌نشده‌ای نیست؛ پرداخت به‌عنوان واریز صندوق ثبت می‌شود.</div>`;
      }
      renderInvoices();
      unitSel.onchange = renderInvoices;
      const zone = modalEl.querySelector('#receiptZone');
      const file = modalEl.querySelector('#receiptFile');
      let receipt = null;
      zone.onclick = () => file.click();
      file.onchange = async () => {
        if (!file.files[0]) return;
        receipt = await M.Files.fromFile(file.files[0], 3);
        if (receipt) zone.innerHTML = `${M.icon('checkCircle', 18).__raw}<div class="uz-title">${M.esc(receipt.name)}</div><div class="uz-sub">${M.fmtBytes(receipt.size)}</div>`;
      };
      modalEl.querySelector('[data-cancel]').onclick = () => api.close();
      modalEl.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(modalEl);
        const amount = Number(v.amount) || 0;
        if (amount <= 0) return M.toast('مبلغ را وارد کنید.', 'error');
        const invoiceId = v.invoice || null;
        if (invoiceId) {
          const res = M.Pay.request({ invoiceId, amount, method: v.method, description: v.note || 'پرداخت دستی' });
          if (!res.ok) return M.toast(res.error, 'error');
          if (receipt) M.Store.commit((s) => {
            const p = s.payments.find((x) => x.id === res.payment.id);
            if (p) { p.receiptFileId = receipt.id; p.receiptMeta = receipt; }
          });
          M.Pay.confirm(res.payment.id);
        } else {
          const p = M.Pay.request({ invoiceId: null, amount, method: v.method, description: v.note || 'واریز صندوق' });
          // no invoice → record as confirmed fund income directly
          M.Store.commit((s) => {
            s.payments.push({
              id: M.uid('pay'), buildingId: b.id, invoiceId: null, unitId: unitSel.value, userId: null,
              amount, method: v.method, status: 'confirmed', refId: String(100000000 + Math.floor(Math.random() * 8e8)),
              description: v.note || 'واریز صندوق', createdAt: Date.now(), confirmedAt: Date.now(),
              confirmedBy: (M.Auth.session() || {}).userId, receiptFileId: receipt ? receipt.id : null,
            });
          });
        }
        api.close();
        M.toast('پرداخت ثبت و تأیید شد.', 'success');
        M.Router.render();
      };
    },
  });
}

function payFlow(invoiceId) {
  const inv = M.S.invoice(invoiceId);
  const left = Math.max(0, inv.total - inv.paidAmount);
  M.UI.modal({
    title: 'پرداخت شارژ',
    subtitle: `${M.periodLabel(inv.period)} — واحد ${(M.S.unit(inv.unitId) || {}).number}`,
    body: `<div class="panel-soft mb16">
        <div class="row-b"><span class="muted small">مبلغ فاکتور</span><b>${M.fmtToman(inv.total)}</b></div>
        <div class="row-b mt4"><span class="muted small">پرداخت‌شده</span><b>${M.fmtToman(inv.paidAmount)}</b></div>
        <div class="row-b mt4"><span class="muted small">مانده</span><b style="color:var(--danger)">${M.fmtToman(left)}</b></div>
      </div>
      ${M.UI.field({ label: 'مبلغ پرداخت (تومان)', name: 'amount', type: 'money', value: left, hint: 'می‌توانید بخشی از مبلغ را پرداخت کنید.' })}
      ${M.UI.field({ label: 'روش پرداخت', name: 'method', type: 'select', value: 'gateway', options: Object.entries(M.C.PAY_METHODS).map(([k, v]) => ({ value: k, label: v.label })) })}`,
    footer: `<button class="btn btn-primary grow" data-go>${M.icon('card', 15).__raw} ادامه</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-go]').onclick = async () => {
        const v = M.UI.formValues(el);
        const amount = Number(v.amount) || 0;
        if (amount <= 0 || amount > left) return M.toast('مبلغ معتبر نیست.', 'error');
        if (v.method === 'gateway') {
          const res = M.Pay.request({ invoiceId, amount, method: 'gateway' });
          if (!res.ok) return M.toast(res.error, 'error');
          api.close();
          const ok = await M.Gateway.open({ amount, title: 'پرداخت شارژ ساختمان', subtitle: `${M.periodLabel(inv.period)}` });
          if (ok) {
            M.Pay.verify(res.payment.id);
            M.toast('پرداخت با موفقیت انجام شد ✅', 'success', 4000);
          } else {
            M.Pay.verify(res.payment.id, { success: false });
            M.toast('پرداخت لغو شد.', 'warn');
          }
          M.Router.render();
        } else {
          const res = M.Pay.manual({ invoiceId, amount, method: v.method, note: 'ثبت توسط مدیر' });
          if (!res.ok) return M.toast(res.error, 'error');
          api.close();
          M.toast('پرداخت ثبت شد.', 'success');
          M.Router.render();
        }
      };
    },
  });
}

M.Actions['pay.manual.fromInvoice'] = (data) => payFlowInvoiceManual(data.id);
function payFlowInvoiceManual(id) {
  payFlow(id);
}
