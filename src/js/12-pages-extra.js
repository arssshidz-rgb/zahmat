/* ============================================================
   مهسا · Pages: reservations, polls, documents, assets, staff,
   settings, audit log
   ============================================================ */

/* ------------------------------------------------------------------
   reservations
   ------------------------------------------------------------------ */
const resvState = { amenityId: null, date: M.startOfDay(new Date()).getTime(), tab: 'book' };

M.Pages.reservations = function reservationsPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const amenities = M.S.amenities(b.id);
  if (!resvState.amenityId && amenities.length) resvState.amenityId = amenities[0].id;
  const amenity = amenities.find((a) => a.id === resvState.amenityId) || amenities[0];
  const reservations = M.S.reservations(b.id).sort((x, y) => y.date - x.date);
  const pending = reservations.filter((r) => r.status === 'pending');
  const slots = amenity ? M.Book.slots(amenity, resvState.date, reservations) : [];

  const tabs = M.UI.tabs(
    [
      { key: 'book', label: 'رزرو جدید', icon: 'calendar' },
      { key: 'list', label: 'همه رزروها', icon: 'list', count: reservations.length },
      { key: 'manage', label: 'مدیریت امکانات', icon: 'sliders', count: amenities.length },
    ],
    resvState.tab,
    'data-act="resv.tab" data-key'
  );

  const dayStrip = Array.from({ length: 14 }, (_, i) => M.addDays(M.startOfDay(new Date()), i));
  const statusTone = { pending: 'amber', approved: 'green', rejected: 'red', cancelled: 'neutral', done: 'blue' };
  const statusLabel = { pending: 'در انتظار', approved: 'تأییدشده', rejected: 'ردشده', cancelled: 'لغو‌شده', done: 'انجام‌شده' };

  let content = '';
  if (resvState.tab === 'book') {
    content = `<div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);align-items:start">
      <div class="card">
        <div class="card-head"><h3>انتخاب امکانات</h3></div>
        <div class="card-body">
          ${amenities.length
            ? `<div class="grid grid-2" style="gap:10px">${amenities
                .map(
                  (a) => `<button class="unit-card ${amenity && a.id === amenity.id ? 'paid' : ''}" data-act="resv.pick" data-id="${a.id}" style="text-align:right">
                  <div class="uc-top"><span class="uc-num">${M.icon('calendar', 15).__raw}</span>
                  <div class="grow"><div class="uc-name">${M.esc(a.name)}</div>
                  <div class="uc-meta">${M.toFa(a.openFrom)} تا ${M.toFa(a.openTo)} · هر ${M.fmtNum(a.slotMinutes)} دقیقه</div></div></div>
                  <div class="uc-money"><span class="tiny muted">هزینه</span><b>${a.fee ? M.fmtMoney(a.fee) : 'رایگان'}</b></div>
                </button>`
                )
                .join('')}</div>`
            : M.UI.empty({ icon: 'calendar', title: 'امکاناتی تعریف نشده', action: `<button class="btn btn-primary btn-sm" data-act="amenity.new">افزودن</button>` })}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3>انتخاب روز</h3>
          <span class="badge">${M.jDate(resvState.date)}</span></div>
        <div class="card-body">
          <div class="grid" style="grid-template-columns:repeat(7,1fr);gap:6px">
            ${dayStrip
              .map((d) => {
                const on = M.startOfDay(d).getTime() === M.startOfDay(new Date(resvState.date)).getTime();
                return `<button class="cal-cell ${on ? 'on' : ''}" data-act="resv.date" data-ts="${M.startOfDay(d).getTime()}">
                  <span class="tiny">${M.jFormat(d, 'DDDD').slice(0, 3)}</span>
                  <b>${M.fmtNum(M.toJalali(d).jd)}</b>
                </button>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    </div>
    ${amenity ? `<div class="card mt16">
      <div class="card-head"><h3>بازه‌های ${M.esc(amenity.name)} — ${M.jDate(resvState.date)}</h3>
        <span class="tiny muted">${M.fmtNum(slots.filter((s) => s.taken).length)} بازه رزرو شده</span></div>
      <div class="card-body">
        ${slots.length
          ? `<div class="slot-grid">${slots
              .map(
                (s) => `<div class="slot ${s.taken ? 'taken' : ''}" data-act="${s.taken ? '' : 'resv.pickSlot'}" data-from="${s.from}" data-to="${s.to}">
                ${M.toFa(s.from)}${s.taken ? '<small>رزرو شده</small>' : `<small>تا ${M.toFa(s.to)}</small>`}
              </div>`
              )
              .join('')}</div>`
          : '<div class="tiny muted">بازه‌ای برای این روز تعریف نشده است.</div>'}
        <div class="auth-note mt12">${M.icon('info', 13).__raw} ${M.esc(amenity.rules || 'قوانین استفاده از امکانات رعایت شود.')}</div>
      </div>
    </div>` : ''}`;
  } else if (resvState.tab === 'list') {
    content = `<div class="card">
      <div class="card-head"><h3>رزروها</h3>
        <div class="row g6">
          ${pending.length ? `<span class="badge badge-amber">${M.fmtNum(pending.length)} در انتظار</span>` : ''}
          <button class="btn btn-xs btn-outline" data-act="resv.export">${M.icon('download', 12).__raw} CSV</button>
        </div>
      </div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>امکانات</th><th>واحد</th><th>تاریخ</th><th>ساعت</th><th>وضعیت</th><th>توضیح</th><th></th></tr></thead>
        <tbody>${
          reservations.length
            ? reservations
                .map((r) => {
                  const a = amenities.find((x) => x.id === r.amenityId);
                  const u = M.S.unit(r.unitId);
                  return `<tr>
                  <td><b>${M.esc(a ? a.name : '—')}</b></td>
                  <td>واحد ${M.fmtNum(u ? u.number : 0)}</td>
                  <td class="tiny">${M.jDate(r.date)}</td>
                  <td class="tiny ltr">${M.toFa(r.from)}–${M.toFa(r.to)}</td>
                  <td>${M.UI.badge(statusLabel[r.status] || r.status, statusTone[r.status] || 'neutral', { dot: true })}</td>
                  <td class="small truncate" style="max-width:160px">${M.esc(r.note || '—')}</td>
                  <td><div class="cell-actions">
                    ${r.status === 'pending' && M.Perm.can('reservations:manage')
                      ? `<button class="btn btn-xs btn-green" data-act="resv.decide" data-id="${r.id}" data-status="approved">تأیید</button>
                         <button class="btn btn-xs btn-danger" data-act="resv.decide" data-id="${r.id}" data-status="rejected">رد</button>`
                      : ''}
                  </div></td>
                </tr>`;
                })
                .join('')
            : `<tr><td colspan="7">${M.UI.empty({ icon: 'calendar', title: 'رزروی ثبت نشده' })}</td></tr>`
        }</tbody></table></div>
    </div>`;
  } else {
    content = `<div class="card">
      <div class="card-head"><h3>امکانات مشترک</h3>
        <button class="btn btn-sm btn-primary" data-act="amenity.new">${M.icon('plus', 14).__raw} امکانات جدید</button></div>
      <div class="list">${amenities
        .map(
          (a) => `<div class="list-row">
          <span class="avatar avatar-sm" style="background:var(--violet-soft);color:var(--violet)">${M.icon('calendar', 13).__raw}</span>
          <div class="lr-main"><div class="lr-title">${M.esc(a.name)}</div>
            <div class="lr-sub">${M.toFa(a.openFrom)}–${M.toFa(a.openTo)} · بازه ${M.fmtNum(a.slotMinutes)} دقیقه · ظرفیت ${M.fmtNum(a.capacity || 0)}</div></div>
          <b class="small">${a.fee ? M.fmtToman(a.fee) : 'رایگان'}</b>
          <button class="btn btn-icon btn-sm btn-ghost" data-act="amenity.edit" data-id="${a.id}">${M.icon('edit', 14).__raw}</button>
          <button class="btn btn-icon btn-sm btn-ghost" data-act="amenity.delete" data-id="${a.id}">${M.icon('trash', 14).__raw}</button>
        </div>`
        )
        .join('')}</div>
    </div>`;
  }

  return (
    M.View.pageHead({
      title: 'رزرو امکانات',
      subtitle: `${b.name} · ${M.fmtNum(amenities.length)} امکانات`,
      icon: 'calendar',
      actions: pending.length && M.Perm.can('reservations:manage')
        ? `<button class="btn btn-sm btn-primary" data-act="resv.tab" data-key="list">${M.icon('bell', 15).__raw} ${M.fmtNum(pending.length)} درخواست در انتظار</button>` : '',
    }) +
    tabs +
    content
  );
};

M.Actions['resv.tab'] = (data) => { resvState.tab = data.key; M.Router.render(); };
M.Actions['resv.pick'] = (data) => { resvState.amenityId = data.id; M.Router.render(); };
M.Actions['resv.date'] = (data) => { resvState.date = Number(data.ts); M.Router.render(); };

M.Actions['resv.pickSlot'] = (data) => {
  const b = M.H.b();
  const amenity = M.S.amenities(b.id).find((a) => a.id === resvState.amenityId);
  if (!amenity) return;
  M.UI.modal({
    title: 'ثبت درخواست رزرو',
    subtitle: `${amenity.name} — ${M.jDate(resvState.date)} ساعت ${M.toFa(data.from)} تا ${M.toFa(data.to)}`,
    body: `${amenity.fee ? `<div class="panel-soft mb12 row-b"><span class="small muted">هزینه رزرو</span><b>${M.fmtToman(amenity.fee)}</b></div>` : ''}
      ${M.UI.field({ label: 'توضیح (اختیاری)', name: 'note', type: 'textarea', rows: 2, placeholder: 'مثلاً جلسه خانوادگی' })}
      <div class="auth-note">${M.icon('info', 13).__raw} ${M.esc(amenity.rules || 'قوانین استفاده از امکانات رعایت شود.')}</div>`,
    footer: `<button class="btn btn-primary" data-ok>ارسال درخواست</button><button class="btn btn-ghost" data-no>انصراف</button>`,
    onMount(el, api) {
      el.querySelector('[data-no]').onclick = () => api.close();
      el.querySelector('[data-ok]').onclick = () => {
        const v = M.UI.formValues(el);
        const res = M.Book.request({
          amenityId: amenity.id, date: resvState.date, from: data.from, to: data.to,
          note: v.note, buildingId: b.id,
        });
        if (!res.ok) return M.toast(res.error, 'error');
        api.close();
        M.toast('درخواست رزرو ثبت شد و برای مدیر ارسال گردید.', 'success');
        resvState.tab = 'list';
        M.Router.render();
      };
    },
  });
};

M.Actions['resv.decide'] = (data) => {
  M.Book.decide(data.id, data.status);
  M.toast(data.status === 'approved' ? 'رزرو تأیید شد.' : 'رزرو رد شد.', 'success');
  M.Router.render();
};

M.Actions['resv.export'] = () => {
  const b = M.H.b();
  M.Export.csv(
    `reservations-${M.periodOf()}.csv`,
    ['امکانات', 'واحد', 'تاریخ', 'از', 'تا', 'وضعیت', 'توضیح'],
    M.S.reservations(b.id).map((r) => {
      const a = M.Store.state.amenities.find((x) => x.id === r.amenityId) || {};
      const u = M.S.unit(r.unitId) || {};
      return [a.name || '', u.number || '', M.jDate(r.date), r.from, r.to, r.status, r.note || ''];
    })
  );
};

M.Actions['amenity.new'] = () => amenityForm(null);
M.Actions['amenity.edit'] = (data) => amenityForm(data.id);
M.Actions['amenity.delete'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'این امکانات حذف شود؟', danger: true });
  if (!ok) return;
  M.Store.commit((s) => { s.amenities = s.amenities.filter((a) => a.id !== data.id); });
  M.Router.render();
};

function amenityForm(id) {
  const b = M.H.b();
  const a = id ? M.Store.state.amenities.find((x) => x.id === id) : null;
  M.UI.modal({
    title: a ? 'ویرایش امکانات' : 'امکانات جدید',
    body: `<form>
      ${M.UI.field({ label: 'نام', name: 'name', value: a ? a.name : '', required: true, placeholder: 'مثلاً سالن اجتماعات' })}
      <div class="form-grid">
        ${M.UI.field({ label: 'ساعت شروع', name: 'openFrom', value: a ? a.openFrom : '08:00', placeholder: '08:00' })}
        ${M.UI.field({ label: 'ساعت پایان', name: 'openTo', value: a ? a.openTo : '22:00', placeholder: '22:00' })}
        ${M.UI.field({ label: 'طول هر بازه (دقیقه)', name: 'slotMinutes', type: 'number', value: a ? a.slotMinutes : 60 })}
        ${M.UI.field({ label: 'هزینه (تومان)', name: 'fee', type: 'money', value: a ? a.fee : 0 })}
        ${M.UI.field({ label: 'ظرفیت (نفر)', name: 'capacity', type: 'number', value: a ? a.capacity : 10 })}
      </div>
      ${M.UI.field({ label: 'قوانین', name: 'rules', type: 'textarea', rows: 2, value: a ? a.rules : '' })}
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ذخیره</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.name) return M.toast('نام الزامی است.', 'error');
        M.Store.commit((s) => {
          const payload = {
            name: v.name, openFrom: v.openFrom, openTo: v.openTo,
            slotMinutes: Number(v.slotMinutes) || 60, fee: v.fee, rules: v.rules,
            capacity: Number(v.capacity) || 1, active: true,
          };
          if (a) Object.assign(s.amenities.find((x) => x.id === id), payload);
          else s.amenities.push({ id: M.uid('amn'), buildingId: b.id, ...payload });
        });
        api.close();
        M.toast('ذخیره شد.', 'success');
        M.Router.render();
      };
    },
  });
}

/* ------------------------------------------------------------------
   polls / assembly
   ------------------------------------------------------------------ */
M.Pages.polls = function pollsPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const gate = M.Perm.feature('polls');
  if (!gate.allowed) {
    return M.View.pageHead({ title: 'مجمع و رأی‌گیری', icon: 'vote', subtitle: b.name }) + M.View.planGate('polls', {
      title: 'مجمع آنلاین',
      desc: 'تصمیم‌های ساختمان را با نصاب قانونی، وزن رأی بر اساس ضریب شارژ و صورت‌جلسه آماده چاپ بگیرید.',
    });
  }
  const me = M.Auth.currentUser();
  const polls = M.S.polls(b.id);
  const open = polls.filter((p) => M.Vote.isOpen(p));
  const closed = polls.filter((p) => !M.Vote.isOpen(p));

  const pollCard = (p) => {
    const tally = M.Vote.tally(p);
    const myVote = p.votes.find((v) => v.userId === me.id);
    const isOpen = M.Vote.isOpen(p);
    return `<div class="card" style="border-right:3px solid ${isOpen ? 'var(--blue)' : 'var(--line-strong)'}">
      <div class="card-body">
        <div class="row-b mb8" style="align-items:flex-start;gap:12px">
          <div class="grow">
            <b style="font-size:15px">${M.esc(p.title)}</b>
            <div class="tiny muted mt4">${M.jDate(p.opensAt)} تا ${M.jDate(p.closesAt)} · نصاب ${M.fmtNum(p.quorumPercent)}٪ · وزن رأی: ${p.weighting === 'coefficient' ? 'ضریب شارژ' : 'هر واحد یک رأی'}</div>
          </div>
          ${isOpen ? M.UI.badge('باز', 'green', { dot: true }) : M.UI.badge('بسته', 'neutral')}
        </div>
        ${p.description ? `<p class="small" style="line-height:1.95">${M.esc(p.description)}</p>` : ''}
        <div class="col g8 mt12">
          ${tally.byOption
            .map((o) => {
              const percent = tally.votedWeight ? Math.round((o.weight / tally.votedWeight) * 100) : 0;
              const chosen = myVote && myVote.optionId === o.option.id;
              return `<div class="poll-option ${chosen ? 'on' : ''}" ${isOpen && M.Perm.can('polls:vote') ? `data-act="poll.vote" data-poll="${p.id}" data-option="${o.option.id}"` : ''}>
                <div class="po-fill" style="width:${percent}%"></div>
                <div class="po-inner">
                  <span style="width:16px;height:16px;border-radius:50%;border:2px solid ${chosen ? 'var(--blue)' : 'var(--line-strong)'};background:${chosen ? 'var(--blue)' : 'transparent'};flex:none"></span>
                  <span class="po-label">${M.esc(o.option.label)}</span>
                  <span class="po-val">${M.fmtNum(percent)}٪ · ${M.fmtNum(o.count)} رأی</span>
                </div>
              </div>`;
            })
            .join('')}
        </div>
        <div class="row-b mt12" style="border-top:1px dashed var(--line);padding-top:10px">
          <div class="tiny muted">مشارکت: ${M.fmtNum(tally.participation)}٪ (${M.fmtNum(tally.totalVotes)} رأی از ${M.fmtNum(tally.unitCount)} واحد)
            ${tally.quorumMet ? M.UI.badge('نصاب تکمیل', 'green') : M.UI.badge('نصاب تکمیل نشده', 'amber')}</div>
          <div class="row g6">
            ${M.Perm.can('polls:manage') && isOpen ? `<button class="link-btn" data-act="poll.close" data-id="${p.id}">بستن رأی‌گیری</button>` : ''}
            <button class="link-btn" data-act="poll.minutes" data-id="${p.id}">${M.icon('print', 12).__raw} صورت‌جلسه</button>
          </div>
        </div>
      </div>
    </div>`;
  };

  return (
    M.View.pageHead({
      title: 'مجمع و رأی‌گیری',
      subtitle: `${M.fmtNum(polls.length)} موضوع · ${M.fmtNum(open.length)} در جریان`,
      icon: 'vote',
      actions: `<button class="btn btn-primary btn-sm" data-act="poll.new">${M.icon('plus', 15).__raw} موضوع جدید</button>`,
    }) +
    (open.length ? `<div class="col g12 mb16">${open.map(pollCard).join('')}</div>` : '') +
    (closed.length
      ? `<div class="label mb8 mt16">بسته‌شده</div><div class="col g12">${closed.map(pollCard).join('')}</div>`
      : (!open.length ? `<div class="card card-pad">${M.UI.empty({ icon: 'vote', title: 'موضوعی برای رأی‌گیری نیست', desc: 'برای تصمیم‌های ساختمان مثل تعویض آسانسور یا بودجه سالانه، رأی‌گیری بسازید.', action: `<button class="btn btn-primary btn-sm" data-act="poll.new">ساخت رأی‌گیری</button>` })}</div>` : ''))
  );
};

M.Actions['poll.vote'] = (data) => {
  const res = M.Vote.vote(data.poll, data.option);
  if (!res.ok) return M.toast(res.error, 'error');
  M.toast('رأی شما ثبت شد.', 'success');
  M.Router.render();
};

M.Actions['poll.close'] = async (data) => {
  const ok = await M.UI.confirm({ title: 'بستن رأی‌گیری', message: 'پس از بستن، امکان رأی دادن وجود ندارد. ادامه می‌دهید؟', confirmText: 'بستن' });
  if (!ok) return;
  M.Vote.close(data.id);
  M.toast('رأی‌گیری بسته شد.', 'success');
  M.Router.render();
};

M.Actions['poll.new'] = () => {
  const b = M.H.b();
  let options = ['', ''];
  const renderOptions = () =>
    options
      .map(
        (o, i) => `<div class="row g8 mb8"><input class="input input-sm grow" data-opt="${i}" value="${M.attr(o)}" placeholder="گزینه ${M.fmtNum(i + 1)}"/>
        ${options.length > 2 ? `<button class="btn btn-icon btn-sm btn-ghost" data-delopt="${i}">${M.icon('x', 14).__raw}</button>` : ''}</div>`
      )
      .join('');

  M.UI.modal({
    title: 'موضوع رأی‌گیری جدید',
    size: 'wide',
    body: `<form>
      ${M.UI.field({ label: 'عنوان', name: 'title', required: true, placeholder: 'مثلاً تعویض درب پارکینگ' })}
      ${M.UI.field({ label: 'توضیحات', name: 'description', type: 'textarea', rows: 3 })}
      <div class="form-grid">
        ${M.UI.field({ label: 'نصاب (درصد)', name: 'quorum', type: 'number', value: 60 })}
        ${M.UI.field({ label: 'وزن رأی', name: 'weighting', type: 'select', options: [{ value: 'coefficient', label: 'بر اساس ضریب شارژ' }, { value: 'unit', label: 'هر واحد یک رأی' }] })}
        ${M.UI.field({ label: 'مدت رأی‌گیری (روز)', name: 'days', type: 'number', value: 7 })}
      </div>
      <label class="label">گزینه‌ها</label>
      <div id="optWrap">${renderOptions()}</div>
      <button type="button" class="btn btn-sm btn-soft" id="addOpt">${M.icon('plus', 13).__raw} گزینه جدید</button>
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ایجاد رأی‌گیری</button><button class="btn btn-ghost" data-cancel>انصراف</button>`,
    onMount(el, api) {
      const wrap = el.querySelector('#optWrap');
      const sync = () => M.$$('[data-opt]', el).forEach((inp) => (options[Number(inp.dataset.opt)] = inp.value));
      el.querySelector('#addOpt').onclick = () => { sync(); options.push(''); wrap.innerHTML = renderOptions(); bindDel(); };
      function bindDel() {
        M.$$('[data-delopt]', el).forEach((btn) => {
          btn.onclick = () => { sync(); options.splice(Number(btn.dataset.delopt), 1); wrap.innerHTML = renderOptions(); bindDel(); };
        });
      }
      bindDel();
      el.querySelector('[data-cancel]').onclick = () => api.close();
      el.querySelector('[data-save]').onclick = () => {
        sync();
        const v = M.UI.formValues(el);
        const res = M.Vote.create({
          buildingId: b.id, title: v.title, description: v.description,
          options, quorumPercent: Number(v.quorum) || 50, weighting: v.weighting,
          opensAt: Date.now(), closesAt: Date.now() + (Number(v.days) || 7) * 86400000,
        });
        if (!res.ok) return M.toast(res.error, 'error');
        api.close();
        M.toast('رأی‌گیری ایجاد شد.', 'success');
        M.Router.render();
      };
    },
  });
};

M.Actions['poll.minutes'] = (data) => {
  const p = M.Store.state.polls.find((x) => x.id === data.id);
  const b = M.S.building(p.buildingId);
  const tally = M.Vote.tally(p);
  M.Print.show({
    title: 'صورتجلسه رأی‌گیری',
    html: M.Print.reportDoc({
      building: b,
      title: 'صورتجلسه مجمع عمومی',
      subtitle: p.title,
      sections: [
        { type: 'text', title: 'شرح موضوع', text: p.description || p.title },
        { type: 'totals', title: 'بازه رأی‌گیری', value: `${M.jDate(p.opensAt)} تا ${M.jDate(p.closesAt)}` },
        { type: 'totals', title: 'نصاب مورد نیاز', value: `${M.fmtNum(p.quorumPercent)} درصد` },
        { type: 'totals', title: 'مشارکت', value: `${M.fmtNum(tally.participation)} درصد (${M.fmtNum(tally.totalVotes)} رأی)` },
        { type: 'totals', title: 'نتیجه نصاب', value: tally.quorumMet ? 'تکمیل شده' : 'تکمیل نشده' },
        {
          type: 'table', title: 'نتیجه آرا',
          columns: ['گزینه', 'تعداد رأی', 'درصد'],
          rows: tally.byOption.map((o) => [o.option.label, M.fmtNum(o.count), M.fmtNum(tally.votedWeight ? Math.round((o.weight / tally.votedWeight) * 100) : 0) + '٪']),
        },
        ...(p.minutes ? [{ type: 'text', title: 'ملاحظات', text: p.minutes }] : []),
      ],
    }),
  });
};

/* ------------------------------------------------------------------
   documents
   ------------------------------------------------------------------ */
const docState = { cat: 'all', q: '' };

M.Pages.documents = function documentsPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const all = M.S.documents(b.id).sort((x, y) => y.at - x.at);
  const list = all.filter((d) => {
    const cat = docState.cat === 'all' || d.category === docState.cat;
    const hit = M.search(d.title, docState.q) || (d.tags || []).some((t) => M.search(t, docState.q));
    return cat && hit;
  });
  const iconFor = (mime) => (mime && mime.startsWith('image') ? 'image' : 'file');

  return (
    M.View.pageHead({
      title: 'اسناد و مدارک',
      subtitle: `${M.fmtNum(all.length)} سند · ${M.fmtBytes(M.sum(all, (d) => d.size || 0))}`,
      icon: 'folder',
      actions: `<button class="btn btn-primary btn-sm" data-act="doc.upload">${M.icon('upload', 15).__raw} بارگذاری سند</button>`,
    }) +
    `<div class="filters">
      ${M.View.searchBox({ placeholder: 'جستجوی نام سند یا برچسب…', value: docState.q, id: 'docQ' })}
      <div class="seg">
        <button class="${docState.cat === 'all' ? 'on' : ''}" data-act="doc.filter" data-v="all">همه</button>
        ${M.C.DOC_CATEGORIES.map((c) => `<button class="${docState.cat === c.key ? 'on' : ''}" data-act="doc.filter" data-v="${c.key}">${c.label}</button>`).join('')}
      </div>
    </div>
    ${
      list.length
        ? `<div class="doc-grid">${list
            .map((d) => {
              const src = d.fileId ? M.Files.get(d.fileId) : null;
              return `<div class="doc-card" data-act="doc.open" data-id="${d.id}">
              <div class="doc-thumb">${src && (d.mime || '').startsWith('image') ? `<img src="${src}"/>` : M.icon(iconFor(d.mime), 30).__raw}</div>
              <div class="doc-info">
                <div class="di-name truncate">${M.esc(d.title)}</div>
                <div class="di-meta">${M.label('DOC_CATEGORIES', d.category)} · ${M.fmtBytes(d.size || 0)}</div>
                <div class="di-meta">${M.jDate(d.at)}</div>
              </div>
            </div>`;
            })
            .join('')}</div>`
        : `<div class="card card-pad">${M.UI.empty({
            icon: 'folder',
            title: 'سندی بارگذاری نشده',
            desc: 'صورتجلسه، قراردادها، بیمه‌نامه و نقشه‌های ساختمان را اینجا نگه دارید تا همیشه در دسترس باشند.',
            action: `<button class="btn btn-primary btn-sm" data-act="doc.upload">بارگذاری اولین سند</button>`,
          })}</div>`
    }`
  );
};

M.Actions['doc.filter'] = (data) => { docState.cat = data.v; M.Router.render(); };

M.Actions['doc.upload'] = () => {
  const b = M.H.b();
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*,.pdf,.doc,.docx,.xls,.xlsx';
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    const saved = await M.Files.fromFile(file, 5);
    if (!saved) return;
    M.UI.modal({
      title: 'ثبت سند',
      subtitle: file.name,
      body: `${M.UI.field({ label: 'عنوان سند', name: 'title', value: file.name.replace(/\.[^.]+$/, '') })}
        ${M.UI.field({ label: 'دسته', name: 'category', type: 'select', options: M.C.DOC_CATEGORIES.map((c) => ({ value: c.key, label: c.label })) })}
        ${M.UI.field({ label: 'برچسب‌ها (با کاما جدا کنید)', name: 'tags', placeholder: 'مجمع, سالانه' })}`,
      footer: `<button class="btn btn-primary" data-save>ثبت</button>`,
      onMount(el, api) {
        el.querySelector('[data-save]').onclick = () => {
          const v = M.UI.formValues(el);
          M.Store.commit((s) => {
            s.documents.unshift({
              id: M.uid('doc'), buildingId: b.id, title: v.title || file.name,
              category: v.category, fileId: saved.id, size: saved.size, mime: saved.mime,
              uploadedBy: (M.Auth.session() || {}).userId, at: Date.now(),
              tags: v.tags ? v.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
            });
          });
          api.close();
          M.toast('سند ثبت شد.', 'success');
          M.Router.render();
        };
      },
    });
  };
  input.click();
};

M.Actions['doc.open'] = (data) => {
  const d = M.Store.state.documents.find((x) => x.id === data.id);
  if (!d) return;
  const src = d.fileId ? M.Files.get(d.fileId) : null;
  const isImage = src && (d.mime || '').startsWith('image');
  M.UI.modal({
    title: d.title,
    subtitle: `${M.label('DOC_CATEGORIES', d.category)} · ${M.fmtBytes(d.size || 0)} · ${M.jDate(d.at)}`,
    size: 'wide',
    body: src
      ? isImage
        ? `<img src="${src}" style="width:100%;border-radius:10px;border:1px solid var(--line)"/>`
        : `<iframe src="${src}" style="width:100%;height:65vh;border:1px solid var(--line);border-radius:10px"></iframe>`
      : `<div class="panel-soft center" style="padding:30px">
          ${M.icon('file', 32).__raw}
          <p class="small muted mt8">این سند نمونه است و فایل واقعی ندارد. برای جایگزینی، سند را دوباره بارگذاری کنید.</p>
        </div>`,
    footer: `${src ? `<a class="btn btn-outline btn-sm" href="${src}" download="${M.attr(d.title)}">${M.icon('download', 15).__raw} دانلود</a>` : ''}
      <span class="grow"></span>
      <button class="btn btn-danger btn-sm" data-act="doc.delete" data-id="${d.id}">${M.icon('trash', 14).__raw} حذف</button>`,
  });
};

M.Actions['doc.delete'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'این سند حذف شود؟', danger: true });
  if (!ok) return;
  const d = M.Store.state.documents.find((x) => x.id === data.id);
  if (d && d.fileId) M.Files.remove(d.fileId);
  M.Store.commit((s) => { s.documents = s.documents.filter((x) => x.id !== data.id); });
  M.UI.modal && document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove());
  M.toast('سند حذف شد.', 'success');
  M.Router.render();
};

/* ------------------------------------------------------------------
   assets & maintenance
   ------------------------------------------------------------------ */
M.Pages.assets = function assetsPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const assets = M.S.assets(b.id);
  const due = assets.filter((a) => a.nextServiceAt && a.nextServiceAt < Date.now() + 30 * 86400000);
  const overdue = assets.filter((a) => a.nextServiceAt && a.nextServiceAt < Date.now());
  const totalCost = M.sum(assets, (a) => a.cost || 0);

  return (
    M.View.pageHead({
      title: 'تجهیزات و سرویس دوره‌ای',
      subtitle: `${M.fmtNum(assets.length)} تجهیزات · ${M.fmtNum(due.length)} سرویس نزدیک`,
      icon: 'wrench',
      actions: `<button class="btn btn-primary btn-sm" data-act="asset.new">${M.icon('plus', 15).__raw} تجهیزات جدید</button>`,
    }) +
    `<div class="kpi-grid">
      ${M.UI.kpi({ label: 'تجهیزات ثبت‌شده', value: M.fmtNum(assets.length), icon: 'box', sub: `${M.fmtNum(M.S.serviceLogs.length || 0)} سرویس ثبت‌شده` })}
      ${M.UI.kpi({ label: 'سرویس عقب‌افتاده', value: M.fmtNum(overdue.length), icon: 'alert', tone: overdue.length ? 'red' : 'green' })}
      ${M.UI.kpi({ label: 'سرویس تا ۳۰ روز', value: M.fmtNum(due.length), icon: 'clock', tone: 'amber' })}
      ${M.UI.kpi({ label: 'هزینه نگهداری', value: M.fmtMoney(totalCost), icon: 'wallet', tone: 'teal' })}
    </div>
    ${overdue.length ? `<div class="ad-banner" style="border-color:var(--danger);background:var(--danger-soft)">
      <span class="ad-ico" style="color:var(--danger)">${M.icon('alert', 17).__raw}</span>
      <div class="ad-text"><b>${M.fmtNum(overdue.length)} تجهیزات نیاز به سرویس فوری دارند</b>${overdue.map((a) => a.name).join('، ')}</div>
    </div>` : ''}
    <div class="grid grid-2">
      ${assets
        .map((a) => {
          const logs = M.S.serviceLogs(a.id);
          const days = a.nextServiceAt ? M.daysUntil(a.nextServiceAt) : null;
          return `<div class="card">
          <div class="card-head">
            <div class="row g8">
              <span class="avatar avatar-sm" style="background:var(--teal-soft);color:var(--teal)">${M.icon((M.C.ASSET_TYPES.find((t) => t.key === a.type) || {}).icon || 'box', 13).__raw}</span>
              <div><div style="font-size:13.5px;font-weight:800">${M.esc(a.name)}</div>
              <div class="tiny muted">${M.label('ASSET_TYPES', a.type)} · ${M.esc(a.vendor || '')}</div></div>
            </div>
            <div class="row g4">
              <button class="btn btn-icon btn-sm btn-ghost" data-act="asset.edit" data-id="${a.id}">${M.icon('edit', 14).__raw}</button>
              <button class="btn btn-icon btn-sm btn-ghost" data-act="asset.service" data-id="${a.id}" title="ثبت سرویس">${M.icon('wrench', 14).__raw}</button>
            </div>
          </div>
          <div class="card-body">
            <div class="row-b small"><span class="muted">شماره سریال</span><b class="mono ltr">${M.esc(a.serial || '—')}</b></div>
            <div class="row-b small mt4"><span class="muted">نصب</span><b>${M.jDate(a.installDate)}</b></div>
            <div class="row-b small mt4"><span class="muted">گارانتی</span><b>${a.warrantyUntil ? (M.daysUntil(a.warrantyUntil) > 0 ? M.countdown(a.warrantyUntil) : 'منقضی') : '—'}</b></div>
            <div class="row-b small mt4"><span class="muted">آخرین سرویس</span><b>${a.lastServiceAt ? M.jDate(a.lastServiceAt) : '—'}</b></div>
            <div class="mt12">
              <div class="row-b tiny mb4"><span class="muted">سرویس بعدی</span>
                <b class="${days !== null && days < 0 ? '' : ''}" style="color:${days !== null && days < 0 ? 'var(--danger)' : days !== null && days < 15 ? 'var(--amber)' : 'var(--green)'}">${a.nextServiceAt ? M.jDate(a.nextServiceAt) : '—'}</b></div>
              ${days !== null ? M.UI.progress(Math.max(0, Math.min(100, 100 - (days / Math.max(1, a.serviceIntervalDays)) * 100)), days < 0 ? 'red' : days < 15 ? 'amber' : 'green') : ''}
            </div>
            ${logs.length ? `<div class="mt12 tiny muted">آخرین: ${M.jDate(logs[0].date)} — ${M.esc(logs[0].title)} (${M.fmtToman(logs[0].cost)})</div>` : ''}
          </div>
        </div>`;
        })
        .join('')}
    </div>`
  );
};

M.Actions['asset.new'] = () => assetForm(null);
M.Actions['asset.edit'] = (data) => assetForm(data.id);

function assetForm(id) {
  const b = M.H.b();
  const a = id ? M.Store.state.assets.find((x) => x.id === id) : null;
  M.UI.modal({
    title: a ? 'ویرایش تجهیزات' : 'تجهیزات جدید',
    body: `<form>
      ${M.UI.field({ label: 'نام', name: 'name', value: a ? a.name : '', required: true, placeholder: 'مثلاً آسانسور بلوک A' })}
      <div class="form-grid">
        ${M.UI.field({ label: 'نوع', name: 'type', type: 'select', value: a ? a.type : 'elevator', options: M.C.ASSET_TYPES.map((t) => ({ value: t.key, label: t.label })) })}
        ${M.UI.field({ label: 'شماره سریال', name: 'serial', value: a ? a.serial : '' })}
        ${M.UI.field({ label: 'شرکت پیمانکار', name: 'vendor', value: a ? a.vendor : '' })}
        ${M.UI.field({ label: 'دوره سرویس (روز)', name: 'interval', type: 'number', value: a ? a.serviceIntervalDays : 90 })}
        ${M.UI.field({ label: 'هزینه سرویس (تومان)', name: 'cost', type: 'money', value: a ? a.cost : 0 })}
      </div>
      ${M.UI.field({ label: 'توضیحات', name: 'notes', type: 'textarea', rows: 2, value: a ? a.notes : '' })}
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ذخیره</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.name) return M.toast('نام الزامی است.', 'error');
        const interval = Number(v.interval) || 90;
        M.Store.commit((s) => {
          if (a) {
            const t = s.assets.find((x) => x.id === id);
            Object.assign(t, {
              name: v.name, type: v.type, serial: v.serial, vendor: v.vendor,
              serviceIntervalDays: interval, cost: v.cost, notes: v.notes,
              nextServiceAt: (t.lastServiceAt || Date.now()) + interval * 86400000,
            });
          } else {
            const now = Date.now();
            s.assets.push({
              id: M.uid('ast'), buildingId: b.id, name: v.name, type: v.type, serial: v.serial,
              vendor: v.vendor, installDate: now, warrantyUntil: now + 365 * 86400000,
              serviceIntervalDays: interval, lastServiceAt: null,
              nextServiceAt: now + interval * 86400000, cost: v.cost, notes: v.notes,
            });
          }
        });
        api.close();
        M.toast('ذخیره شد.', 'success');
        M.Router.render();
      };
    },
  });
}

M.Actions['asset.service'] = (data) => {
  const a = M.Store.state.assets.find((x) => x.id === data.id);
  M.UI.modal({
    title: 'ثبت سرویس',
    subtitle: a.name,
    body: `<form>
      ${M.UI.field({ label: 'عنوان سرویس', name: 'title', value: 'سرویس دوره‌ای', required: true })}
      ${M.UI.field({ label: 'هزینه (تومان)', name: 'cost', type: 'money', value: a.cost || 0 })}
      ${M.UI.field({ label: 'پیمانکار', name: 'vendor', value: a.vendor || '' })}
      ${M.UI.dateField({ label: 'تاریخ سرویس', name: 'date', value: Date.now() })}
      ${M.UI.field({ label: 'توضیحات', name: 'notes', type: 'textarea', rows: 2 })}
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ثبت و به‌روزرسانی</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        const date = M.UI.readDate(el, 'date');
        M.Store.commit((s) => {
          const t = s.assets.find((x) => x.id === a.id);
          t.lastServiceAt = date;
          t.nextServiceAt = date + (t.serviceIntervalDays || 90) * 86400000;
          s.serviceLogs.unshift({
            id: M.uid('srv'), assetId: a.id, buildingId: a.buildingId, date,
            title: v.title, cost: v.cost, vendor: v.vendor, notes: v.notes, nextDue: t.nextServiceAt,
          });
        });
        api.close();
        M.toast('سرویس ثبت شد.', 'success');
        M.Router.render();
      };
    },
  });
};

/* ------------------------------------------------------------------
   staff
   ------------------------------------------------------------------ */
M.Pages.staff = function staffPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const staff = M.S.staff(b.id);
  const payroll = M.sum(staff.filter((s) => s.salary > 0), (s) => s.salary);
  return (
    M.View.pageHead({
      title: 'کارکنان و پیمانکاران',
      subtitle: `${M.fmtNum(staff.length)} نفر · مجموع حقوق ماهانه ${M.fmtToman(payroll)}`,
      icon: 'users',
      actions: `<button class="btn btn-primary btn-sm" data-act="staff.new">${M.icon('plus', 15).__raw} افزودن</button>`,
    }) +
    `<div class="card">
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>نام</th><th>سمت</th><th>موبایل</th><th>حقوق ماهانه</th><th>شروع همکاری</th><th>وضعیت</th><th></th></tr></thead>
        <tbody>${staff
          .map(
            (s) => `<tr>
          <td><div class="row g8">${M.UI.avatar(s.name, { size: 'avatar-sm' })}
            <b>${M.esc(s.name)}</b></div></td>
          <td>${M.esc(s.role)}</td>
          <td class="ltr tiny">${M.toFa(s.phone || '—')}</td>
          <td class="num">${s.salary ? M.fmtMoney(s.salary) : '—'}</td>
          <td class="tiny">${M.jDate(s.startDate)}</td>
          <td>${s.active ? M.UI.badge('فعال', 'green', { dot: true }) : M.UI.badge('غیرفعال', 'neutral')}</td>
          <td><div class="cell-actions">
            <button class="btn btn-icon btn-sm btn-ghost" data-act="staff.edit" data-id="${s.id}">${M.icon('edit', 14).__raw}</button>
            <button class="btn btn-icon btn-sm btn-ghost" data-act="staff.delete" data-id="${s.id}">${M.icon('trash', 14).__raw}</button>
          </div></td>
        </tr>`
          )
          .join('')}</tbody>
      </table></div>
      ${!staff.length ? M.UI.empty({ icon: 'users', title: 'کارمندی ثبت نشده', desc: 'سرایدار، نیروی نظافت و پیمانکاران را اضافه کنید.' }) : ''}
    </div>
    <div class="card mt16">
      <div class="card-head"><h3>دسترسی همکاران به پنل</h3></div>
      <div class="list">${M.Store.state.users
        .filter((u) => ['accountant', 'staff'].includes(u.role) && (u.buildingIds || []).includes(b.id))
        .map(
          (u) => `<div class="list-row">
          ${M.UI.avatar(u.name, { size: 'avatar-sm', color: u.avatarColor })}
          <div class="lr-main"><div class="lr-title">${M.esc(u.name)}</div><div class="lr-sub">${M.label('ROLES', u.role)} · ${M.toFa(u.mobile)}</div></div>
          ${M.UI.badge(M.label('ROLES', u.role), u.role === 'accountant' ? 'teal' : 'amber')}
        </div>`
        )
        .join('') || `<div class="list-row"><div class="tiny muted">همکار دیگری دسترسی ندارد. حسابدار و سرایدار می‌توانند با شماره موبایل خود وارد شوند.</div></div>`}</div>
    </div>`
  );
};

M.Actions['staff.new'] = () => staffForm(null);
M.Actions['staff.edit'] = (data) => staffForm(data.id);
M.Actions['staff.delete'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'این کارمند حذف شود؟', danger: true });
  if (!ok) return;
  M.Store.commit((s) => { s.staff = s.staff.filter((x) => x.id !== data.id); });
  M.Router.render();
};

function staffForm(id) {
  const b = M.H.b();
  const s = id ? M.Store.state.staff.find((x) => x.id === id) : null;
  M.UI.modal({
    title: s ? 'ویرایش کارمند' : 'کارمند جدید',
    body: `<form>
      ${M.UI.field({ label: 'نام', name: 'name', value: s ? s.name : '', required: true })}
      ${M.UI.field({ label: 'سمت', name: 'role', value: s ? s.role : '', placeholder: 'سرایدار، نظافتچی، پیمانکار…' })}
      <div class="form-grid">
        ${M.UI.field({ label: 'موبایل', name: 'phone', type: 'tel', value: s ? s.phone : '', attrs: 'maxlength="11"' })}
        ${M.UI.field({ label: 'حقوق ماهانه (تومان)', name: 'salary', type: 'money', value: s ? s.salary : 0 })}
      </div>
      ${M.UI.dateField({ label: 'تاریخ شروع', name: 'startDate', value: s ? s.startDate : Date.now() })}
      <label class="check"><input type="checkbox" name="active" ${!s || s.active ? 'checked' : ''}><span>فعال</span></label>
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ذخیره</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.name) return M.toast('نام الزامی است.', 'error');
        M.Store.commit((st) => {
          const payload = { name: v.name, role: v.role, phone: M.toEn(v.phone || ''), salary: v.salary, startDate: M.UI.readDate(el, 'startDate'), active: v.active };
          if (s) Object.assign(st.staff.find((x) => x.id === id), payload);
          else st.staff.push({ id: M.uid('stf'), buildingId: b.id, ...payload });
        });
        api.close();
        M.toast('ذخیره شد.', 'success');
        M.Router.render();
      };
    },
  });
}

/* ------------------------------------------------------------------
   settings
   ------------------------------------------------------------------ */
const setState = { tab: 'general' };

M.Pages.settings = function settingsPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const user = M.Auth.currentUser();
  const settings = M.Store.state.settings;
  const tabsList = [
    ['general', 'اطلاعات ساختمان', 'building'],
    ['billing', 'تنظیمات مالی', 'calculator'],
    ['access', 'دسترسی ساکنین', 'shield'],
    ['integrations', 'یکپارچه‌سازی', 'sliders'],
    ['plan', 'پلن و اشتراک', 'crown'],
    ['account', 'حساب من', 'user'],
    ['data', 'داده و پشتیبان', 'database'],
  ];

  let body = '';
  if (setState.tab === 'general') {
    body = `<div class="card"><div class="card-head"><h3>اطلاعات ساختمان</h3></div>
      <div class="card-body"><form id="bldForm">
        <div class="form-grid">
          ${M.UI.field({ label: 'نام ساختمان', name: 'name', value: b.name, required: true })}
          ${M.UI.field({ label: 'شهر', name: 'city', value: b.city })}
          <div class="span-2">${M.UI.field({ label: 'نشانی', name: 'address', type: 'textarea', rows: 2, value: b.address })}</div>
          ${M.UI.field({ label: 'منطقه', name: 'district', value: b.district })}
          ${M.UI.field({ label: 'کد پستی', name: 'postalCode', value: b.postalCode })}
          ${M.UI.field({ label: 'سال ساخت', name: 'builtYear', type: 'number', value: b.builtYear })}
          ${M.UI.field({ label: 'تعداد طبقات', name: 'floors', type: 'number', value: b.floors })}
          ${M.UI.field({ label: 'متراژ کل (متر مربع)', name: 'totalArea', type: 'number', value: b.totalArea })}
        </div>
      </form></div>
      <div class="card-foot"><button class="btn btn-primary" data-act="settings.saveBuilding">${M.icon('check', 15).__raw} ذخیره تغییرات</button></div>
    </div>
    <div class="card mt16"><div class="card-head"><h3>کدهای دسترسی</h3></div>
      <div class="card-body">
        <div class="grid grid-2" style="gap:12px">
          <div class="panel-soft">
            <div class="tiny muted mb4">کد ساختمان (ورود ساکنین)</div>
            <div class="row g8"><span class="code-pill" style="font-size:15px">${M.toFa(b.code)}</span>${M.UI.copyBtn(b.code)}</div>
          </div>
          <div class="panel-soft">
            <div class="tiny muted mb4">کد طلایی (ورود مدیر)</div>
            <div class="row g8"><span class="code-pill" style="font-size:15px">${M.toFa(b.goldCode)}</span>${M.UI.copyBtn(b.goldCode)}</div>
          </div>
        </div>
        <div class="row g8 mt12">
          <button class="btn btn-outline btn-sm" data-act="settings.regenCode">${M.icon('refresh', 14).__raw} تغییر کد ساختمان</button>
          <button class="btn btn-outline btn-sm" data-act="settings.regenGold">${M.icon('key', 14).__raw} تغییر کد طلایی</button>
          <button class="btn btn-outline btn-sm" data-act="settings.invite">${M.icon('qr', 14).__raw} پوستر دعوت ساکنین</button>
        </div>
      </div>
    </div>`;
  } else if (setState.tab === 'billing') {
    body = `<div class="card"><div class="card-head"><h3>تنظیمات مالی</h3></div>
      <div class="card-body"><form id="billForm">
        <div class="form-grid">
          ${M.UI.field({ label: 'روش پیش‌فرض تقسیم', name: 'method', type: 'select', value: b.billingConfig.method, options: [
            { value: 'equal', label: 'مساوی' }, { value: 'area', label: 'متراژ' }, { value: 'coefficient', label: 'ضریب شارژ' },
          ] })}
          ${M.UI.field({ label: 'روز سررسید', name: 'dueDay', type: 'number', value: b.billingConfig.dueDay })}
          ${M.UI.field({ label: 'مهلت تنفس (روز)', name: 'graceDays', type: 'number', value: b.billingConfig.graceDays })}
          ${M.UI.field({ label: 'درصد جریمه دیرکرد', name: 'penaltyRate', type: 'number', value: b.billingConfig.penaltyRate, attrs: 'step="0.1"' })}
        </div>
        <div class="toggle-row">
          <div><div class="tr-title">صدور خودکار شارژ</div><div class="tr-sub">در ابتدای هر ماه فاکتورها به‌صورت خودکار ساخته شوند.</div></div>
          <label class="switch"><input type="checkbox" name="autoInvoice" ${b.billingConfig.autoInvoice ? 'checked' : ''}/><span class="track"></span></label>
        </div>
      </form></div>
      <div class="card-foot"><button class="btn btn-primary" data-act="settings.saveBilling">ذخیره</button></div>
    </div>`;
  } else if (setState.tab === 'access') {
    const s = b.settings;
    const row = (name, title, sub, value) => `<div class="toggle-row">
      <div><div class="tr-title">${title}</div><div class="tr-sub">${sub}</div></div>
      <label class="switch"><input type="checkbox" data-setting="${name}" ${value ? 'checked' : ''}/><span class="track"></span></label>
    </div>`;
    body = `<div class="card"><div class="card-head"><h3>دسترسی ساکنین</h3></div>
      <div class="card-body">
        ${row('allowResidentChat', 'گفتگوی ساکنین', 'ساکنین بتوانند در گفتگوی ساختمان پیام بگذارند.', s.allowResidentChat)}
        ${row('allowResidentTickets', 'ثبت خرابی', 'ساکنین بتوانند درخواست و خرابی ثبت کنند.', s.allowResidentTickets)}
        ${row('allowResidentReservations', 'رزرو امکانات', 'ساکنین بتوانند سالن و پارکینگ مهمان رزرو کنند.', s.allowResidentReservations)}
        ${row('allowResidentDocs', 'مشاهده اسناد', 'ساکنین اسناد ساختمان را ببینند.', s.allowResidentDocs)}
        ${row('maskPhones', 'مخفی‌کردن شماره‌ها', 'شماره موبایل ساکنین در فهرست‌ها پوشیده شود.', s.maskPhones)}
        ${row('lateFee', 'اعمال جریمه دیرکرد', 'برای فاکتورهای معوق جریمه محاسبه شود.', s.lateFee)}
      </div>
    </div>
    <div class="card mt16"><div class="card-head"><h3>همکاران با دسترسی پنل</h3></div>
      <div class="list">${M.Store.state.users
        .filter((u) => u.role !== 'resident' && u.role !== 'owner' && (u.buildingIds || []).includes(b.id))
        .map(
          (u) => `<div class="list-row">${M.UI.avatar(u.name, { size: 'avatar-sm', color: u.avatarColor })}
          <div class="lr-main"><div class="lr-title">${M.esc(u.name)}</div><div class="lr-sub">${M.toFa(u.mobile)}</div></div>
          ${M.UI.badge(M.label('ROLES', u.role), u.role === 'manager' ? 'blue' : u.role === 'accountant' ? 'teal' : 'amber')}
          ${u.role !== 'manager' ? `<button class="btn btn-xs btn-danger" data-act="settings.removeStaff" data-id="${u.id}">حذف دسترسی</button>` : ''}
        </div>`
        )
        .join('')}</div>
      <div class="card-foot"><button class="btn btn-sm btn-primary" data-act="settings.addStaff">${M.icon('plus', 14).__raw} افزودن همکار</button></div>
    </div>`;
  } else if (setState.tab === 'integrations') {
    body = `<div class="card"><div class="card-head"><h3>درگاه پرداخت و پیامک</h3></div>
      <div class="card-body"><form id="intForm">
        <div class="label mb8">${M.icon('card', 14).__raw} زرین‌پال</div>
        ${M.UI.field({ label: 'Merchant ID', name: 'zarinpalMerchant', value: settings.zarinpalMerchant, placeholder: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx', attrs: 'dir="ltr"' })}
        <label class="check mb16"><input type="checkbox" name="zarinpalSandbox" ${settings.zarinpalSandbox ? 'checked' : ''}><span>استفاده از محیط سندباکس (تست)</span></label>
        <div class="label mb8">${M.icon('sms', 14).__raw} کاوه‌نگار</div>
        ${M.UI.field({ label: 'API Key', name: 'kavenegarKey', value: settings.kavenegarKey, placeholder: 'کلید سرویس پیامک', attrs: 'dir="ltr"' })}
        ${M.UI.field({ label: 'شماره فرستنده', name: 'kavenegarSender', value: settings.kavenegarSender, attrs: 'dir="ltr"' })}
        ${M.UI.field({ label: 'هزینه هر پیامک (تومان)', name: 'smsPrice', type: 'money', value: settings.smsPrice })}
        <label class="check"><input type="checkbox" name="kavenegarSandbox" ${settings.kavenegarSandbox ? 'checked' : ''}><span>حالت سندباکس پیامک (بدون ارسال واقعی)</span></label>
      </form></div>
      <div class="card-foot"><button class="btn btn-primary" data-act="settings.saveIntegrations">ذخیره</button></div>
    </div>
    <div class="auth-note mt16">${M.icon('shield', 14).__raw} کلیدها فقط در مرورگر شما ذخیره می‌شوند. برای محیط عملیاتی، این مقادیر را در فایل <b class="ltr">.env</b> سرور قرار دهید.</div>`;
  } else if (setState.tab === 'plan') {
    const premium = M.Perm.planLabel(b) === 'برتر';
    body = `<div class="plan-card">
      <div class="row-b" style="align-items:flex-start;gap:14px">
        <div>
          <div class="price-tag">پلن فعلی</div>
          <div class="price-amount" style="font-size:26px">${premium ? 'پلن برتر' : 'پلن رایگان'}</div>
          <div class="price-note">${premium ? `اعتبار تا ${M.jDate(b.planExpiresAt)}` : `تا ${M.fmtNum(M.C.PLANS.free.unitLimit)} واحد، همراه تبلیغ`}</div>
        </div>
        ${premium ? M.UI.badge('فعال', 'green', { dot: true }) : `<button class="btn btn-gold" data-act="shell.upgrade">${M.icon('crown', 15).__raw} ارتقا</button>`}
      </div>
      <div class="plan-features">
        ${Object.values(M.C.FEATURES).map((f) => `<div>${M.icon(premium || f.minPlan === 'free' ? 'checkCircle' : 'lock', 14).__raw}<span>${M.esc(f.label)}</span></div>`).join('')}
      </div>
      ${premium ? `<div class="row g8 mt16"><button class="btn btn-outline btn-sm" data-act="shell.upgrade">${M.icon('refresh', 14).__raw} تمدید اشتراک</button>
        <button class="btn btn-ghost btn-sm" data-act="settings.downgrade">بازگشت به پلن رایگان</button></div>` : ''}
    </div>
    <div class="card mt16"><div class="card-head"><h3>مصرف پلن</h3></div>
      <div class="card-body">
        ${(() => {
          const used = M.S.units(b.id).length;
          const limit = premium ? used : M.C.PLANS.free.unitLimit;
          return `<div class="row-b small mb8"><span class="muted">واحدهای استفاده‌شده</span><b>${M.fmtNum(used)}${premium ? '' : ' از ' + M.fmtNum(limit)}</b></div>
            ${premium ? '' : M.UI.progress((used / limit) * 100, used >= limit ? 'red' : 'blue')}`;
        })()}
        <div class="row-b small mt12"><span class="muted">اعتبار پیامک</span><b>${M.fmtToman(M.Sms.balance())}</b></div>
        <div class="row-b small mt4"><span class="muted">ساختمان‌های تحت مدیریت</span><b>${M.fmtNum(M.S.buildingsOf(user.id).length)}</b></div>
      </div>
    </div>`;
  } else if (setState.tab === 'account') {
    body = `<div class="card"><div class="card-head"><h3>حساب کاربری</h3></div>
      <div class="card-body">
        <div class="row g12 mb16">
          ${M.UI.avatar(user.name, { size: 'avatar-lg', color: user.avatarColor })}
          <div><div style="font-weight:800">${M.esc(user.name)}</div>
          <div class="small muted">${M.label('ROLES', user.role)} · <span class="ltr">${M.toFa(user.mobile)}</span></div></div>
        </div>
        <form id="profileForm">
          <div class="form-grid">
            ${M.UI.field({ label: 'نام نمایشی', name: 'name', value: user.name })}
            ${M.UI.field({ label: 'ایمیل', name: 'email', type: 'email', value: user.email || '' })}
          </div>
        </form>
        <hr class="divider"/>
        <div class="label mb8">تغییر رمز عبور</div>
        <form id="pwdForm">
          <div class="form-grid">
            ${M.UI.field({ label: 'رمز فعلی', name: 'old', type: 'password' })}
            ${M.UI.field({ label: 'رمز جدید', name: 'new', type: 'password' })}
          </div>
        </form>
      </div>
      <div class="card-foot row g8">
        <button class="btn btn-primary" data-act="settings.saveProfile">ذخیره پروفایل</button>
        <button class="btn btn-outline" data-act="settings.changePassword">تغییر رمز</button>
      </div>
    </div>`;
  } else {
    body = `<div class="card"><div class="card-head"><h3>داده‌ها و پشتیبان</h3></div>
      <div class="card-body">
        <div class="panel-soft mb16">
          <div class="row-b small"><span class="muted">حجم داده‌های ذخیره‌شده</span><b>${M.fmtBytes(M.storage.bytes())}</b></div>
          <div class="row-b small mt4"><span class="muted">آخرین به‌روزرسانی</span><b>${M.jDateTime(M.Store.state.meta.updatedAt)}</b></div>
          <div class="row-b small mt4"><span class="muted">نسخه ساختار داده</span><b>${M.fmtNum(M.Store.state.meta.schema)}</b></div>
        </div>
        <div class="row g8" style="flex-wrap:wrap">
          <button class="btn btn-primary btn-sm" data-act="data.backup">${M.icon('download', 15).__raw} گرفتن پشتیبان (JSON)</button>
          <button class="btn btn-outline btn-sm" data-act="data.restore">${M.icon('upload', 15).__raw} بازیابی از فایل</button>
          <button class="btn btn-outline btn-sm" data-act="data.demo">${M.icon('refresh', 15).__raw} بازنشانی داده‌های نمونه</button>
        </div>
        <hr class="divider"/>
        <div class="toggle-row">
          <div><div class="tr-title">حالت نمایشی</div><div class="tr-sub">داده‌های نمونه برای آموزش و ارائه باقی بمانند.</div></div>
          <label class="switch"><input type="checkbox" data-setting-global="demoMode" ${settings.demoMode ? 'checked' : ''}/><span class="track"></span></label>
        </div>
      </div>
    </div>
    <div class="danger-zone mt16">
      <h4>${M.icon('alert', 14).__raw} منطقه خطر</h4>
      <p>پاک‌سازی کامل داده‌ها غیرقابل بازگشت است. پیش از انجام، پشتیبان بگیرید.</p>
      <div class="row g8">
        <button class="btn btn-sm btn-danger" data-act="data.wipe">پاک‌سازی همه داده‌ها</button>
      </div>
    </div>`;
  }

  return (
    M.View.pageHead({ title: 'تنظیمات', subtitle: b.name, icon: 'settings' }) +
    `<div class="settings-layout">
      <nav class="settings-nav">
        ${tabsList
          .map(
            ([key, label, icon]) => `<button class="${setState.tab === key ? 'on' : ''}" data-act="settings.tab" data-key="${key}">
          ${M.icon(icon, 15).__raw} ${M.esc(label)}</button>`
          )
          .join('')}
      </nav>
      <div>${body}</div>
    </div>`
  );
};

M.Actions['settings.tab'] = (data) => { setState.tab = data.key; M.Router.render(); };

M.Actions['settings.saveBuilding'] = () => {
  const b = M.H.b();
  const form = document.getElementById('bldForm');
  const v = M.UI.formValues(form);
  if (!v.name) return M.toast('نام ساختمان الزامی است.', 'error');
  M.Store.commit((s) => {
    const t = s.buildings.find((x) => x.id === b.id);
    Object.assign(t, {
      name: v.name, city: v.city, address: v.address, district: v.district,
      postalCode: v.postalCode, builtYear: Number(v.builtYear) || 0,
      floors: Number(v.floors) || 1, totalArea: Number(v.totalArea) || 0,
    });
  });
  M.Audit.log('building.update', 'building', b.id);
  M.toast('اطلاعات ساختمان ذخیره شد.', 'success');
  M.Shell.refreshSidebar();
  M.Router.render();
};

M.Actions['settings.saveBilling'] = () => {
  const b = M.H.b();
  const form = document.getElementById('billForm');
  const v = M.UI.formValues(form);
  M.Store.commit((s) => {
    const t = s.buildings.find((x) => x.id === b.id);
    t.billingConfig = {
      ...t.billingConfig,
      method: v.method, dueDay: Number(v.dueDay) || 10,
      graceDays: Number(v.graceDays) || 0, penaltyRate: Number(v.penaltyRate) || 0,
      autoInvoice: v.autoInvoice,
    };
  });
  M.toast('تنظیمات مالی ذخیره شد.', 'success');
  M.Router.render();
};

M.Actions['settings.saveIntegrations'] = () => {
  const form = document.getElementById('intForm');
  const v = M.UI.formValues(form);
  M.Store.commit((s) => {
    s.settings.zarinpalMerchant = v.zarinpalMerchant;
    s.settings.zarinpalSandbox = v.zarinpalSandbox;
    s.settings.kavenegarKey = v.kavenegarKey;
    s.settings.kavenegarSender = v.kavenegarSender;
    s.settings.kavenegarSandbox = v.kavenegarSandbox;
    s.settings.smsPrice = v.smsPrice;
  });
  M.toast('تنظیمات یکپارچه‌سازی ذخیره شد.', 'success');
};

M.Actions['settings.saveProfile'] = () => {
  const form = document.getElementById('profileForm');
  const v = M.UI.formValues(form);
  M.Store.commit((s) => {
    const u = s.users.find((x) => x.id === M.Auth.session().userId);
    u.name = v.name || u.name;
    u.email = v.email;
  });
  M.toast('پروفایل ذخیره شد.', 'success');
  M.Shell.refreshSidebar();
  M.Router.render();
};

M.Actions['settings.changePassword'] = async () => {
  const form = document.getElementById('pwdForm');
  const v = M.UI.formValues(form);
  const res = await M.Auth.changePassword(M.Auth.session().userId, v.old, v.new);
  if (!res.ok) return M.toast(res.error, 'error');
  M.toast('رمز عبور تغییر کرد.', 'success');
  form.reset();
};

M.Actions['settings.regenCode'] = async () => {
  const b = M.H.b();
  const ok = await M.UI.confirm({ message: 'کد ساختمان تغییر کند؟ ساکنین باید کد جدید را دریافت کنند.', confirmText: 'تغییر کد' });
  if (!ok) return;
  M.Store.commit((s) => {
    const t = s.buildings.find((x) => x.id === b.id);
    t.code = M.numericCode(5);
  });
  M.toast('کد ساختمان تغییر کرد.', 'success');
  M.Router.render();
};

M.Actions['settings.regenGold'] = async () => {
  const b = M.H.b();
  const ok = await M.UI.confirm({ message: 'کد طلایی تغییر کند؟ کد قبلی دیگر کار نمی‌کند.', confirmText: 'تغییر کد' });
  if (!ok) return;
  M.Store.commit((s) => {
    const t = s.buildings.find((x) => x.id === b.id);
    t.goldCode = M.numericCode(6);
  });
  M.toast('کد طلایی تغییر کرد.', 'success');
  M.Router.render();
};

M.Actions['settings.invite'] = () => {
  const b = M.H.b();
  M.Print.show({
    title: 'پوستر دعوت ساکنین',
    html: `<div style="text-align:center;padding:40px 20px">
      <h2 style="font-size:24px">${M.esc(b.name)}</h2>
      <p style="color:#5B6B85;margin-top:6px">ورود به سامانه مدیریت هوشمند ساختمان — مهسا</p>
      <div style="display:flex;justify-content:center;margin:26px 0">${M.H.qrBox(`${location.origin}${location.pathname}#/resident`, 190)}</div>
      <div style="display:inline-block;border:2px dashed #1D4ED8;border-radius:14px;padding:16px 28px">
        <div style="font-size:12px;color:#5B6B85">کد ساختمان</div>
        <div style="font-size:34px;font-weight:900;letter-spacing:8px;color:#123B9E">${M.toFa(b.code)}</div>
      </div>
      <ol style="text-align:right;max-width:440px;margin:26px auto 0;font-size:12.5px;line-height:2.1;color:#1F2A44">
        <li>دوربین گوشی را روی QR بگیرید یا نشانی سایت را باز کنید.</li>
        <li>کد ساختمان بالا، شماره واحد و شماره موبایل خود را وارد کنید.</li>
        <li>کد یک‌بارمصرف پیامک‌شده را وارد کنید و وارد پنل شوید.</li>
      </ol>
      <p style="margin-top:26px;font-size:11px;color:#8593AB">پشتیبانی: ${M.esc(M.Store.state.settings.supportPhone)}</p>
    </div>`,
  });
  setTimeout(() => M.H.renderQrs(document.getElementById('printRoot')), 50);
};

M.Actions['settings.addStaff'] = () => {
  const b = M.H.b();
  M.UI.modal({
    title: 'افزودن همکار',
    subtitle: 'حسابدار یا سرایدار می‌تواند با شماره موبایل خود وارد شود',
    body: `<form>
      ${M.UI.field({ label: 'نام', name: 'name', required: true })}
      ${M.UI.field({ label: 'موبایل', name: 'mobile', type: 'tel', required: true, attrs: 'maxlength="11"' })}
      ${M.UI.field({ label: 'نقش', name: 'role', type: 'select', options: [{ value: 'accountant', label: 'حسابدار' }, { value: 'staff', label: 'سرایدار' }] })}
      ${M.UI.field({ label: 'رمز عبور', name: 'password', type: 'password', required: true, hint: 'همکار با این رمز وارد می‌شود.' })}
    </form>`,
    footer: `<button class="btn btn-primary" data-save>افزودن</button>`,
    onMount(el, api) {
      el.querySelector('[data-save]').onclick = async () => {
        const v = M.UI.formValues(el);
        const errs = [M.validate.required(v.name, 'نام'), M.validate.mobile(v.mobile), M.validate.password(v.password), M.S.userByMobile(v.mobile) ? 'این شماره قبلاً ثبت شده است.' : null].filter(Boolean);
        if (errs.length) return M.toast(errs[0], 'error');
        const salt = M.newSalt();
        const hash = await M.hashPassword(v.password, salt, 120000);
        M.Store.commit((s) => {
          s.users.push({
            id: M.uid('usr'), role: v.role, name: v.name, mobile: M.toEn(v.mobile),
            passwordHash: hash, salt, iterations: 120000, buildingIds: [b.id],
            status: 'active', createdAt: Date.now(), avatarColor: M.avatarColor(v.name),
          });
        });
        api.close();
        M.toast('همکار اضافه شد.', 'success');
        M.Router.render();
      };
    },
  });
};

M.Actions['settings.removeStaff'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'دسترسی این همکار حذف شود؟', danger: true });
  if (!ok) return;
  M.Store.commit((s) => {
    const u = s.users.find((x) => x.id === data.id);
    if (u) u.buildingIds = (u.buildingIds || []).filter((id) => id !== M.H.b().id);
  });
  M.toast('دسترسی حذف شد.', 'info');
  M.Router.render();
};

M.Actions['settings.downgrade'] = async () => {
  const ok = await M.UI.confirm({ title: 'بازگشت به پلن رایگان', message: 'قابلیت‌های پلن برتر غیرفعال می‌شود. مطمئنید؟', danger: true });
  if (!ok) return;
  M.Plan.downgrade(M.H.b().id);
  M.toast('پلن رایگان فعال شد.', 'info');
  M.Shell.refreshSidebar();
  M.Router.render();
};

M.Actions['shell.upgrade'] = () => M.Shell.upgradeFlow();
M.Actions['shell.newBuilding'] = () => M.Shell.newBuildingFlow();

M.Actions['data.backup'] = () => M.Export.backup();
M.Actions['data.restore'] = () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.onchange = async () => {
    if (!input.files[0]) return;
    const ok = await M.UI.confirm({ title: 'بازیابی داده‌ها', message: 'داده‌های فعلی با فایل پشتیبان جایگزین می‌شوند. ادامه؟', danger: true, confirmText: 'بازیابی' });
    if (!ok) return;
    M.Export.importFile(input.files[0]);
  };
  input.click();
};

M.Actions['data.demo'] = async () => {
  const ok = await M.UI.confirm({ message: 'داده‌های نمونه جدید ساخته شود؟ داده‌های فعلی از بین می‌رود.', danger: true, confirmText: 'بازنشانی' });
  if (!ok) return;
  M.Store.reset(true);
  M.Auth.logout();
  M.toast('داده‌های نمونه بازسازی شد.', 'success');
  setTimeout(() => location.reload(), 700);
};

M.Actions['data.wipe'] = async () => {
  const ok = await M.UI.confirm({ title: 'پاک‌سازی کامل', message: 'همه داده‌ها حذف می‌شوند و نمی‌توان بازگرداند. پشتیبان گرفته‌اید؟', danger: true, confirmText: 'پاک کن' });
  if (!ok) return;
  M.Store.reset(false);
  M.Auth.logout();
  location.reload();
};

/* global setting switches */
M.Actions['settings.toggle'] = (data, el) => {
  M.Store.commit((s) => {
    if (data.scope === 'global') s.settings[data.key] = el.checked;
    else {
      const b = s.buildings.find((x) => x.id === data.building);
      if (b) b.settings[data.key] = el.checked;
    }
  });
  M.toast('ذخیره شد.', 'success', 1400);
};

/* ------------------------------------------------------------------
   audit log
   ------------------------------------------------------------------ */
const auditState = { q: '', action: 'all' };

M.Pages.audit = function auditPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const all = M.S.audit(b.id);
  const actions = M.uniq(all.map((a) => a.action));
  const list = all.filter((a) => {
    const hit = M.search(a.action, auditState.q) || M.search((M.S.user(a.userId) || {}).name, auditState.q) || M.search(a.entity, auditState.q);
    return hit && (auditState.action === 'all' || a.action === auditState.action);
  });
  const actionLabel = {
    'login': 'ورود', 'login.otp': 'ورود با کد', 'register.manager': 'ثبت‌نام مدیر',
    'invoice.create': 'صدور فاکتور', 'invoice.generate': 'صدور گروهی شارژ', 'invoice.void': 'ابطال فاکتور',
    'payment.confirm': 'تأیید پرداخت', 'payment.request': 'درخواست پرداخت', 'payment.reject': 'رد پرداخت', 'payment.refund': 'برگشت پرداخت',
    'unit.create': 'افزودن واحد', 'unit.update': 'ویرایش واحد', 'unit.delete': 'حذف واحد',
    'expense.create': 'ثبت هزینه', 'expense.update': 'ویرایش هزینه', 'expense.approve': 'تأیید هزینه', 'expense.delete': 'حذف هزینه',
    'announcement.create': 'انتشار اطلاعیه', 'announcement.update': 'ویرایش اطلاعیه', 'announcement.delete': 'حذف اطلاعیه',
    'ticket.create': 'ثبت درخواست', 'ticket.status': 'تغییر وضعیت درخواست',
    'poll.create': 'ساخت رأی‌گیری', 'poll.close': 'بستن رأی‌گیری', 'poll.vote': 'ثبت رأی',
    'sms.send': 'ارسال پیامک', 'sms.topup': 'افزایش اعتبار پیامک',
    'plan.upgrade': 'ارتقای پلن', 'plan.downgrade': 'کاهش پلن',
    'password.change': 'تغییر رمز', 'password.reset': 'بازیابی رمز',
    'meter.readings': 'ثبت قرائت کنتور', 'reserve.request': 'درخواست رزرو', 'reserve.decide': 'تصمیم رزرو',
    'building.update': 'ویرایش ساختمان', 'fund.entry': 'سند صندوق',
  };

  return (
    M.View.pageHead({ title: 'گزارش فعالیت', subtitle: `${M.fmtNum(all.length)} رویداد ثبت‌شده`, icon: 'activity' }) +
    `<div class="filters">
      ${M.View.searchBox({ placeholder: 'جستجوی کاربر یا رویداد…', value: auditState.q, id: 'audQ' })}
      <select class="select" data-act="audit.filter">
        <option value="all">همه رویدادها</option>
        ${actions.map((a) => `<option value="${a}" ${auditState.action === a ? 'selected' : ''}>${actionLabel[a] || a}</option>`).join('')}
      </select>
      <button class="btn btn-outline btn-sm" data-act="audit.export">${M.icon('download', 15).__raw} خروجی</button>
    </div>
    <div class="card">
      <div class="timeline" style="padding:20px">
        ${list.length
          ? list
              .slice(0, 120)
              .map((a) => {
                const u = M.S.user(a.userId);
                return `<div class="tl-item ${['payment.confirm', 'expense.approve', 'invoice.generate'].includes(a.action) ? 'ok' : a.action.includes('delete') || a.action.includes('void') ? 'bad' : ''}">
                <div class="tl-title">${M.esc(actionLabel[a.action] || a.action)}</div>
                <div class="tl-sub">${M.esc(u ? u.name : 'سیستم')} · ${M.esc(M.Audit.entityLabel(a.entity))}${a.meta && a.meta.amount ? ` · ${M.fmtToman(a.meta.amount)}` : ''}</div>
                <div class="tl-time">${M.jDateTime(a.at)} · ${M.relTime(a.at)}</div>
              </div>`;
              })
              .join('')
          : M.UI.empty({ icon: 'activity', title: 'رویدادی ثبت نشده' })}
      </div>
    </div>`
  );
};

M.Actions['audit.filter'] = (data, el) => { auditState.action = el.value; M.Router.render(); };
M.Actions['audit.export'] = () => {
  const b = M.H.b();
  M.Export.csv(
    `audit-${M.periodOf()}.csv`,
    ['زمان', 'کاربر', 'رویداد', 'موجودیت', 'شناسه'],
    M.S.audit(b.id).map((a) => [M.jDateTime(a.at), (M.S.user(a.userId) || {}).name || 'سیستم', a.action, a.entity || '', a.entityId || ''])
  );
};
