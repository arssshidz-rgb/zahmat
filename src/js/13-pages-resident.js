/* ============================================================
   مهسا · Pages: resident portal
   ============================================================ */

const resState = { tab: 'all' };

M.Pages.resHome = function residentHome() {
  const me = M.Auth.currentUser();
  const ov = M.Reports.residentOverview(me.id);
  if (!ov || !ov.unit) {
    return M.View.pageHead({ title: 'خانه', icon: 'home' }) + `<div class="card card-pad">${M.UI.empty({
      icon: 'home', title: 'واحدی به حساب شما متصل نیست',
      desc: 'برای اتصال، با مدیر ساختمان هماهنگ کنید.',
    })}</div>`;
  }
  const b = ov.building;
  const unit = ov.unit;
  const unpaid = ov.invoices.filter((i) => ['unpaid', 'partial'].includes(i.status));
  const openTickets = ov.tickets.filter((t) => !['closed', 'resolved'].includes(t.status));
  const openPolls = b && M.Perm.feature('polls').allowed ? M.S.polls(b.id).filter((p) => M.Vote.isOpen(p)) : [];
  const lastPayment = M.S.paymentsOfUnit(unit.id).filter((p) => p.status === 'confirmed').sort((x, y) => y.createdAt - x.createdAt)[0];

  return (
    M.View.pageHead({
      title: `سلام ${me.name.split(' ')[0]} 👋`,
      subtitle: `واحد ${M.fmtNum(unit.number)} · ${b.name}`,
      icon: null,
      actions: `<button class="btn btn-outline btn-sm" data-act="nav.go" data-route="me/tickets">${M.icon('plus', 15).__raw} ثبت خرابی</button>`,
    }) +
    `<div class="kpi-grid">
      ${M.UI.kpi({
        label: 'بدهی شارژ', value: M.fmtMoney(ov.debt), icon: 'receipt',
        tone: ov.debt > 0 ? 'red' : 'green',
        sub: unpaid.length ? `${M.fmtNum(unpaid.length)} فاکتور پرداخت‌نشده` : 'تسویه کامل ✅',
      })}
      ${M.UI.kpi({
        label: 'نزدیک‌ترین سررسید', value: ov.nextInvoice ? M.jDate(ov.nextInvoice.dueDate) : '—', icon: 'clock', tone: 'amber',
        sub: ov.nextInvoice ? M.countdown(ov.nextInvoice.dueDate) : 'فاکتور بازی نیست',
      })}
      ${M.UI.kpi({ label: 'درخواست‌های باز', value: M.fmtNum(openTickets.length), icon: 'ticket', tone: openTickets.length ? 'amber' : 'green', sub: `${M.fmtNum(ov.tickets.length)} درخواست کل` })}
      ${M.UI.kpi({ label: 'آخرین پرداخت', value: lastPayment ? M.fmtMoney(lastPayment.amount) : '—', icon: 'card', tone: 'teal', sub: lastPayment ? M.jDate(lastPayment.createdAt) : 'پرداختی ثبت نشده' })}
    </div>

    <div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);align-items:start">
      <div class="col g16">
        ${ov.nextInvoice ? `<div class="card" style="border-right:3px solid var(--amber)">
          <div class="card-body">
            <div class="row-b mb12">
              <div>
                <div class="tiny muted">شارژ ${M.periodLabel(ov.nextInvoice.period)}</div>
                <div style="font-size:24px;font-weight:900;letter-spacing:-1px">${M.fmtToman(ov.nextInvoice.total)}</div>
                <div class="tiny muted mt4">مهلت: ${M.jDate(ov.nextInvoice.dueDate)} — ${M.countdown(ov.nextInvoice.dueDate)}</div>
              </div>
              <button class="btn btn-primary" data-act="res.pay" data-id="${ov.nextInvoice.id}">${M.icon('card', 16).__raw} پرداخت شارژ</button>
            </div>
            <div class="tbl-wrap"><table class="tbl tbl-compact">
              <thead><tr><th>قلم</th><th>مبلغ</th></tr></thead>
              <tbody>${ov.nextInvoice.items
                .map((i) => `<tr><td>${M.esc(i.title)}</td><td class="num">${M.fmtMoney(i.amount)}</td></tr>`)
                .join('')}
                ${ov.nextInvoice.penalty ? `<tr><td style="color:var(--danger)">جریمه تأخیر</td><td class="num" style="color:var(--danger)">${M.fmtMoney(ov.nextInvoice.penalty)}</td></tr>` : ''}
              </tbody></table></div>
          </div>
        </div>` : `<div class="card card-pad">${M.UI.empty({ icon: 'checkCircle', title: 'شما تسویه هستید', desc: 'همه فاکتورهای شما پرداخت شده است.' })}</div>`}

        <div class="card">
          <div class="card-head"><h3>اطلاعیه‌های ساختمان</h3><button class="link-btn" data-act="nav.go" data-route="me/announcements">همه</button></div>
          <div class="list">${ov.announcements.length
            ? ov.announcements.map((a) => `<div class="list-row clickable" data-act="res.ann" data-id="${a.id}">
                <span class="avatar avatar-sm" style="background:var(--violet-soft);color:var(--violet)">${M.icon('megaphone', 13).__raw}</span>
                <div class="lr-main"><div class="lr-title">${M.esc(a.title)}</div><div class="lr-sub">${M.relTime(a.publishAt)}</div></div>
                ${a.pinned ? M.icon('star', 14).__raw : ''}
              </div>`).join('')
            : M.UI.empty({ icon: 'megaphone', title: 'اطلاعیه‌ای نیست' })}</div>
        </div>

        ${openPolls.length ? `<div class="card">
          <div class="card-head"><h3>درخواست رأی شما</h3><span class="badge badge-blue">${M.fmtNum(openPolls.length)}</span></div>
          <div class="list">${openPolls.map((p) => {
            const voted = p.votes.some((v) => v.userId === me.id);
            return `<div class="list-row clickable" data-act="nav.go" data-route="me/polls">
              <span class="avatar avatar-sm" style="background:var(--blue-soft);color:var(--blue-deep)">${M.icon('vote', 13).__raw}</span>
              <div class="lr-main"><div class="lr-title">${M.esc(p.title)}</div><div class="lr-sub">تا ${M.jDate(p.closesAt)}</div></div>
              ${voted ? M.UI.badge('رأی داده‌اید', 'green') : M.UI.badge('در انتظار رأی', 'amber')}
            </div>`;
          }).join('')}</div>
        </div>` : ''}
      </div>

      <div class="col g16">
        <div class="card">
          <div class="card-head"><h3>دسترسی سریع</h3></div>
          <div class="card-body" style="display:grid;gap:8px">
            <button class="btn btn-outline btn-sm" style="justify-content:flex-start" data-act="nav.go" data-route="me/invoices">${M.icon('receipt', 15).__raw} شارژ و پرداخت</button>
            <button class="btn btn-outline btn-sm" style="justify-content:flex-start" data-act="nav.go" data-route="me/tickets">${M.icon('wrench', 15).__raw} ثبت خرابی</button>
            <button class="btn btn-outline btn-sm" style="justify-content:flex-start" data-act="nav.go" data-route="me/reservations">${M.icon('calendar', 15).__raw} رزرو امکانات</button>
            <button class="btn btn-outline btn-sm" style="justify-content:flex-start" data-act="nav.go" data-route="me/chat">${M.icon('chat', 15).__raw} گفتگوی ساختمان</button>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>وضعیت درخواست‌ها</h3></div>
          <div class="list">${ov.tickets.length
            ? ov.tickets.slice(0, 4).map((t) => `<div class="list-row clickable" data-act="ticket.open" data-id="${t.id}">
                <div class="lr-main"><div class="lr-title">${M.esc(t.title)}</div><div class="lr-sub">${M.relTime(t.createdAt)}</div></div>
                ${M.UI.statusBadge('TICKET_STATUS', t.status)}
              </div>`).join('')
            : `<div class="list-row"><div class="tiny muted">درخواستی ثبت نکرده‌اید.</div></div>`}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>واحد من</h3></div>
          <div class="card-body">
            <div class="row-b small"><span class="muted">متراژ</span><b>${M.fmtNum(unit.area)} متر</b></div>
            <div class="row-b small mt4"><span class="muted">ضریب شارژ</span><b>${M.fmtNum(unit.coefficient, { decimals: 1 })}٪</b></div>
            <div class="row-b small mt4"><span class="muted">نوع سکونت</span><b>${M.label('OCCUPANCY', unit.occupancy)}</b></div>
            <div class="row-b small mt4"><span class="muted">ساختمان</span><b>${M.esc(b.name)}</b></div>
            <div class="mt12">${M.H.qrBox('mahsa://unit/' + b.code + '/' + unit.number, 110)}</div>
          </div>
        </div>
      </div>
    </div>`
  );
};

M.Actions['res.pay'] = (data) => payFlow(data.id);
M.Actions['res.ann'] = (data) => {
  const a = M.Store.state.announcements.find((x) => x.id === data.id);
  const me = M.Auth.currentUser();
  M.Store.commit((s) => {
    const t = s.announcements.find((x) => x.id === data.id);
    if (t && !(t.reads || []).some((r) => r.userId === me.id)) {
      t.reads = [...(t.reads || []), { userId: me.id, at: Date.now() }];
    }
  }, { silent: true });
  M.UI.modal({
    title: a.title,
    subtitle: M.jDateTime(a.publishAt),
    body: `<p style="white-space:pre-wrap;line-height:2">${M.esc(a.body)}</p>`,
  });
};

/* resident invoices */
M.Pages.resInvoices = function residentInvoices() {
  const me = M.Auth.currentUser();
  const unit = M.S.unitOfUser(me.id);
  if (!unit) return `<div class="card card-pad">${M.UI.empty({ icon: 'receipt', title: 'واحدی متصل نیست' })}</div>`;
  const invoices = M.S.invoicesOfUnit(unit.id).sort((a, b) => b.issueDate - a.issueDate);
  const payments = M.S.paymentsOfUnit(unit.id).sort((a, b) => b.createdAt - a.createdAt);
  const debt = M.Money.unitDebt(unit.id);
  const paid = M.Money.unitPaid(unit.id);

  return (
    M.View.pageHead({
      title: 'شارژ و پرداخت',
      subtitle: `واحد ${M.fmtNum(unit.number)} · ${M.fmtNum(invoices.length)} فاکتور`,
      icon: 'receipt',
      actions: `<button class="btn btn-outline btn-sm" data-act="res.statement">${M.icon('print', 15).__raw} صورتحساب</button>`,
    }) +
    `<div class="kpi-grid">
      ${M.UI.kpi({ label: 'مانده بدهی', value: M.fmtMoney(debt), icon: 'wallet', tone: debt > 0 ? 'red' : 'green', sub: debt > 0 ? 'لطفاً پرداخت کنید' : 'تسویه کامل' })}
      ${M.UI.kpi({ label: 'جمع پرداخت‌ها', value: M.fmtMoney(paid), icon: 'trending', tone: 'green' })}
      ${M.UI.kpi({ label: 'تعداد فاکتور', value: M.fmtNum(invoices.length), icon: 'receipt' })}
      ${M.UI.kpi({ label: 'میانگین شارژ', value: M.fmtMoney(invoices.length ? Math.round(M.sum(invoices, (i) => i.total) / invoices.length) : 0), icon: 'activity' })}
    </div>
    <div class="col g12">
      ${invoices
        .map((inv) => {
          const left = Math.max(0, inv.total - inv.paidAmount);
          return `<div class="card">
          <div class="card-body">
            <div class="row-b mb8" style="align-items:flex-start;gap:12px">
              <div>
                <b style="font-size:15px">شارژ ${M.periodLabel(inv.period)}</b>
                <div class="tiny muted mt4">شماره ${M.esc(inv.number)} · صدور ${M.jDate(inv.issueDate)} · مهلت ${M.jDate(inv.dueDate)}</div>
              </div>
              ${M.UI.statusBadge('INVOICE_STATUS', inv.status)}
            </div>
            <div class="row-b">
              <div>
                <div style="font-size:20px;font-weight:900">${M.fmtToman(inv.total)}</div>
                ${left > 0 && inv.paidAmount > 0 ? `<div class="tiny" style="color:var(--amber)">پرداخت‌شده: ${M.fmtToman(inv.paidAmount)} — مانده: ${M.fmtToman(left)}</div>` : ''}
              </div>
              <div class="row g6">
                <button class="btn btn-sm btn-outline" data-act="res.invDetails" data-id="${inv.id}">${M.icon('eye', 14).__raw} جزئیات</button>
                ${left > 0 ? `<button class="btn btn-sm btn-primary" data-act="res.pay" data-id="${inv.id}">${M.icon('card', 14).__raw} پرداخت</button>` : ''}
              </div>
            </div>
          </div>
        </div>`;
        })
        .join('') || `<div class="card card-pad">${M.UI.empty({ icon: 'receipt', title: 'فاکتوری ندارید' })}</div>`}
    </div>
    <div class="card mt16">
      <div class="card-head"><h3>تاریخچه پرداخت‌ها</h3></div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>تاریخ</th><th>مبلغ</th><th>روش</th><th>وضعیت</th><th>کد پیگیری</th></tr></thead>
        <tbody>${payments.length
          ? payments.map((p) => `<tr>
              <td class="tiny">${M.jDate(p.createdAt)}</td>
              <td class="num">${M.fmtMoney(p.amount)}</td>
              <td>${M.label('PAY_METHODS', p.method)}</td>
              <td>${M.UI.statusBadge('PAY_STATUS', p.status)}</td>
              <td class="tiny ltr">${M.esc(p.refId || '—')}</td>
            </tr>`).join('')
          : `<tr><td colspan="5"><div class="tiny muted center" style="padding:18px">پرداختی ثبت نشده است.</div></td></tr>`}</tbody>
      </table></div>
    </div>`
  );
};

M.Actions['res.invDetails'] = (data) => {
  const inv = M.S.invoice(data.id);
  const me = M.Auth.currentUser();
  const unit = M.S.unitOfUser(me.id);
  M.UI.modal({
    title: `صورتحساب ${M.periodLabel(inv.period)}`,
    size: 'wide',
    body: `<div class="invoice-doc">
      <div class="inv-head">
        <div><h3>${M.esc(M.S.building(inv.buildingId).name)}</h3><div class="tiny muted">واحد ${M.fmtNum(unit.number)}</div></div>
        <div class="inv-meta"><div>شماره: ${M.esc(inv.number)}</div><div>صدور: ${M.jDate(inv.issueDate)}</div><div>مهلت: ${M.jDate(inv.dueDate)}</div></div>
      </div>
      <table class="inv-table"><thead><tr><th>شرح</th><th>مبلغ (تومان)</th></tr></thead>
        <tbody>${inv.items.map((i) => `<tr><td>${M.esc(i.title)}</td><td class="num">${M.fmtMoney(i.amount)}</td></tr>`).join('')}</tbody>
      </table>
      ${inv.penalty ? `<div class="row-b small" style="color:var(--danger)"><span>جریمه تأخیر</span><b>${M.fmtMoney(inv.penalty)}</b></div>` : ''}
      <div class="inv-total"><span>مبلغ نهایی</span><span>${M.fmtToman(inv.total)}</span></div>
      ${inv.status === 'paid' ? `<div class="center mt12"><span class="inv-stamp">${M.icon('check', 13).__raw} تسویه شده</span></div>` : ''}
    </div>`,
    footer: `<button class="btn btn-outline btn-sm" data-act="invoice.print" data-id="${inv.id}">${M.icon('print', 15).__raw} چاپ</button>
      ${inv.status !== 'paid' ? `<button class="btn btn-primary btn-sm" data-act="res.pay" data-id="${inv.id}">${M.icon('card', 15).__raw} پرداخت</button>` : ''}`,
  });
};

M.Actions['res.statement'] = () => {
  const me = M.Auth.currentUser();
  const unit = M.S.unitOfUser(me.id);
  const b = M.S.building(unit.buildingId);
  M.Print.show({
    title: 'صورتحساب من',
    html: M.Print.statementDoc({ building: b, unit, statement: M.Accounting.unitStatement(unit.id) }),
  });
};

/* resident tickets */
M.Pages.resTickets = function residentTickets() {
  const me = M.Auth.currentUser();
  const unit = M.S.unitOfUser(me.id);
  const all = M.S.tickets(unit.buildingId).filter((t) => t.userId === me.id || t.unitId === unit.id).sort((a, b) => b.createdAt - a.createdAt);
  const allow = M.S.building(unit.buildingId).settings.allowResidentTickets;
  return (
    M.View.pageHead({
      title: 'درخواست و خرابی',
      subtitle: `${M.fmtNum(all.length)} درخواست · واحد ${M.fmtNum(unit.number)}`,
      icon: 'ticket',
      actions: allow ? `<button class="btn btn-primary btn-sm" data-act="res.newTicket">${M.icon('plus', 15).__raw} درخواست جدید</button>` : '',
    }) +
    `<div class="col g12">${all.length
      ? all.map((t) => `<div class="card">
        <div class="card-body">
          <div class="row-b mb8" style="align-items:flex-start;gap:12px">
            <div>
              <div class="row g6"><b style="font-size:14.5px">${M.esc(t.title)}</b>
                ${M.UI.badge(M.C.PRIORITY[t.priority].label, M.C.PRIORITY[t.priority].color)}</div>
              <div class="tiny muted mt4">${M.label('TICKET_CATEGORIES', t.category)} · ${M.relTime(t.createdAt)} · شماره ${M.toFa(t.number)}</div>
            </div>
            ${M.UI.statusBadge('TICKET_STATUS', t.status)}
          </div>
          <p class="small muted" style="line-height:1.9">${M.esc(t.description)}</p>
          ${(t.comments || []).length ? `<div class="panel-soft mt8">
            ${t.comments.slice(-1).map((c) => `<div class="tiny"><b>${M.esc(c.name)}:</b> ${M.esc(c.text)}</div>`).join('')}
          </div>` : ''}
          <div class="row g6 mt12">
            <button class="btn btn-sm btn-outline" data-act="ticket.open" data-id="${t.id}">${M.icon('message', 14).__raw} گفتگو (${M.fmtNum((t.comments || []).length)})</button>
          </div>
        </div>
      </div>`).join('')
      : `<div class="card card-pad">${M.UI.empty({
          icon: 'wrench', title: 'درخواستی ثبت نکرده‌اید',
          desc: 'اگر خرابی یا مشکلی در ساختمان دیدید، همین‌جا گزارش دهید تا سریع پیگیری شود.',
          action: allow ? `<button class="btn btn-primary btn-sm" data-act="res.newTicket">ثبت درخواست</button>` : '',
        })}</div>`}</div>`
  );
};

M.Actions['res.newTicket'] = () => {
  const me = M.Auth.currentUser();
  const unit = M.S.unitOfUser(me.id);
  M.UI.modal({
    title: 'ثبت درخواست / خرابی',
    body: `<form>
      ${M.UI.field({ label: 'عنوان', name: 'title', required: true, placeholder: 'مثلاً نشتی آب زیر سینک' })}
      ${M.UI.field({ label: 'توضیحات', name: 'description', type: 'textarea', rows: 3, required: true, placeholder: 'محل، زمان و توضیح مشکل' })}
      <div class="form-grid">
        ${M.UI.field({ label: 'دسته', name: 'category', type: 'select', options: M.C.TICKET_CATEGORIES.map((c) => ({ value: c.key, label: c.label })) })}
        ${M.UI.field({ label: 'اولویت', name: 'priority', type: 'select', value: 'normal', options: Object.entries(M.C.PRIORITY).map(([k, v]) => ({ value: k, label: v.label })) })}
      </div>
      <div class="upload-zone" id="tUp">${M.icon('image', 18).__raw}<div class="uz-title">افزودن عکس (اختیاری)</div>
        <input type="file" accept="image/*" id="tFile" style="display:none"/></div>
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ارسال درخواست</button><button class="btn btn-ghost" data-cancel>انصراف</button>`,
    onMount(el, api) {
      let attach = null;
      const zone = el.querySelector('#tUp');
      const file = el.querySelector('#tFile');
      zone.onclick = () => file.click();
      file.onchange = async () => {
        const saved = await M.Files.fromFile(file.files[0], 3);
        if (saved) {
          attach = { id: saved.id, name: saved.name };
          zone.innerHTML = `${M.icon('checkCircle', 18).__raw}<div class="uz-title">${M.esc(saved.name)}</div>`;
        }
      };
      el.querySelector('[data-cancel]').onclick = () => api.close();
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.title || !v.description) return M.toast('عنوان و توضیحات الزامی است.', 'error');
        M.Store.commit((s) => {
          const num = 1024 + s.tickets.length;
          const ticket = {
            id: M.uid('tkt'), buildingId: unit.buildingId, number: String(num), unitId: unit.id, userId: me.id,
            title: v.title, description: v.description, category: v.category, priority: v.priority,
            status: 'open', assigneeId: null, attachments: attach ? [attach] : [], comments: [],
            createdAt: Date.now(), updatedAt: Date.now(), resolvedAt: null,
            slaHours: v.priority === 'urgent' ? 4 : v.priority === 'high' ? 24 : 72,
          };
          s.tickets.unshift(ticket);
          const manager = s.users.find((u) => u.role === 'manager' && (u.buildingIds || []).includes(unit.buildingId));
          if (manager) s.notifications.unshift({
            id: M.uid('ntf'), userId: manager.id, buildingId: unit.buildingId, type: 'ticket',
            title: 'درخواست جدید از واحد ' + unit.number, body: v.title, link: 'tickets', read: false, at: Date.now(),
          });
        });
        api.close();
        M.toast('درخواست شما ثبت شد.', 'success');
        M.Router.render();
      };
    },
  });
};

/* resident profile */
M.Pages.resProfile = function resProfile() {
  const me = M.Auth.currentUser();
  const unit = M.S.unitOfUser(me.id);
  const b = unit ? M.S.building(unit.buildingId) : null;
  return (
    M.View.pageHead({ title: 'پروفایل من', icon: 'user', subtitle: b ? b.name : '' }) +
    `<div class="grid grid-2" style="align-items:start">
      <div class="card">
        <div class="card-body">
          <div class="row g12 mb16">
            ${M.UI.avatar(me.name, { size: 'avatar-lg', color: me.avatarColor })}
            <div><div style="font-weight:800">${M.esc(me.name)}</div>
            <div class="small muted ltr">${M.toFa(me.mobile)}</div></div>
          </div>
          <form id="resProfileForm">
            ${M.UI.field({ label: 'نام نمایشی', name: 'name', value: me.name })}
            ${M.UI.field({ label: 'ایمیل', name: 'email', type: 'email', value: me.email || '' })}
          </form>
          <div class="row g8 mt8"><button class="btn btn-primary btn-sm" data-act="settings.saveProfile">ذخیره</button></div>
          <hr class="divider"/>
          <div class="label mb8">تغییر رمز عبور</div>
          <form id="resPwdForm">
            ${M.UI.field({ label: 'رمز فعلی', name: 'old', type: 'password', hint: 'اگر رمزی تعیین نکرده‌اید، خالی بگذارید.' })}
            ${M.UI.field({ label: 'رمز جدید', name: 'new', type: 'password' })}
          </form>
          <button class="btn btn-outline btn-sm" data-act="res.setPassword">تعیین رمز جدید</button>
        </div>
      </div>
      <div class="col g16">
        <div class="card">
          <div class="card-head"><h3>واحد من</h3></div>
          <div class="card-body">
            ${unit ? `
              <div class="row-b small"><span class="muted">شماره واحد</span><b>${M.fmtNum(unit.number)}</b></div>
              <div class="row-b small mt4"><span class="muted">طبقه</span><b>${M.fmtNum(unit.floor)}</b></div>
              <div class="row-b small mt4"><span class="muted">متراژ</span><b>${M.fmtNum(unit.area)} متر</b></div>
              <div class="row-b small mt4"><span class="muted">نوع سکونت</span><b>${me.residencyType === 'tenant' ? 'مستأجر' : 'مالک'}</b></div>
              <div class="row-b small mt4"><span class="muted">ضریب شارژ</span><b>${M.fmtNum(unit.coefficient, { decimals: 1 })}٪</b></div>
            ` : '<div class="tiny muted">واحدی متصل نیست.</div>'}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>اطلاعات تماس ساختمان</h3></div>
          <div class="card-body">
            <div class="row-b small"><span class="muted">مدیر</span><b>${M.esc((M.Store.state.users.find((u) => u.role === 'manager' && (u.buildingIds || []).includes(b.id)) || {}).name || '—')}</b></div>
            <div class="row-b small mt4"><span class="muted">پشتیبانی</span><b class="ltr">${M.toFa(M.Store.state.settings.supportPhone)}</b></div>
            <div class="row-b small mt4"><span class="muted">کد ساختمان</span><b class="code-pill">${M.toFa(b.code)}</b></div>
          </div>
        </div>
      </div>
    </div>`
  );
};

M.Actions['res.setPassword'] = async () => {
  const form = document.getElementById('resPwdForm');
  const v = M.UI.formValues(form);
  const me = M.Auth.currentUser();
  const err = M.validate.password(v.new);
  if (err) return M.toast(err, 'error');
  if (me.passwordHash && v.old === undefined) return M.toast('رمز فعلی را وارد کنید.', 'error');
  if (me.passwordHash) {
    const res = await M.Auth.changePassword(me.id, v.old, v.new);
    if (!res.ok) return M.toast(res.error, 'error');
  } else {
    const salt = M.newSalt();
    const hash = await M.hashPassword(v.new, salt, 120000);
    M.Store.commit((s) => {
      const u = s.users.find((x) => x.id === me.id);
      u.passwordHash = hash;
      u.salt = salt;
      u.iterations = 120000;
    });
  }
  M.toast('رمز عبور تنظیم شد.', 'success');
  form.reset();
};

/* chat / announcements / reservations / polls / documents are shared with the manager shell */
M.Pages.resAnnouncements = function () {
  return M.Pages.announcements();
};
M.Pages.resChat = function () {
  return M.Pages.chat();
};
M.Pages.resReservations = function () {
  return M.Pages.reservations();
};
M.Pages.resPolls = function () {
  return M.Pages.polls();
};
M.Pages.resDocuments = function () {
  return M.Pages.documents();
};
