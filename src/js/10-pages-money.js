/* ============================================================
   مهسا · Pages: expenses, accounting, reports
   ============================================================ */

const expState = { q: '', cat: 'all', page: 1 };

M.Pages.expenses = function expensesPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const all = M.S.expenses(b.id).sort((x, y) => y.date - x.date);
  const period = M.periodOf();
  const from = M.periodStart(period).getTime();
  const to = M.periodEnd(period).getTime() + 86399999;
  const monthTotal = M.Money.expenseTotal(b.id, from, to);
  const byCat = M.Accounting.byCategory(b.id);
  const list = all.filter((e) => {
    const hit = M.search(e.title, expState.q) || M.search(e.payee, expState.q) || M.search(e.refNo, expState.q);
    const cat = expState.cat === 'all' || e.category === expState.cat;
    return hit && cat;
  });
  const perPage = 15;
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const page = Math.min(expState.page, pages);
  const visible = list.slice((page - 1) * perPage, page * perPage);

  return (
    M.View.pageHead({
      title: 'هزینه‌ها',
      subtitle: `${M.fmtNum(all.length)} سند هزینه · ${M.periodLabel(period)}`,
      icon: 'wallet',
      actions: `<button class="btn btn-outline btn-sm" data-act="expenses.export">${M.icon('download', 15).__raw} خروجی CSV</button>
        <button class="btn btn-primary btn-sm" data-act="expense.new">${M.icon('plus', 15).__raw} ثبت هزینه</button>`,
    }) +
    `<div class="kpi-grid">
      ${M.UI.kpi({ label: 'هزینه این ماه', value: M.fmtMoney(monthTotal), icon: 'calendar', tone: 'red', sub: M.periodLabel(period) })}
      ${M.UI.kpi({ label: 'هزینه کل', value: M.fmtMoney(M.sum(all, (e) => e.amount)), icon: 'wallet', sub: `${M.fmtNum(all.length)} سند` })}
      ${M.UI.kpi({ label: 'میانگین ماهانه', value: M.fmtMoney(Math.round(M.sum(all, (e) => e.amount) / Math.max(1, M.uniq(all.map((e) => M.periodOf(e.date))).length))), icon: 'activity' })}
      ${M.UI.kpi({ label: 'در انتظار تأیید', value: M.fmtNum(all.filter((e) => !e.approved).length), icon: 'clock', tone: 'amber', sub: M.fmtMoney(M.sum(all.filter((e) => !e.approved), (e) => e.amount)) })}
    </div>
    <div class="grid" style="grid-template-columns:minmax(0,1.8fr) minmax(0,1fr);align-items:start">
      <div class="col g16">
        <div class="filters" style="margin:0">
          ${M.View.searchBox({ placeholder: 'جستجوی عنوان، طرف حساب یا شماره سند…', value: expState.q, id: 'expQ' })}
          <select class="select" data-act="expenses.filter" data-key="cat">
            <option value="all">همه دسته‌ها</option>
            ${M.C.EXPENSE_CATEGORIES.map((c) => `<option value="${c.key}" ${expState.cat === c.key ? 'selected' : ''}>${c.label}</option>`).join('')}
          </select>
        </div>
        <div class="card">
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>عنوان</th><th>دسته</th><th>طرف حساب</th><th>مبلغ</th><th>تاریخ</th><th>وضعیت</th><th></th></tr></thead>
            <tbody>${
              visible.length
                ? visible
                    .map(
                      (e) => `<tr>
                  <td><div style="font-weight:700">${M.esc(e.title)}</div><div class="tiny muted">${M.esc(e.description || M.label('EXPENSE_CATEGORIES', e.category))}</div></td>
                  <td>${M.UI.badge(M.label('EXPENSE_CATEGORIES', e.category), 'neutral', { icon: (M.C.EXPENSE_CATEGORIES.find((c) => c.key === e.category) || {}).icon })}</td>
                  <td class="small">${M.esc(e.payee || '—')}<div class="tiny muted">${M.label('PAY_METHODS', e.method || 'cash')}</div></td>
                  <td class="num"><b>${M.fmtMoney(e.amount)}</b></td>
                  <td class="tiny">${M.jDate(e.date)}</td>
                  <td>${e.approved ? M.UI.badge('تأییدشده', 'green', { dot: true }) : `<button class="btn btn-xs btn-soft" data-act="expense.approve" data-id="${e.id}">تأیید</button>`}</td>
                  <td><div class="cell-actions">
                    <button class="btn btn-icon btn-sm btn-ghost" data-act="expense.edit" data-id="${e.id}" title="ویرایش">${M.icon('edit', 14).__raw}</button>
                    <button class="btn btn-icon btn-sm btn-ghost" data-act="expense.delete" data-id="${e.id}" title="حذف">${M.icon('trash', 14).__raw}</button>
                  </div></td>
                </tr>`
                    )
                    .join('')
                : `<tr><td colspan="7">${M.UI.empty({ icon: 'wallet', title: 'هزینه‌ای ثبت نشده', desc: 'هزینه‌های ساختمان را ثبت کنید تا گزارش‌ها و ترازنامه دقیق باشد.', action: `<button class="btn btn-primary btn-sm" data-act="expense.new">ثبت هزینه</button>` })}</td></tr>`
            }</tbody>
          </table></div>
          ${M.UI.pagination({ page, pages, total: list.length })}
        </div>
      </div>
      <div class="col g16">
        <div class="card">
          <div class="card-head"><h3>هزینه به تفکیک دسته</h3></div>
          <div class="card-body">
            ${M.Chart.hbars(byCat.slice(0, 7), (v) => M.fmtMoney(v))}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3>بودجه ماه</h3></div>
          <div class="card-body">
            ${(() => {
              const bud = M.Accounting.budget(b.id, period);
              return `<div class="row-b mb8"><span class="small muted">برنامه‌ریزی‌شده</span><b>${M.fmtToman(bud.planned)}</b></div>
                <div class="row-b mb8"><span class="small muted">هزینه‌شده</span><b>${M.fmtToman(bud.actual)}</b></div>
                ${M.UI.progress(bud.percent, bud.percent > 90 ? 'red' : bud.percent > 70 ? 'amber' : 'green')}
                <div class="row-b mt8 tiny muted"><span>${M.fmtNum(bud.percent)}٪ مصرف</span><span>${M.fmtToman(bud.remaining)} باقی‌مانده</span></div>`;
            })()}
          </div>
        </div>
      </div>
    </div>`
  );
};

M.Actions['expenses.filter'] = (data, el) => { expState[data.key] = el.value; expState.page = 1; M.Router.render(); };
M.Actions['expenses.export'] = () => {
  const b = M.H.b();
  M.Export.csv(
    `expenses-${M.periodOf()}.csv`,
    ['تاریخ', 'عنوان', 'دسته', 'طرف حساب', 'مبلغ', 'روش پرداخت', 'شماره سند', 'تأیید'],
    M.S.expenses(b.id).map((e) => [
      M.jDate(e.date), e.title, M.label('EXPENSE_CATEGORIES', e.category), e.payee || '', e.amount,
      M.label('PAY_METHODS', e.method || 'cash'), e.refNo || '', e.approved ? 'بله' : 'خیر',
    ])
  );
};

M.Actions['expense.new'] = () => expenseForm(null);
M.Actions['expense.edit'] = (data) => expenseForm(data.id);
M.Actions['expense.approve'] = (data) => {
  M.Store.commit((s) => {
    const e = s.expenses.find((x) => x.id === data.id);
    if (e) { e.approved = true; e.approvedBy = (M.Auth.session() || {}).userId; }
  });
  M.Audit.log('expense.approve', 'expense', data.id);
  M.toast('هزینه تأیید شد.', 'success');
  M.Router.render();
};
M.Actions['expense.delete'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'این سند هزینه حذف شود؟', danger: true, confirmText: 'حذف' });
  if (!ok) return;
  M.Store.commit((s) => { s.expenses = s.expenses.filter((e) => e.id !== data.id); });
  M.Audit.log('expense.delete', 'expense', data.id);
  M.toast('حذف شد.', 'success');
  M.Router.render();
};

function expenseForm(id) {
  const b = M.H.b();
  const e = id ? M.Store.state.expenses.find((x) => x.id === id) : null;
  M.UI.modal({
    title: e ? 'ویرایش هزینه' : 'ثبت هزینه جدید',
    size: 'wide',
    body: `<form id="expForm">
      <div class="form-grid">
        <div class="span-2">${M.UI.field({ label: 'عنوان هزینه', name: 'title', value: e ? e.title : '', required: true, placeholder: 'مثلاً سرویس آسانسور' })}</div>
        ${M.UI.field({ label: 'دسته', name: 'category', type: 'select', value: e ? e.category : 'cleaning', options: M.C.EXPENSE_CATEGORIES.map((c) => ({ value: c.key, label: c.label })) })}
        ${M.UI.field({ label: 'مبلغ (تومان)', name: 'amount', type: 'money', value: e ? e.amount : 0, required: true })}
        ${M.UI.field({ label: 'طرف حساب', name: 'payee', value: e ? e.payee : '', placeholder: 'نام شرکت یا شخص' })}
        ${M.UI.field({ label: 'روش پرداخت', name: 'method', type: 'select', value: e ? e.method : 'cash', options: Object.entries(M.C.PAY_METHODS).filter(([k]) => k !== 'gateway').map(([k, v]) => ({ value: k, label: v.label })) })}
        ${M.UI.field({ label: 'شماره سند / فاکتور', name: 'refNo', value: e ? e.refNo : '' })}
        ${M.UI.dateField({ label: 'تاریخ', name: 'date', value: e ? e.date : Date.now() })}
        <div class="span-2">${M.UI.field({ label: 'توضیحات', name: 'description', type: 'textarea', rows: 2, value: e ? e.description : '' })}</div>
      </div>
      <div class="upload-zone" id="attachZone">
        ${M.icon('paperclip', 18).__raw}<div class="uz-title">بارگذاری تصویر فاکتور (اختیاری)</div>
        <input type="file" accept="image/*,.pdf" id="attachFile" style="display:none"/>
      </div>
    </form>`,
    footer: `<button class="btn btn-primary" data-save>${M.icon('check', 15).__raw} ذخیره</button>
      <label class="check" style="margin-inline-start:12px"><input type="checkbox" id="approveNow" ${!e || e.approved ? 'checked' : ''}><span>تأیید شده</span></label>
      <span class="grow"></span><button class="btn btn-ghost" data-cancel>انصراف</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      let attach = e ? e.attachmentId : null;
      const zone = el.querySelector('#attachZone');
      const file = el.querySelector('#attachFile');
      if (attach) zone.innerHTML = `${M.icon('checkCircle', 18).__raw}<div class="uz-title">فایل پیوست موجود</div>`;
      zone.onclick = () => file.click();
      file.onchange = async () => {
        const saved = await M.Files.fromFile(file.files[0], 4);
        if (saved) {
          attach = saved.id;
          zone.innerHTML = `${M.icon('checkCircle', 18).__raw}<div class="uz-title">${M.esc(saved.name)}</div><div class="uz-sub">${M.fmtBytes(saved.size)}</div>`;
        }
      };
      el.querySelector('[data-cancel]').onclick = () => api.close();
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.title) return M.toast('عنوان را وارد کنید.', 'error');
        if (!v.amount) return M.toast('مبلغ را وارد کنید.', 'error');
        const date = M.UI.readDate(el, 'date');
        const approved = el.querySelector('#approveNow').checked;
        M.Store.commit((s) => {
          if (e) {
            const t = s.expenses.find((x) => x.id === id);
            Object.assign(t, {
              title: v.title, category: v.category, amount: v.amount, payee: v.payee,
              method: v.method, refNo: v.refNo, description: v.description, date,
              attachmentId: attach, approved,
            });
          } else {
            s.expenses.push({
              id: M.uid('exp'), buildingId: b.id, date, category: v.category, title: v.title,
              amount: v.amount, payee: v.payee, method: v.method, refNo: v.refNo,
              description: v.description, attachmentId: attach,
              createdBy: (M.Auth.session() || {}).userId, approved,
              approvedBy: approved ? (M.Auth.session() || {}).userId : null,
            });
          }
        });
        M.Audit.log(e ? 'expense.update' : 'expense.create', 'expense', id || 'new', { amount: v.amount });
        api.close();
        M.toast('هزینه ذخیره شد.', 'success');
        M.Router.render();
      };
    },
  });
}

/* ------------------------------------------------------------------
   accounting
   ------------------------------------------------------------------ */
const accState = { type: 'all', period: '', tab: 'ledger' };

M.Pages.accounting = function accountingPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const summary = M.Accounting.summary(b.id);
  const series = M.Accounting.monthlySeries(b.id, 6);
  const byCat = M.Accounting.byCategory(b.id);
  const ledger = M.Accounting.ledger(b.id).filter((r) => accState.type === 'all' || r.direction === accState.type);
  const bs = M.Accounting.balanceSheet(b.id);
  const fund = M.Money.fundBalance(b.id);

  const tabs = M.UI.tabs(
    [
      { key: 'ledger', label: 'دفتر روزانه', icon: 'list' },
      { key: 'balance', label: 'ترازنامه', icon: 'scale' },
      { key: 'fund', label: 'صندوق', icon: 'database' },
    ],
    accState.tab,
    'data-act="acc.tab" data-key'
  );

  let content = '';
  if (accState.tab === 'ledger') {
    content = `<div class="card">
      <div class="card-head"><h3>دفتر روزانه</h3>
        <div class="row g6">
          <select class="select input-sm" style="width:auto" data-act="acc.filter" data-key="type">
            <option value="all">همه</option>
            <option value="in" ${accState.type === 'in' ? 'selected' : ''}>فقط واریزی</option>
            <option value="out" ${accState.type === 'out' ? 'selected' : ''}>فقط هزینه</option>
          </select>
          <button class="btn btn-xs btn-outline" data-act="acc.export">${M.icon('download', 12).__raw} CSV</button>
          <button class="btn btn-xs btn-outline" data-act="acc.print">${M.icon('print', 12).__raw} PDF</button>
        </div>
      </div>
      <div class="tbl-wrap" style="max-height:560px;overflow:auto">
        <table class="tbl">
          <thead><tr><th>تاریخ</th><th>شرح</th><th>نوع</th><th>واریز</th><th>برداشت</th><th>مانده</th></tr></thead>
          <tbody>${(() => {
            let running = 0;
            return ledger
              .slice()
              .reverse()
              .map((r) => {
                running += r.direction === 'in' ? r.amount : -r.amount;
                return `<tr>
                  <td class="tiny nowrap">${M.jDate(r.date)}</td>
                  <td><div style="font-weight:600">${M.esc(r.title)}</div><div class="tiny muted">${M.esc(r.ref || '')}</div></td>
                  <td>${r.direction === 'in' ? M.UI.badge('واریز', 'green') : M.UI.badge('هزینه', 'red')}</td>
                  <td class="num">${r.direction === 'in' ? M.fmtMoney(r.amount) : '—'}</td>
                  <td class="num">${r.direction === 'out' ? M.fmtMoney(r.amount) : '—'}</td>
                  <td class="num">${M.fmtMoney(running)}</td>
                </tr>`;
              })
              .join('');
          })()}</tbody>
        </table>
      </div>
      ${!ledger.length ? M.UI.empty({ icon: 'book', title: 'سندی در دفتر نیست' }) : ''}
    </div>`;
  } else if (accState.tab === 'balance') {
    content = `<div class="grid grid-2">
      <div class="card">
        <div class="card-head"><h3>ترازنامه</h3><span class="tiny muted">${M.jDate(Date.now())}</span></div>
        <div class="card-body">
          <div class="label mb8">دارایی‌ها</div>
          ${bs.assets.map((a) => `<div class="row-b" style="padding:7px 0;border-bottom:1px dashed var(--line)"><span class="small">${M.esc(a.label)}</span><b>${M.fmtToman(a.amount)}</b></div>`).join('')}
          <div class="row-b mt8" style="font-weight:800"><span>جمع دارایی</span><span>${M.fmtToman(M.sum(bs.assets, (a) => a.amount))}</span></div>
          <div class="label mb8 mt16">بدهی‌ها و ذخایر</div>
          ${bs.liabilities.map((a) => `<div class="row-b" style="padding:7px 0;border-bottom:1px dashed var(--line)"><span class="small">${M.esc(a.label)}</span><b>${M.fmtToman(a.amount)}</b></div>`).join('')}
          <div class="row-b mt8" style="font-weight:800"><span>حقوق مالکانه (خالص)</span><span style="color:var(--blue-deep)">${M.fmtToman(bs.equity)}</span></div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>درآمد و هزینه ۶ ماه</h3></div>
        <div class="card-body">
          ${M.Chart.line({
            labels: series.map((s) => s.label),
            series: [
              { name: 'درآمد', values: series.map((s) => s.income), color: 'var(--green)' },
              { name: 'هزینه', values: series.map((s) => s.expense), color: 'var(--danger)' },
            ],
            height: 210,
          })}
          ${M.Chart.legend([
            { label: 'درآمد', color: 'var(--green)' },
            { label: 'هزینه', color: 'var(--danger)' },
          ])}
        </div>
      </div>
    </div>`;
  } else {
    content = `<div class="grid" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);align-items:start">
      <div class="card">
        <div class="card-head"><h3>گردش صندوق</h3>
          <button class="btn btn-sm btn-primary" data-act="fund.entry">${M.icon('plus', 14).__raw} ثبت واریز/برداشت</button></div>
        <div class="card-body">
          <div class="center mb16">
            <div class="tiny muted">موجودی فعلی صندوق</div>
            <div style="font-size:30px;font-weight:900;letter-spacing:-1.5px;color:${fund >= 0 ? 'var(--green-deep)' : 'var(--danger)'}">${M.fmtToman(fund)}</div>
          </div>
          ${M.Chart.bars({
            labels: series.map((s) => s.label),
            series: [
              { name: 'واریز', values: series.map((s) => s.income), color: 'var(--green)' },
              { name: 'برداشت', values: series.map((s) => s.expense), color: 'var(--red, #DC2626)' },
            ],
            height: 200,
          })}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>خلاصه</h3></div>
        <div class="card-body">
          ${M.UI.statStrip([
            { label: 'کل واریز', value: M.fmtMoney(summary.income), color: 'var(--green)' },
            { label: 'کل هزینه', value: M.fmtMoney(summary.outcome), color: 'var(--danger)' },
          ])}
          <div class="mt16">${M.Chart.hbars(byCat.slice(0, 5), (v) => M.fmtMoney(v))}</div>
        </div>
      </div>
    </div>`;
  }

  return (
    M.View.pageHead({
      title: 'حسابداری و صندوق',
      subtitle: `${b.name} · ${M.fmtNum(ledger.length)} سند`,
      icon: 'calculator',
      actions: `<button class="btn btn-outline btn-sm" data-act="acc.print">${M.icon('print', 15).__raw} گزارش PDF</button>
        <button class="btn btn-outline btn-sm" data-act="fund.entry">${M.icon('plus', 15).__raw} سند جدید</button>`,
    }) +
    `<div class="kpi-grid">
      ${M.UI.kpi({ label: 'موجودی صندوق', value: M.fmtMoney(fund), icon: 'database', tone: fund >= 0 ? 'teal' : 'red', sub: 'نقد و بانک' })}
      ${M.UI.kpi({ label: 'کل واریزی', value: M.fmtMoney(summary.income), icon: 'trending', tone: 'green', sub: `${M.fmtNum(M.S.payments(b.id).filter((p) => p.status === 'confirmed').length)} تراکنش` })}
      ${M.UI.kpi({ label: 'کل هزینه', value: M.fmtMoney(summary.outcome), icon: 'wallet', tone: 'red', sub: `${M.fmtNum(M.S.expenses(b.id).length)} سند` })}
      ${M.UI.kpi({ label: 'تراز عملیاتی', value: M.fmtMoney(summary.net), icon: 'scale', tone: summary.net >= 0 ? 'green' : 'red' })}
    </div>` +
    tabs +
    content
  );
};

M.Actions['acc.tab'] = (data) => { accState.tab = data.key; M.Router.render(); };
M.Actions['acc.filter'] = (data, el) => { accState[data.key] = el.value; M.Router.render(); };
M.Actions['acc.export'] = () => M.Export.ledgerCsv(M.H.b().id);
M.Actions['acc.print'] = () => {
  const b = M.H.b();
  const summary = M.Accounting.summary(b.id);
  const byCat = M.Accounting.byCategory(b.id);
  const series = M.Accounting.monthlySeries(b.id, 6);
  const ledger = M.Accounting.ledger(b.id).slice(0, 60);
  M.Print.show({
    title: 'گزارش مالی ساختمان',
    html: M.Print.reportDoc({
      building: b,
      title: 'گزارش مالی و صورت صندوق',
      subtitle: `دوره: ${M.periodLabel(M.recentPeriods(6)[0])} تا ${M.periodLabel(M.periodOf())}`,
      sections: [
        { type: 'totals', title: 'کل واریزی', value: M.fmtToman(summary.income) },
        { type: 'totals', title: 'کل هزینه', value: M.fmtToman(summary.outcome) },
        { type: 'totals', title: 'موجودی صندوق', value: M.fmtToman(summary.balance) },
        {
          type: 'table', title: 'روند ماهانه',
          columns: ['دوره', 'فاکتور صادرشده', 'وصول', 'هزینه', 'خالص'],
          rows: series.map((s) => [s.label, M.fmtMoney(s.invoiced), M.fmtMoney(s.collected), M.fmtMoney(s.expense), M.fmtMoney(s.collected - s.expense)]),
        },
        {
          type: 'table', title: 'هزینه به تفکیک دسته',
          columns: ['دسته', 'تعداد', 'مبلغ'],
          rows: byCat.map((c) => [c.label, M.fmtNum(c.count), M.fmtMoney(c.amount)]),
        },
        {
          type: 'table', title: 'آخرین اسناد دفتر روزانه',
          columns: ['تاریخ', 'شرح', 'واریز', 'برداشت'],
          rows: ledger.map((r) => [M.jDate(r.date), r.title, r.direction === 'in' ? M.fmtMoney(r.amount) : '—', r.direction === 'out' ? M.fmtMoney(r.amount) : '—']),
        },
      ],
    }),
  });
};

M.Actions['fund.entry'] = () => {
  const b = M.H.b();
  M.UI.modal({
    title: 'سند صندوق',
    body: `<form>
      ${M.UI.field({ label: 'نوع سند', name: 'direction', type: 'select', options: [{ value: 'in', label: 'واریز به صندوق' }, { value: 'out', label: 'برداشت از صندوق' }] })}
      ${M.UI.field({ label: 'مبلغ (تومان)', name: 'amount', type: 'money', required: true })}
      ${M.UI.field({ label: 'شرح', name: 'description', placeholder: 'مثلاً واریز کمک هیئت‌مدیره', required: true })}
      ${M.UI.dateField({ label: 'تاریخ', name: 'date', value: Date.now() })}
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ثبت سند</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.amount || !v.description) return M.toast('مبلغ و شرح الزامی است.', 'error');
        const date = M.UI.readDate(el, 'date');
        M.Store.commit((s) => {
          s.fund.push({
            id: M.uid('fund'), buildingId: b.id, date, direction: v.direction,
            amount: v.amount, source: 'other', description: v.description, balanceAfter: null,
            createdBy: (M.Auth.session() || {}).userId,
          });
        });
        M.Audit.log('fund.entry', 'fund', null, { amount: v.amount, direction: v.direction });
        api.close();
        M.toast('سند ثبت شد.', 'success');
        M.Router.render();
      };
    },
  });
};

/* ------------------------------------------------------------------
   reports
   ------------------------------------------------------------------ */
M.Pages.reports = function reportsPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const gate = M.Perm.feature('advancedReports');
  const ov = M.Reports.overview(b.id);
  const series = M.Accounting.monthlySeries(b.id, 6);
  const byCat = M.Accounting.byCategory(b.id);
  const aging = M.Billing.aging(b.id);
  const units = M.S.units(b.id);
  const unpaid = M.Billing.debtors(b.id);

  const unitRows = units
    .map((u) => {
      const st = M.Accounting.unitStatement(u.id);
      return `<tr>
        <td>${M.fmtNum(u.number)}</td>
        <td>${M.esc(M.H.occupantName(u))}</td>
        <td>${M.UI.badge(M.label('OCCUPANCY', u.occupancy), M.C.OCCUPANCY[u.occupancy].color)}</td>
        <td class="num">${M.fmtNum(u.area)}</td>
        <td class="num">${M.fmtMoney(st.totalDebit)}</td>
        <td class="num">${M.fmtMoney(st.totalCredit)}</td>
        <td class="num"><b style="color:${st.balance > 0 ? 'var(--danger)' : 'var(--green)'}">${M.fmtMoney(st.balance)}</b></td>
      </tr>`;
    })
    .join('');

  return (
    M.View.pageHead({
      title: 'گزارش‌ها و صورت‌های مالی',
      subtitle: `${b.name} · ${M.periodLabel(M.periodOf())}`,
      icon: 'chart',
      actions: `<button class="btn btn-outline btn-sm" data-act="reports.unitsCsv">${M.icon('download', 15).__raw} خروجی واحدها</button>
        <button class="btn btn-primary btn-sm" data-act="reports.print" ${gate.allowed ? '' : 'disabled'}>${M.icon('print', 15).__raw} گزارش مجمع (PDF)</button>`,
    }) +
    (!gate.allowed
      ? `<div class="mb16">${M.View.planGate('advancedReports', {
          title: 'گزارش‌های حرفه‌ای',
          desc: 'گزارش جامع مجمع، ترازنامه، سنی بدهی و خروجی PDF ویژه پلن برتر است. خلاصه‌ها را همین‌جا می‌بینید.',
        })}</div>`
      : '') +
    `<div class="kpi-grid">
      ${M.UI.kpi({ label: 'کل مطالبات', value: M.fmtMoney(ov.invoiced), icon: 'receipt', sub: M.periodLabel(ov.period) })}
      ${M.UI.kpi({ label: 'وصول‌شده', value: M.fmtMoney(ov.collected), icon: 'trending', tone: 'green', sub: `${M.fmtNum(ov.collectionRate)}٪ وصول` })}
      ${M.UI.kpi({ label: 'مانده مطالبات', value: M.fmtMoney(ov.debt), icon: 'wallet', tone: 'red', sub: `${M.fmtNum(ov.debtorsCount)} واحد` })}
      ${M.UI.kpi({ label: 'موجودی صندوق', value: M.fmtMoney(ov.fund), icon: 'database', tone: 'teal' })}
    </div>

    <div class="grid grid-2 mb16">
      <div class="card">
        <div class="card-head"><h3>روند وصول و هزینه</h3></div>
        <div class="card-body">${M.Chart.line({
          labels: series.map((s) => s.label),
          series: [
            { name: 'وصول', values: series.map((s) => s.collected), color: 'var(--green)' },
            { name: 'هزینه', values: series.map((s) => s.expense), color: 'var(--danger)' },
          ],
          height: 210,
        })}</div>
      </div>
      <div class="card">
        <div class="card-head"><h3>نرخ وصول هر دوره</h3></div>
        <div class="card-body">
          ${M.Chart.hbars(
            series.map((s) => ({
              label: s.label,
              value: s.invoiced ? Math.round((s.collected / s.invoiced) * 100) : 0,
              amount: s.invoiced ? Math.round((s.collected / s.invoiced) * 100) : 0,
              color: 'var(--blue)',
            })),
            (v) => `${M.fmtNum(v)}٪`
          )}
        </div>
      </div>
    </div>

    <div class="grid grid-2 mb16">
      <div class="card">
        <div class="card-head"><h3>ترکیب هزینه‌ها</h3></div>
        <div class="card-body">${M.Chart.hbars(byCat, (v) => M.fmtMoney(v))}</div>
      </div>
      <div class="card">
        <div class="card-head"><h3>سنی بدهی</h3></div>
        <div class="card-body">${M.Chart.hbars(
          [
            { label: 'جاری', amount: aging.current, color: 'var(--green)' },
            { label: '۱ تا ۳۰ روز', amount: aging.d30, color: 'var(--amber)' },
            { label: '۳۱ تا ۶۰ روز', amount: aging.d60, color: 'var(--amber)' },
            { label: '۶۱ تا ۹۰ روز', amount: aging.d90, color: 'var(--danger)' },
            { label: 'بیش از ۹۰ روز', amount: aging.more, color: 'var(--danger)' },
          ],
          (v) => M.fmtMoney(v)
        )}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h3>صورتحساب همه واحدها</h3>
        <button class="btn btn-xs btn-outline" data-act="reports.unitsCsv">${M.icon('download', 12).__raw} CSV</button></div>
      <div class="tbl-wrap" style="max-height:480px;overflow:auto">
        <table class="tbl">
          <thead><tr><th>واحد</th><th>ساکن</th><th>نوع</th><th>متراژ</th><th>جمع بدهی</th><th>جمع پرداخت</th><th>مانده</th></tr></thead>
          <tbody>${unitRows}</tbody>
        </table>
      </div>
    </div>

    <div class="card mt16">
      <div class="card-head"><h3>بدهکاران و پیشنهاد پیگیری</h3></div>
      <div class="list">${unpaid.length ? unpaid.map((d) => `<div class="list-row">
          <div class="lr-main"><div class="lr-title">واحد ${M.fmtNum(d.unit.number)} — ${M.esc(M.H.occupantName(d.unit))}</div>
          <div class="lr-sub">${M.esc(M.H.occupantPhone(d.unit))}</div></div>
          <b style="color:var(--danger)">${M.fmtMoney(d.debt)}</b>
          <button class="btn btn-xs btn-soft" data-act="sms.quick" data-unit="${d.unit.id}">${M.icon('sms', 12).__raw} پیامک یادآوری</button>
        </div>`).join('') : M.UI.empty({ icon: 'checkCircle', title: 'همه واحدها تسویه‌اند' })}</div>
    </div>`
  );
};

M.Actions['reports.unitsCsv'] = () => {
  const b = M.H.b();
  M.Export.csv(
    `unit-statements-${M.periodOf()}.csv`,
    ['واحد', 'ساکن', 'نوع', 'متراژ', 'جمع بدهی', 'جمع پرداخت', 'مانده'],
    M.S.units(b.id).map((u) => {
      const st = M.Accounting.unitStatement(u.id);
      return [u.number, M.H.occupantName(u), M.label('OCCUPANCY', u.occupancy), u.area, st.totalDebit, st.totalCredit, st.balance];
    })
  );
};

M.Actions['reports.print'] = () => {
  const b = M.H.b();
  const gate = M.Perm.feature('advancedReports');
  if (!gate.allowed) return M.Shell.upgradeFlow();
  const ov = M.Reports.overview(b.id);
  const series = M.Accounting.monthlySeries(b.id, 6);
  const byCat = M.Accounting.byCategory(b.id);
  const units = M.S.units(b.id);
  const bs = M.Accounting.balanceSheet(b.id);
  M.Print.show({
    title: 'گزارش جامع مجمع',
    html: M.Print.reportDoc({
      building: b,
      title: 'گزارش جامع مالی برای مجمع عمومی',
      subtitle: `دوره ${M.periodLabel(ov.period)} — ${M.fmtNum(units.length)} واحد`,
      sections: [
        { type: 'text', title: 'خلاصه مدیریتی', text: `در دوره جاری، مجموع ${M.fmtToman(ov.invoiced)} شارژ برای ${M.fmtNum(units.length)} واحد صادر شد که ${M.fmtToman(ov.collected)} آن وصول شده است (نرخ وصول ${M.fmtNum(ov.collectionRate)} درصد). مجموع بدهی معوق ${M.fmtToman(ov.debt)} است و ${M.fmtNum(ov.debtorsCount)} واحد بدهکار هستند. موجودی صندوق در پایان دوره ${M.fmtToman(ov.fund)} است.` },
        { type: 'totals', title: 'کل شارژ صادرشده', value: M.fmtToman(ov.invoiced) },
        { type: 'totals', title: 'کل وصولی', value: M.fmtToman(ov.collected) },
        { type: 'totals', title: 'بدهی معوق', value: M.fmtToman(ov.debt) },
        { type: 'totals', title: 'موجودی صندوق', value: M.fmtToman(ov.fund) },
        {
          type: 'table', title: 'عملکرد ماهانه',
          columns: ['دوره', 'صادرشده', 'وصول', 'هزینه', 'خالص'],
          rows: series.map((s) => [s.label, M.fmtMoney(s.invoiced), M.fmtMoney(s.collected), M.fmtMoney(s.expense), M.fmtMoney(s.collected - s.expense)]),
        },
        {
          type: 'table', title: 'هزینه‌ها به تفکیک سرفصل',
          columns: ['سرفصل', 'تعداد سند', 'مبلغ'],
          rows: byCat.map((c) => [c.label, M.fmtNum(c.count), M.fmtMoney(c.amount)]),
        },
        {
          type: 'table', title: 'وضعیت واحدها',
          columns: ['واحد', 'ساکن', 'بدهی', 'پرداخت', 'مانده'],
          rows: units.map((u) => {
            const st = M.Accounting.unitStatement(u.id);
            return [u.number, M.H.occupantName(u), M.fmtMoney(st.totalDebit), M.fmtMoney(st.totalCredit), M.fmtMoney(st.balance)];
          }),
        },
        {
          type: 'table', title: 'ترازنامه',
          columns: ['شرح', 'مبلغ'],
          rows: [...bs.assets, ...bs.liabilities].map((x) => [x.label, M.fmtMoney(x.amount)]),
        },
      ],
    }),
  });
};
