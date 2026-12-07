/* ============================================================
   مهسا · Pages: SMS campaign composer (premium)
   ============================================================ */

const smsState = { segment: 'all', text: '', unitIds: [], tab: 'compose', templateId: null };

M.Pages.sms = function smsPage(params = {}) {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();

  const gate = M.Perm.feature('sms');
  if (!gate.allowed) {
    return (
      M.View.pageHead({ title: 'پیامک', icon: 'sms', subtitle: b.name }) +
      M.View.planGate('sms', {
        title: 'پیامک هدفمند به ساکنین',
        desc: 'یادآوری شارژ برای بدهکارها، اطلاع از قطعی آب یا دعوت به مجمع — با یک کلیک و محاسبه دقیق هزینه. این قابلیت ویژه پلن برتر است.',
      })
    );
  }

  // deep links: ?text=… / ?segment=custom&ann=… / ?unit=…
  if (params.text && !smsState.text) smsState.text = decodeURIComponent(params.text);
  if (params.segment) smsState.segment = params.segment;
  if (params.unit) smsState.unitIds = [params.unit];

  const units = M.S.units(b.id);
  const recipients = M.Sms.recipients(b.id, smsState.segment, { unitIds: smsState.unitIds });
  const parts = M.Sms.parts(smsState.text);
  const cost = M.Sms.cost(recipients.length, parts);
  const balance = M.Sms.balance();
  const templates = M.Sms.templates();
  const history = (M.Store.state.sms.history || []).filter((h) => h.buildingId === b.id);

  const tabs = M.UI.tabs(
    [
      { key: 'compose', label: 'ارسال پیامک', icon: 'send' },
      { key: 'history', label: 'تاریخچه', icon: 'clock', count: history.length },
      { key: 'templates', label: 'قالب‌ها', icon: 'file', count: templates.length },
    ],
    smsState.tab,
    'data-act="sms.tab" data-key'
  );

  let content = '';
  if (smsState.tab === 'compose') {
    const previewText = M.Sms.render(smsState.text || '{name} عزیز، این یک پیش‌نمایش پیام شماست. مدیریت {building}', {
      name: (recipients[0] || {}).name || 'ساکن',
      unit: (recipients[0] || {}).unit ? recipients[0].unit.number : '—',
      building: b.name,
      amount: recipients[0] ? M.fmtToman(recipients[0].debt) : '—',
      period: M.periodLabel(M.periodOf()),
      date: M.jDate(new Date()),
      time: '۱۰:۰۰',
    });

    content = `<div class="sms-layout">
      <div class="card">
        <div class="card-head"><h3>متن پیامک</h3>
          <div class="row g6">
            <span class="badge ${balance >= cost ? 'badge-green' : 'badge-red'}">اعتبار: ${M.fmtToman(balance)}</span>
            <button class="btn btn-xs btn-outline" data-act="sms.topup">افزایش اعتبار</button>
          </div>
        </div>
        <div class="card-body">
          <div class="row g6 mb12" style="flex-wrap:wrap">
            ${templates.map((t) => `<button class="tpl-chip" data-act="sms.useTpl" data-id="${t.id}">${M.esc(t.title)}</button>`).join('')}
            <button class="tpl-chip" data-act="sms.vars">+ متغیر</button>
          </div>
          <textarea class="textarea" id="smsText" rows="4" maxlength="480" placeholder="متن پیامک را بنویسید…">${M.esc(smsState.text)}</textarea>
          <div class="row-b mt8">
            <div class="tiny muted">${M.icon('info', 12).__raw} متغیرها: <span class="code-pill">{name}</span> <span class="code-pill">{unit}</span> <span class="code-pill">{amount}</span> <span class="code-pill">{period}</span> <span class="code-pill">{building}</span></div>
            <span class="tiny muted" id="smsCounter">${M.fmtNum(smsState.text.length)} / ${M.fmtNum(parts)} بخش</span>
          </div>
          <hr class="divider"/>
          <div class="form-grid">
            ${M.UI.field({
              label: 'مخاطبین', name: 'segment', type: 'select', value: smsState.segment,
              options: [
                { value: 'all', label: 'همه ساکنین' },
                { value: 'debtors', label: 'فقط بدهکاران' },
                { value: 'owners', label: 'مالکان' },
                { value: 'tenants', label: 'مستأجرین' },
                { value: 'vacant', label: 'واحدهای خالی' },
                { value: 'custom', label: 'انتخاب دستی' },
              ],
            })}
            <div class="field">
              <label>برآورد هزینه</label>
              <div class="panel-soft row-b" style="padding:10px 12px">
                <span class="small">${M.fmtNum(recipients.length)} گیرنده × ${M.fmtNum(parts)} بخش</span>
                <b style="color:${cost > balance ? 'var(--danger)' : 'var(--green)'}">${M.fmtToman(cost)}</b>
              </div>
            </div>
          </div>
          ${smsState.segment === 'custom' ? `<div class="panel-soft mb12" style="max-height:180px;overflow:auto">
            ${units.filter((u) => u.ownerPhone || u.tenantPhone).map((u) => `<label class="check" style="padding:4px 0">
              <input type="checkbox" data-unit-pick="${u.id}" ${smsState.unitIds.includes(u.id) ? 'checked' : ''}/>
              <span>واحد ${M.fmtNum(u.number)} — ${M.esc(M.H.occupantName(u))} <span class="tiny muted ltr">${M.toFa(M.H.occupantPhone(u))}</span></span>
            </label>`).join('')}
          </div>` : ''}
        </div>
        <div class="card-foot row-b">
          <span class="tiny muted">${M.fmtNum(recipients.length)} گیرنده آماده ارسال</span>
          <button class="btn btn-primary" data-act="sms.send" ${!recipients.length || !smsState.text.trim() ? 'disabled' : ''}>
            ${M.icon('send', 16).__raw} ارسال پیامک
          </button>
        </div>
      </div>
      <div class="col g16">
        <div class="phone-mock">
          <div class="phone-screen">
            <div class="tiny muted center" style="opacity:.7">${M.fmtDate ? '' : ''}پیامک — ${M.toFa(M.Store.state.settings.kavenegarSender || '10004567')}</div>
            <div class="sms-bubble">${M.esc(previewText)}</div>
            <div class="tiny muted center mt8">${M.jTime(new Date())}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-body">
            <div class="row-b small"><span class="muted">اعتبار فعلی</span><b>${M.fmtToman(balance)}</b></div>
            <div class="row-b small mt4"><span class="muted">هزینه این ارسال</span><b>${M.fmtToman(cost)}</b></div>
            <div class="row-b small mt4"><span class="muted">اعتبار پس از ارسال</span><b style="color:${balance - cost < 0 ? 'var(--danger)' : 'var(--green)'}">${M.fmtToman(balance - cost)}</b></div>
            <hr class="divider"/>
            <div class="tiny muted">${M.icon('info', 12).__raw} در حالت سندباکس پیام واقعی ارسال نمی‌شود. برای اتصال، کلید کاوه‌نگار را در تنظیمات وارد کنید.</div>
          </div>
        </div>
      </div>
    </div>`;
  } else if (smsState.tab === 'history') {
    content = `<div class="card">
      <div class="card-head"><h3>تاریخچه ارسال</h3><span class="badge">${M.fmtNum(history.length)} پیامک</span></div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>متن</th><th>گروه</th><th>گیرنده</th><th>هزینه</th><th>زمان</th><th>وضعیت</th></tr></thead>
        <tbody>${history.length
          ? history.map((h) => `<tr>
              <td class="small truncate" style="max-width:280px">${M.esc(h.text)}</td>
              <td>${M.UI.badge({ all: 'همه', debtors: 'بدهکاران', owners: 'مالکان', tenants: 'مستأجرین', vacant: 'خالی', custom: 'دستی' }[h.segment] || h.segment, 'neutral')}</td>
              <td class="num">${M.fmtNum(h.recipients)}</td>
              <td class="num">${M.fmtMoney(h.cost)}</td>
              <td class="tiny">${M.jDateTime(h.at)}</td>
              <td>${h.status === 'sent' ? M.UI.badge('ارسال شد', 'green', { dot: true }) : M.UI.badge(h.status, 'amber')}</td>
            </tr>`).join('')
          : `<tr><td colspan="6">${M.UI.empty({ icon: 'sms', title: 'پیامکی ارسال نشده', desc: 'اولین پیامک خود را از تب ارسال بفرستید.' })}</td></tr>`}</tbody>
      </table></div>
    </div>`;
  } else {
    content = `<div class="card">
      <div class="card-head"><h3>قالب‌های پیامک</h3>
        <button class="btn btn-sm btn-primary" data-act="sms.newTpl">${M.icon('plus', 14).__raw} قالب جدید</button></div>
      <div class="list">${templates.map((t) => `<div class="list-row">
        <span class="avatar avatar-sm" style="background:var(--blue-soft);color:var(--blue-deep)">${M.icon('file', 13).__raw}</span>
        <div class="lr-main"><div class="lr-title">${M.esc(t.title)}</div><div class="lr-sub">${M.esc(t.text.slice(0, 90))}…</div></div>
        <button class="btn btn-xs btn-soft" data-act="sms.useTpl" data-id="${t.id}">استفاده</button>
        <button class="btn btn-icon btn-sm btn-ghost" data-act="sms.editTpl" data-id="${t.id}">${M.icon('edit', 14).__raw}</button>
        <button class="btn btn-icon btn-sm btn-ghost" data-act="sms.delTpl" data-id="${t.id}">${M.icon('trash', 14).__raw}</button>
      </div>`).join('')}</div>
    </div>`;
  }

  return (
    M.View.pageHead({
      title: 'پیامک',
      subtitle: `${b.name} · اعتبار ${M.fmtToman(balance)}`,
      icon: 'sms',
      actions: `<button class="btn btn-outline btn-sm" data-act="sms.topup">${M.icon('plus', 15).__raw} افزایش اعتبار</button>`,
    }) + tabs + content
  );
};

M.Actions['sms.tab'] = (data) => { smsState.tab = data.key; M.Router.render(); };

M.Actions['sms.sync'] = () => {
  const ta = document.getElementById('smsText');
  if (ta) smsState.text = ta.value;
};

M.Actions['sms.useTpl'] = (data) => {
  const t = M.Sms.templates().find((x) => x.id === data.id);
  if (!t) return;
  smsState.text = t.text;
  smsState.tab = 'compose';
  M.Router.render();
};

M.Actions['sms.vars'] = () => {
  M.UI.modal({
    title: 'متغیرهای پیامک',
    size: 'slim',
    body: `<div class="col g8">${[
      ['{name}', 'نام ساکن'],
      ['{unit}', 'شماره واحد'],
      ['{amount}', 'مبلغ بدهی'],
      ['{period}', 'دوره شارژ'],
      ['{building}', 'نام ساختمان'],
      ['{date}', 'تاریخ امروز'],
      ['{time}', 'ساعت'],
    ].map(([v, l]) => `<div class="row-b"><span class="code-pill">${v}</span><span class="small muted">${l}</span></div>`).join('')}</div>
    <div class="auth-note mt12">این متغیرها هنگام ارسال، برای هر گیرنده به‌صورت خودکار جایگزین می‌شوند.</div>`,
  });
};

M.Actions['sms.send'] = async () => {
  M.Actions['sms.sync']();
  const b = M.H.b();
  const recipients = M.Sms.recipients(b.id, smsState.segment, { unitIds: smsState.unitIds });
  const parts = M.Sms.parts(smsState.text);
  const cost = M.Sms.cost(recipients.length, parts);
  const ok = await M.UI.confirm({
    title: 'ارسال پیامک',
    message: `پیامک برای ${M.fmtNum(recipients.length)} گیرنده ارسال شود؟ هزینه ${M.fmtToman(cost)} از اعتبار کسر می‌شود.`,
    confirmText: 'ارسال',
  });
  if (!ok) return;
  const res = M.Sms.send({
    buildingId: b.id, segment: smsState.segment, text: smsState.text,
    recipients, unitIds: smsState.unitIds, provider: M.Store.state.settings.kavenegarSandbox ? 'kavenegar-sandbox' : 'kavenegar',
  });
  if (!res.ok) return M.toast(res.error, 'error');
  M.toast(`پیامک برای ${M.fmtNum(res.count)} گیرنده ثبت شد (سندباکس).`, 'success', 4200);
  smsState.tab = 'history';
  M.Router.render();
};

M.Actions['sms.quick'] = (data) => {
  const u = M.S.unit(data.unit);
  const b = M.H.b();
  smsState.segment = 'custom';
  smsState.unitIds = [data.unit];
  smsState.text = `{name} عزیز، شارژ واحد {unit} به مبلغ {amount} پرداخت نشده است. با تشکر — مدیریت {building}`;
  smsState.tab = 'compose';
  M.Router.go('app/sms');
  M.Router.render();
};

M.Actions['sms.topup'] = () => {
  M.UI.modal({
    title: 'افزایش اعتبار پیامک',
    body: `${M.UI.field({ label: 'مبلغ (تومان)', name: 'amount', type: 'money', value: 500000 })}
      <div class="panel-soft small">اعتبار فعلی: <b>${M.fmtToman(M.Sms.balance())}</b></div>`,
    footer: `<button class="btn btn-primary" data-pay>پرداخت و افزایش</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-pay]').onclick = async () => {
        const v = M.UI.formValues(el);
        if (!v.amount) return M.toast('مبلغ را وارد کنید.', 'error');
        api.close();
        const ok = await M.Gateway.open({ amount: v.amount, title: 'افزایش اعتبار پیامک', subtitle: M.H.b().name });
        if (!ok) return M.toast('پرداخت لغو شد.', 'warn');
        M.Sms.topUp(v.amount);
        M.toast('اعتبار پیامک افزایش یافت.', 'success');
        M.Router.render();
      };
    },
  });
};

M.Actions['sms.newTpl'] = () => tplForm(null);
M.Actions['sms.editTpl'] = (data) => tplForm(data.id);
M.Actions['sms.delTpl'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'این قالب حذف شود؟', danger: true });
  if (!ok) return;
  M.Sms.removeTemplate(data.id);
  M.Router.render();
};

function tplForm(id) {
  const t = id ? M.Sms.templates().find((x) => x.id === id) : null;
  M.UI.modal({
    title: t ? 'ویرایش قالب' : 'قالب پیامک جدید',
    body: `<form>
      ${M.UI.field({ label: 'عنوان قالب', name: 'title', value: t ? t.title : '', required: true })}
      ${M.UI.field({ label: 'متن', name: 'text', type: 'textarea', rows: 4, value: t ? t.text : '', required: true })}
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ذخیره</button>`,
    onMount(el, api) {
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.title || !v.text) return M.toast('عنوان و متن الزامی است.', 'error');
        M.Sms.saveTemplate({ id, title: v.title, text: v.text });
        api.close();
        M.toast('قالب ذخیره شد.', 'success');
        M.Router.render();
      };
    },
  });
}

/* live typing feedback on the composer */
document.addEventListener('input', (ev) => {
  if (ev.target && ev.target.id === 'smsText') {
    smsState.text = ev.target.value;
    const counter = document.getElementById('smsCounter');
    if (counter) counter.textContent = `${M.fmtNum(ev.target.value.length)} / ${M.fmtNum(M.Sms.parts(ev.target.value))} بخش`;
    const bubble = document.querySelector('.sms-bubble');
    if (bubble) bubble.textContent = ev.target.value || 'پیش‌نمایش پیام…';
  }
});

document.addEventListener('change', (ev) => {
  if (ev.target && ev.target.dataset && ev.target.dataset.unitPick) {
    const id = ev.target.dataset.unitPick;
    if (ev.target.checked) {
      if (!smsState.unitIds.includes(id)) smsState.unitIds.push(id);
    } else smsState.unitIds = smsState.unitIds.filter((x) => x !== id);
    M.Router.render();
  }
  if (ev.target && ev.target.name === 'segment' && document.getElementById('smsText')) {
    smsState.segment = ev.target.value;
    M.Router.render();
  }
});
