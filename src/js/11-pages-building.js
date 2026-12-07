/* ============================================================
   مهسا · Pages: announcements, tickets, chat, meters
   ============================================================ */

/* ------------------------------------------------------------------
   announcements
   ------------------------------------------------------------------ */
const annState = { q: '', filter: 'all' };

M.Pages.announcements = function announcementsPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const user = M.Auth.currentUser();
  const all = M.S.announcements(b.id);
  const units = M.S.units(b.id).filter((u) => u.occupancy !== 'empty').length;
  const list = all.filter((a) => {
    const hit = M.search(a.title, annState.q) || M.search(a.body, annState.q);
    const f =
      annState.filter === 'all' ||
      (annState.filter === 'pinned' && a.pinned) ||
      (annState.filter === 'expired' && a.expiresAt && a.expiresAt < Date.now()) ||
      (annState.filter === 'active' && (!a.expiresAt || a.expiresAt >= Date.now()));
    return hit && f;
  });

  return (
    M.View.pageHead({
      title: 'اطلاعیه‌ها',
      subtitle: `${M.fmtNum(all.length)} اطلاعیه · ${M.fmtNum(units)} واحد فعال`,
      icon: 'megaphone',
      actions: M.Perm.can('announcements:manage')
        ? `<button class="btn btn-primary btn-sm" data-act="ann.new">${M.icon('plus', 15).__raw} اطلاعیه جدید</button>`
        : '',
    }) +
    `<div class="filters">
      ${M.View.searchBox({ placeholder: 'جستجو در اطلاعیه‌ها…', value: annState.q, id: 'annQ' })}
      <div class="seg">
        ${[['all', 'همه'], ['active', 'فعال'], ['pinned', 'سنجاق‌شده'], ['expired', 'منقضی']]
          .map(([k, l]) => `<button class="${annState.filter === k ? 'on' : ''}" data-act="ann.filter" data-v="${k}">${l}</button>`)
          .join('')}
      </div>
    </div>
    <div class="col g12">
      ${
        list.length
          ? list
              .map((a) => {
                const reads = (a.reads || []).length;
                const priorityTone = a.priority === 'urgent' ? 'red' : a.priority === 'important' ? 'amber' : 'blue';
                const expired = a.expiresAt && a.expiresAt < Date.now();
                const read = (a.reads || []).some((r) => r.userId === user.id);
                return `<div class="card" style="border-right:3px solid var(--${priorityTone === 'blue' ? 'blue' : priorityTone})">
                <div class="card-body">
                  <div class="row-b mb8" style="align-items:flex-start;gap:12px">
                    <div class="grow">
                      <div class="row g8" style="flex-wrap:wrap">
                        ${a.pinned ? M.icon('star', 15).__raw : ''}
                        <b style="font-size:15px">${M.esc(a.title)}</b>
                        ${M.UI.badge(M.label('PRIORITY', a.priority), priorityTone)}
                        ${expired ? M.UI.badge('منقضی', 'neutral') : ''}
                        <span class="badge">${a.audience === 'owners' ? 'مالکان' : a.audience === 'tenants' ? 'مستأجرین' : 'همه ساکنین'}</span>
                      </div>
                      <div class="tiny muted mt4">${M.jDateTime(a.publishAt)} · ${M.relTime(a.publishAt)} · توسط ${M.esc((M.S.user(a.createdBy) || {}).name || 'مدیر')}</div>
                    </div>
                    <div class="row g4">
                      ${M.Perm.can('announcements:manage') ? `
                        <button class="btn btn-icon btn-sm btn-ghost" data-act="ann.pin" data-id="${a.id}" title="${a.pinned ? 'برداشتن سنجاق' : 'سنجاق'}">${M.icon('star', 14).__raw}</button>
                        <button class="btn btn-icon btn-sm btn-ghost" data-act="ann.edit" data-id="${a.id}" title="ویرایش">${M.icon('edit', 14).__raw}</button>
                        <button class="btn btn-icon btn-sm btn-ghost" data-act="ann.delete" data-id="${a.id}" title="حذف">${M.icon('trash', 14).__raw}</button>` : ''}
                    </div>
                  </div>
                  <p class="small" style="white-space:pre-wrap;line-height:1.95;color:var(--ink-2)">${M.esc(a.body)}</p>
                  <div class="row-b mt12" style="border-top:1px dashed var(--line);padding-top:10px">
                    <div class="row g10 tiny muted">
                      <span>${M.icon('eye', 13).__raw} ${M.fmtNum(reads)} از ${M.fmtNum(units)} خوانده</span>
                      ${a.expiresAt ? `<span>${M.icon('clock', 13).__raw} ${expired ? 'منقضی' : M.countdown(a.expiresAt)}</span>` : ''}
                      ${read ? M.UI.badge('خوانده‌اید', 'green', { icon: 'check' }) : ''}
                    </div>
                    <div class="row g6">
                      ${M.Perm.can('announcements:manage') ? `<button class="link-btn" data-act="ann.reads" data-id="${a.id}">رسید خواندن</button>` : ''}
                      <button class="link-btn" data-act="ann.share" data-id="${a.id}">${M.icon('copy', 12).__raw} کپی متن</button>
                      ${M.Perm.can('sms:send') ? `<button class="link-btn" data-act="ann.sms" data-id="${a.id}">${M.icon('sms', 12).__raw} ارسال پیامک</button>` : ''}
                    </div>
                  </div>
                </div>
              </div>`;
              })
              .join('')
          : `<div class="card card-pad">${M.UI.empty({
              icon: 'megaphone',
              title: 'اطلاعیه‌ای نیست',
              desc: 'اولین اطلاعیه را برای ساکنین منتشر کنید؛ مثلاً قطعی آب یا سرویس آسانسور.',
              action: M.Perm.can('announcements:manage') ? `<button class="btn btn-primary btn-sm" data-act="ann.new">ثبت اطلاعیه</button>` : '',
            })}</div>`
      }
    </div>`
  );
};

M.Actions['ann.filter'] = (data) => { annState.filter = data.v; M.Router.render(); };

M.Actions['ann.new'] = () => annForm(null);
M.Actions['ann.edit'] = (data) => annForm(data.id);

M.Actions['ann.pin'] = (data) => {
  M.Store.commit((s) => {
    const a = s.announcements.find((x) => x.id === data.id);
    if (a) a.pinned = !a.pinned;
  });
  M.Router.render();
};

M.Actions['ann.delete'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'این اطلاعیه حذف شود؟', danger: true });
  if (!ok) return;
  M.Store.commit((s) => { s.announcements = s.announcements.filter((a) => a.id !== data.id); });
  M.Audit.log('announcement.delete', 'announcement', data.id);
  M.toast('اطلاعیه حذف شد.', 'success');
  M.Router.render();
};

M.Actions['ann.share'] = async (data) => {
  const a = M.Store.state.announcements.find((x) => x.id === data.id);
  const ok = await M.copyText(`${a.title}\n\n${a.body}`);
  M.toast(ok ? 'متن اطلاعیه کپی شد.' : 'کپی ناموفق بود.', ok ? 'success' : 'error');
};

M.Actions['ann.sms'] = (data) => {
  const a = M.Store.state.announcements.find((x) => x.id === data.id);
  M.Router.go(`app/sms?text=${encodeURIComponent(a.title + ' — ' + a.body.slice(0, 60))}`);
};

M.Actions['ann.reads'] = (data) => {
  const a = M.Store.state.announcements.find((x) => x.id === data.id);
  const reads = a.reads || [];
  const units = M.S.units(a.buildingId).filter((u) => u.occupancy !== 'empty');
  const readers = units.map((u) => {
    const residents = M.Store.state.users.filter((x) => x.unitId === u.id);
    const readRec = residents.map((r) => reads.find((rr) => rr.userId === r.id)).find(Boolean);
    return { unit: u, read: !!readRec, at: readRec ? readRec.at : null };
  });
  M.UI.modal({
    title: 'رسید خواندن اطلاعیه',
    subtitle: a.title,
    size: 'wide',
    body: `<div class="row-b mb12">
        <span class="badge badge-green">${M.fmtNum(readers.filter((r) => r.read).length)} خوانده</span>
        <span class="badge badge-red">${M.fmtNum(readers.filter((r) => !r.read).length)} نخوانده</span>
      </div>
      <div class="tbl-wrap"><table class="tbl tbl-compact">
        <thead><tr><th>واحد</th><th>ساکن</th><th>وضعیت</th><th>زمان</th></tr></thead>
        <tbody>${readers
          .map(
            (r) => `<tr><td>${M.fmtNum(r.unit.number)}</td><td>${M.esc(M.H.occupantName(r.unit))}</td>
          <td>${r.read ? M.UI.badge('خوانده', 'green', { dot: true }) : M.UI.badge('نخوانده', 'amber', { dot: true })}</td>
          <td class="tiny">${r.at ? M.jDateTime(r.at) : '—'}</td></tr>`
          )
          .join('')}</tbody></table></div>`,
    footer: `<button class="btn btn-outline btn-sm" data-act="sms.unread" data-id="${a.id}">${M.icon('sms', 14).__raw} پیامک به نخوانده‌ها</button>`,
  });
};

M.Actions['sms.unread'] = (data) => {
  const a = M.Store.state.announcements.find((x) => x.id === data.id);
  M.Router.go('app/sms?segment=custom&ann=' + data.id);
};

function annForm(id) {
  const b = M.H.b();
  const a = id ? M.Store.state.announcements.find((x) => x.id === id) : null;
  M.UI.modal({
    title: a ? 'ویرایش اطلاعیه' : 'اطلاعیه جدید',
    size: 'wide',
    body: `<form>
      ${M.UI.field({ label: 'عنوان', name: 'title', value: a ? a.title : '', required: true, placeholder: 'مثلاً قطعی آب پنجشنبه' })}
      ${M.UI.field({ label: 'متن اطلاعیه', name: 'body', type: 'textarea', rows: 5, value: a ? a.body : '', required: true })}
      <div class="form-grid">
        ${M.UI.field({ label: 'اهمیت', name: 'priority', type: 'select', value: a ? a.priority : 'normal', options: Object.entries(M.C.PRIORITY).map(([k, v]) => ({ value: k, label: v.label })) })}
        ${M.UI.field({ label: 'مخاطب', name: 'audience', type: 'select', value: a ? a.audience : 'all', options: [{ value: 'all', label: 'همه ساکنین' }, { value: 'owners', label: 'فقط مالکان' }, { value: 'tenants', label: 'فقط مستأجرین' }] })}
      </div>
      ${M.UI.field({ label: 'تاریخ انقضا (اختیاری)', name: 'expiresAt', type: 'select', value: a && a.expiresAt ? '7' : 'never', options: [
        { value: 'never', label: 'بدون انقضا' },
        { value: '3', label: '۳ روز بعد' },
        { value: '7', label: '۱ هفته بعد' },
        { value: '30', label: '۱ ماه بعد' },
      ] })}
      <label class="check"><input type="checkbox" name="pinned" ${a && a.pinned ? 'checked' : ''}><span>سنجاق در بالای فهرست</span></label>
      <label class="check mt8"><input type="checkbox" name="notify" ${a ? false : 'checked'}><span>ارسال اعلان به ساکنین</span></label>
    </form>`,
    footer: `<button class="btn btn-primary" data-save>${M.icon('check', 15).__raw} ${a ? 'ذخیره' : 'انتشار'}</button>
      <button class="btn btn-ghost" data-cancel>انصراف</button>`,
    onMount(el, api) {
      el.querySelector('[data-cancel]').onclick = () => api.close();
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.title || !v.body) return M.toast('عنوان و متن الزامی است.', 'error');
        const expDays = v.expiresAt === 'never' ? null : Number(v.expiresAt);
        const expiresAt = expDays ? Date.now() + expDays * 86400000 : null;
        const me = M.Auth.currentUser();
        M.Store.commit((s) => {
          if (a) {
            const t = s.announcements.find((x) => x.id === id);
            Object.assign(t, { title: v.title, body: v.body, priority: v.priority, audience: v.audience, expiresAt, pinned: v.pinned });
          } else {
            s.announcements.unshift({
              id: M.uid('ann'), buildingId: b.id, title: v.title, body: v.body,
              priority: v.priority, pinned: v.pinned, audience: v.audience,
              publishAt: Date.now(), expiresAt, createdBy: me.id, attachments: [], reads: [{ userId: me.id, at: Date.now() }],
            });
          }
        });
        if (!a && v.notify) {
          const residents = M.S.residentsOf(b.id).filter((r) => {
            if (v.audience === 'all') return true;
            const unit = M.S.unit(r.unitId);
            return unit && unit.occupancy === v.audience.replace('s', '');
          });
          M.Notify.pushMany(residents.map((r) => r.id), {
            buildingId: b.id, type: 'announcement', title: 'اطلاعیه: ' + v.title, body: v.body.slice(0, 90), link: 'announcements',
          });
        }
        M.Audit.log(a ? 'announcement.update' : 'announcement.create', 'announcement', id || 'new');
        api.close();
        M.toast(a ? 'اطلاعیه ویرایش شد.' : 'اطلاعیه منتشر شد.', 'success');
        M.Router.render();
      };
    },
  });
}

/* ------------------------------------------------------------------
   tickets
   ------------------------------------------------------------------ */
const tktState = { q: '', status: 'open_all', category: 'all', priority: 'all' };

M.Pages.tickets = function ticketsPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const all = M.S.tickets(b.id).sort((x, y) => y.createdAt - x.createdAt);
  const list = all.filter((t) => {
    const hit = M.search(t.title, tktState.q) || M.search(t.description, tktState.q) || M.search(t.number, tktState.q);
    const st =
      tktState.status === 'all' ? true :
      tktState.status === 'open_all' ? ['open', 'in_progress', 'waiting'].includes(t.status) :
      t.status === tktState.status;
    const cat = tktState.category === 'all' || t.category === tktState.category;
    const pr = tktState.priority === 'all' || t.priority === tktState.priority;
    return hit && st && cat && pr;
  });
  const counts = {
    open: all.filter((t) => t.status === 'open').length,
    progress: all.filter((t) => t.status === 'in_progress').length,
    waiting: all.filter((t) => t.status === 'waiting').length,
    resolved: all.filter((t) => t.status === 'resolved' || t.status === 'closed').length,
  };
  const avgResolve = (() => {
    const done = all.filter((t) => t.resolvedAt);
    if (!done.length) return 0;
    return Math.round(M.sum(done, (t) => t.resolvedAt - t.createdAt) / done.length / 3600000);
  })();

  return (
    M.View.pageHead({
      title: 'خرابی و درخواست‌ها',
      subtitle: `${M.fmtNum(all.length)} درخواست · میانگین رسیدگی ${M.fmtNum(avgResolve)} ساعت`,
      icon: 'ticket',
      actions: `<button class="btn btn-primary btn-sm" data-act="ticket.new">${M.icon('plus', 15).__raw} درخواست جدید</button>`,
    }) +
    `<div class="kpi-grid">
      ${M.UI.kpi({ label: 'باز', value: M.fmtNum(counts.open), icon: 'alert', tone: 'red', action: 'app/tickets' })}
      ${M.UI.kpi({ label: 'در حال بررسی', value: M.fmtNum(counts.progress), icon: 'clock', tone: 'amber' })}
      ${M.UI.kpi({ label: 'در انتظار قطعه', value: M.fmtNum(counts.waiting), icon: 'inbox', tone: 'violet' })}
      ${M.UI.kpi({ label: 'حل‌شده', value: M.fmtNum(counts.resolved), icon: 'checkCircle', tone: 'green' })}
    </div>
    <div class="filters">
      ${M.View.searchBox({ placeholder: 'جستجو در درخواست‌ها…', value: tktState.q, id: 'tktQ' })}
      <select class="select" data-act="tickets.filter" data-key="status">
        <option value="open_all">در جریان</option>
        <option value="all" ${tktState.status === 'all' ? 'selected' : ''}>همه</option>
        ${Object.entries(M.C.TICKET_STATUS).map(([k, v]) => `<option value="${k}" ${tktState.status === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select>
      <select class="select" data-act="tickets.filter" data-key="category">
        <option value="all">همه دسته‌ها</option>
        ${M.C.TICKET_CATEGORIES.map((c) => `<option value="${c.key}" ${tktState.category === c.key ? 'selected' : ''}>${c.label}</option>`).join('')}
      </select>
      <select class="select" data-act="tickets.filter" data-key="priority">
        <option value="all">همه اولویت‌ها</option>
        ${Object.entries(M.C.PRIORITY).map(([k, v]) => `<option value="${k}" ${tktState.priority === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      </select>
    </div>
    <div class="card">
      <div class="list">
        ${
          list.length
            ? list
                .map((t) => {
                  const unit = M.S.unit(t.unitId);
                  const slaLeft = t.status === 'resolved' || t.status === 'closed' ? null : (t.createdAt + t.slaHours * 3600000) - Date.now();
                  return `<div class="list-row clickable" data-act="ticket.open" data-id="${t.id}">
                  <span class="avatar" style="background:var(--paper-tint);color:var(--ink-2)">${M.icon((M.C.TICKET_CATEGORIES.find((c) => c.key === t.category) || {}).icon || 'ticket', 16).__raw}</span>
                  <div class="lr-main">
                    <div class="lr-title">${M.esc(t.title)} <span class="tiny muted">#${M.toFa(t.number)}</span></div>
                    <div class="lr-sub">
                      ${M.label('TICKET_CATEGORIES', t.category)} · واحد ${M.fmtNum(unit ? unit.number : 0)} ·${' '}
                      ${M.relTime(t.createdAt)}
                      ${(t.comments || []).length ? ` · ${M.fmtNum(t.comments.length)} پیام` : ''}
                    </div>
                  </div>
                  <div class="lr-side">
                    ${slaLeft !== null && slaLeft < 0 ? `<span class="badge badge-red">${M.icon('clock', 11).__raw} خارج از SLA</span>` : ''}
                    ${M.UI.badge(M.C.PRIORITY[t.priority].label, M.C.PRIORITY[t.priority].color)}
                    ${M.UI.statusBadge('TICKET_STATUS', t.status)}
                  </div>
                </div>`;
                })
                .join('')
            : M.UI.empty({ icon: 'ticket', title: 'درخواستی پیدا نشد', desc: 'ساکنین می‌توانند از پنل خود خرابی ثبت کنند.' })
        }
      </div>
    </div>`
  );
};

M.Actions['tickets.filter'] = (data, el) => { tktState[data.key] = el.value; M.Router.render(); };

M.Actions['ticket.open'] = (data) => ticketDrawer(data.id);
M.Actions['ticket.new'] = () => ticketForm();

M.Actions['ticket.status'] = (data) => {
  M.Store.commit((s) => {
    const t = s.tickets.find((x) => x.id === data.id);
    if (!t) return;
    t.status = data.status;
    t.updatedAt = Date.now();
    if (data.status === 'resolved') t.resolvedAt = Date.now();
    if (t.unitId) {
      const unit = s.units.find((u) => u.id === t.unitId);
      const resident = s.users.find((u) => u.unitId === t.unitId && u.role === 'resident');
      if (resident) {
        s.notifications.unshift({
          id: M.uid('ntf'), userId: resident.id, buildingId: t.buildingId, type: 'ticket',
          title: 'وضعیت درخواست شما تغییر کرد', body: `${t.title} → ${M.C.TICKET_STATUS[data.status].label}`,
          link: 'tickets', read: false, at: Date.now(),
        });
      }
    }
  });
  M.Audit.log('ticket.status', 'ticket', data.id, { status: data.status });
  M.toast('وضعیت به‌روزرسانی شد.', 'success');
  ticketDrawer(data.id);
};

M.Actions['ticket.comment'] = (data) => {
  const input = document.getElementById('ticketComment');
  const text = input && input.value.trim();
  if (!text) return;
  const me = M.Auth.currentUser();
  M.Store.commit((s) => {
    const t = s.tickets.find((x) => x.id === data.id);
    if (!t) return;
    t.comments.push({ id: M.uid('cm'), userId: me.id, name: me.name, text, at: Date.now(), staff: me.role !== 'resident' });
    t.updatedAt = Date.now();
    if (me.role === 'resident') {
      const manager = s.users.find((u) => u.role === 'manager' && (u.buildingIds || []).includes(t.buildingId));
      if (manager) s.notifications.unshift({ id: M.uid('ntf'), userId: manager.id, buildingId: t.buildingId, type: 'ticket', title: 'پیام جدید در درخواست', body: text.slice(0, 80), link: 'tickets', read: false, at: Date.now() });
    } else if (t.unitId) {
      const resident = s.users.find((u) => u.unitId === t.unitId && u.role === 'resident');
      if (resident) s.notifications.unshift({ id: M.uid('ntf'), userId: resident.id, buildingId: t.buildingId, type: 'ticket', title: 'پاسخ جدید به درخواست شما', body: text.slice(0, 80), link: 'tickets', read: false, at: Date.now() });
    }
  });
  ticketDrawer(data.id);
};

M.Actions['ticket.assign'] = (data) => {
  M.Store.commit((s) => {
    const t = s.tickets.find((x) => x.id === data.id);
    if (t) t.assigneeId = data.user || null;
  });
  ticketDrawer(data.id);
};

M.Actions['ticket.delete'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'این درخواست حذف شود؟', danger: true });
  if (!ok) return;
  M.Store.commit((s) => { s.tickets = s.tickets.filter((t) => t.id !== data.id); });
  M.Actions['drawer.close']();
  M.Router.render();
};

function ticketDrawer(ticketId) {
  const t = M.S.ticket(ticketId);
  if (!t) return;
  const b = M.S.building(t.buildingId);
  const unit = M.S.unit(t.unitId);
  const staff = M.Store.state.users.filter((u) => ['staff', 'manager', 'accountant'].includes(u.role) && (u.buildingIds || []).includes(b.id));
  const me = M.Auth.currentUser();
  const slaLeft = (t.createdAt + t.slaHours * 3600000) - Date.now();
  const canManage = M.Perm.can('tickets:manage');

  const body = `<div class="row-b mb12" style="align-items:flex-start;gap:12px">
      <div>
        <div class="row g6" style="flex-wrap:wrap">
          ${M.UI.badge(M.label('TICKET_CATEGORIES', t.category), 'blue', { icon: (M.C.TICKET_CATEGORIES.find((c) => c.key === t.category) || {}).icon })}
          ${M.UI.badge(M.C.PRIORITY[t.priority].label, M.C.PRIORITY[t.priority].color)}
          ${M.UI.statusBadge('TICKET_STATUS', t.status)}
        </div>
        <div class="tiny muted mt6">ایجاد ${M.jDateTime(t.createdAt)} · شماره ${M.toFa(t.number)}</div>
      </div>
      <div class="center tiny">
        <div class="muted">SLA</div>
        <div style="font-weight:800;color:${slaLeft < 0 ? 'var(--danger)' : 'var(--green)'}">${slaLeft < 0 ? 'گذشته' : M.fmtNum(Math.floor(slaLeft / 3600000)) + ' ساعت'}</div>
      </div>
    </div>
    ${unit ? `<div class="panel-soft mb12 small"><b>واحد ${M.fmtNum(unit.number)}</b> — ${M.esc(M.H.occupantName(unit))} · <span class="ltr">${M.toFa(M.H.occupantPhone(unit))}</span></div>` : ''}
    <p class="small" style="white-space:pre-wrap;line-height:1.95">${M.esc(t.description)}</p>
    ${
      (t.attachments || []).length
        ? `<div class="attach-list mt12">${t.attachments.map((a) => `<div class="attach"><span class="a-ico">${M.icon('image', 14).__raw}</span><span class="a-name">${M.esc(a.name)}</span></div>`).join('')}</div>`
        : ''
    }
    ${canManage ? `<div class="grid grid-2 mt16" style="gap:8px">
      ${M.UI.field({ label: 'تغییر وضعیت', name: 'status', type: 'select', value: t.status, options: Object.entries(M.C.TICKET_STATUS).map(([k, v]) => ({ value: k, label: v.label })), attrs: `data-act-change="ticket.status" data-id="${t.id}"` })}
      ${M.UI.field({ label: 'ارجاع به', name: 'assignee', type: 'select', value: t.assigneeId || '', options: [{ value: '', label: 'بدون مسئول' }, ...staff.map((s) => ({ value: s.id, label: s.name }))], attrs: `data-act-change="ticket.assign" data-id="${t.id}"` })}
    </div>` : ''}
    <div class="divider"></div>
    <div class="label mb8">گفتگو (${M.fmtNum((t.comments || []).length)})</div>
    <div class="ticket-thread">
      ${
        (t.comments || []).length
          ? t.comments
              .map(
                (c) => `<div class="comment ${c.staff ? 'staff' : ''}">
            ${M.UI.avatar(c.name, { size: 'avatar-sm' })}
            <div class="c-body">
              <div class="c-head"><span class="c-name">${M.esc(c.name)}</span>
                ${c.staff ? M.UI.badge('مدیریت', 'blue') : ''}
                <span class="c-time">${M.relTime(c.at)}</span></div>
              <div class="c-text">${M.esc(c.text)}</div>
            </div>
          </div>`
              )
              .join('')
          : `<div class="tiny muted">هنوز پیامی ثبت نشده است.</div>`
      }
    </div>
    <div class="mt12">
      <textarea class="textarea" id="ticketComment" rows="2" placeholder="پاسخ خود را بنویسید…"></textarea>
      <div class="row g8 mt8">
        <button class="btn btn-primary btn-sm" data-act="ticket.comment" data-id="${t.id}">${M.icon('send', 14).__raw} ارسال</button>
        <button class="btn btn-outline btn-sm" data-act="ticket.quickReply" data-id="${t.id}" data-text="در دست بررسی است، به‌زودی اطلاع می‌دهیم.">پاسخ سریع</button>
        ${canManage ? `<span class="grow"></span><button class="btn btn-danger btn-sm" data-act="ticket.delete" data-id="${t.id}">${M.icon('trash', 14).__raw}</button>` : ''}
      </div>
    </div>`;

  M.UI.drawer({ title: t.title, subtitle: b.name, wide: true, body });
}

M.Actions['ticket.quickReply'] = (data) => {
  const input = document.getElementById('ticketComment');
  if (input) input.value = data.text;
};

function ticketForm() {
  const b = M.H.b();
  const units = M.S.units(b.id).filter((u) => u.occupancy !== 'empty');
  M.UI.modal({
    title: 'درخواست / خرابی جدید',
    body: `<form>
      ${M.UI.field({ label: 'واحد', name: 'unit', type: 'select', options: units.map((u) => ({ value: u.id, label: `واحد ${u.number} — ${M.H.occupantName(u)}` })) })}
      ${M.UI.field({ label: 'عنوان', name: 'title', required: true, placeholder: 'مثلاً نشتی آب زیر سینک' })}
      ${M.UI.field({ label: 'توضیحات', name: 'description', type: 'textarea', rows: 3, required: true })}
      <div class="form-grid">
        ${M.UI.field({ label: 'دسته', name: 'category', type: 'select', options: M.C.TICKET_CATEGORIES.map((c) => ({ value: c.key, label: c.label })) })}
        ${M.UI.field({ label: 'اولویت', name: 'priority', type: 'select', value: 'normal', options: Object.entries(M.C.PRIORITY).map(([k, v]) => ({ value: k, label: v.label })) })}
      </div>
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ثبت درخواست</button><button class="btn btn-ghost" data-cancel>انصراف</button>`,
    onMount(el, api) {
      el.querySelector('[data-cancel]').onclick = () => api.close();
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.title || !v.description) return M.toast('عنوان و توضیحات الزامی است.', 'error');
        const unit = M.S.unit(v.unit);
        const me = M.Auth.currentUser();
        M.Store.commit((s) => {
          const num = 1024 + s.tickets.length;
          s.tickets.unshift({
            id: M.uid('tkt'), buildingId: b.id, number: String(num), unitId: v.unit, userId: me.id,
            title: v.title, description: v.description, category: v.category, priority: v.priority,
            status: 'open', assigneeId: null, attachments: [], comments: [],
            createdAt: Date.now(), updatedAt: Date.now(), resolvedAt: null,
            slaHours: v.priority === 'urgent' ? 4 : v.priority === 'high' ? 24 : 72,
          });
        });
        M.Audit.log('ticket.create', 'ticket', 'new');
        api.close();
        M.toast('درخواست ثبت شد.', 'success');
        M.Router.render();
      };
    },
  });
}

/* change handler for inline selects in ticket drawer */
M.Actions['ticket.status.change'] = () => {};

/* ------------------------------------------------------------------
   chat
   ------------------------------------------------------------------ */
const chatState = { threadId: null, draft: '' };

M.Pages.chat = function chatPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const me = M.Auth.currentUser();
  const threads = M.S.threads(b.id);
  const adminish = me.role !== 'resident';
  const visibleThreads = threads.filter((t) => {
    if (t.kind === 'group') return true;
    return t.participantIds.includes(me.id) || adminish;
  });
  if (!chatState.threadId && visibleThreads.length) chatState.threadId = visibleThreads[0].id;
  const active = visibleThreads.find((t) => t.id === chatState.threadId) || visibleThreads[0];
  const messages = active ? M.S.messages(active.id) : [];

  const threadTitle = (t) => {
    if (t.kind === 'group') return t.title || 'گفتگوی ساختمان';
    const otherId = t.participantIds.find((id) => id !== me.id);
    const other = M.S.user(otherId);
    if (other) return other.name;
    return 'گفتگوی خصوصی';
  };
  const unread = (t) => M.S.messages(t.id).filter((m) => m.userId !== me.id && !(m.readBy || []).some((r) => r.userId === me.id)).length;

  const threadList = visibleThreads
    .map((t) => {
      const last = M.S.messages(t.id).slice(-1)[0];
      const un = unread(t);
      const title = threadTitle(t);
      return `<div class="thread ${active && t.id === active.id ? 'on' : ''}" data-act="chat.open" data-id="${t.id}">
        ${t.kind === 'group'
          ? `<span class="avatar avatar-sm" style="background:var(--blue-soft);color:var(--blue-deep)">${M.icon('users', 13).__raw}</span>`
          : M.UI.avatar(title, { size: 'avatar-sm' })}
        <div class="th-main">
          <div class="th-name">${M.esc(title)} ${t.kind === 'group' ? M.icon('hash', 11).__raw : ''}</div>
          <div class="th-last">${last ? M.esc((last.text || '').slice(0, 34)) : 'بدون پیام'}</div>
        </div>
        <div class="th-side">
          <div class="th-time">${last ? M.relTime(last.at) : ''}</div>
          ${un ? `<div class="th-badge">${M.fmtNum(un)}</div>` : ''}
        </div>
      </div>`;
    })
    .join('');

  const msgsHtml = (() => {
    let lastDay = '';
    return messages
      .map((m) => {
        const mine = m.userId === me.id;
        const day = M.jDate(m.at);
        let prefix = '';
        if (day !== lastDay) {
          lastDay = day;
          prefix = `<div class="chat-day">${day}</div>`;
        }
        return `${prefix}<div class="msg ${mine ? 'mine' : ''}">
          ${!mine ? M.UI.avatar(m.name, { size: 'avatar-sm' }) : ''}
          <div>
            ${!mine && active.kind === 'group' ? `<div class="m-name">${M.esc(m.name)}</div>` : ''}
            <div class="m-bubble">${M.esc(m.text || '').replace(/\n/g, '<br>')}
              ${m.attachmentId && M.Files.get(m.attachmentId) ? `<div class="mt8"><img src="${M.Files.get(m.attachmentId)}" style="border-radius:8px;max-height:180px"/></div>` : ''}
            </div>
            <div class="m-meta">${M.jTime(m.at)}${mine && (m.readBy || []).some((r) => r.userId !== me.id) ? ' ✓✓' : ''}</div>
          </div>
        </div>`;
      })
      .join('');
  })();

  return (
    M.View.pageHead({
      title: 'گفتگو',
      subtitle: active ? threadTitle(active) : 'گفتگوی ساختمان',
      icon: 'chat',
      actions: adminish ? `<button class="btn btn-outline btn-sm" data-act="chat.new">${M.icon('plus', 15).__raw} گفتگوی خصوصی</button>` : '',
    }) +
    `<div class="chat-layout">
      <aside class="chat-side">
        <div class="chat-side-head">
          <div class="search-inp" style="position:relative">${M.icon('search', 14).__raw}
            <input class="input input-sm" placeholder="جستجوی گفتگو…" style="padding-right:30px" id="chatSearch"/>
          </div>
        </div>
        <div class="chat-threads">${threadList || M.UI.empty({ icon: 'chat', title: 'گفتگویی نیست' })}</div>
      </aside>
      <section class="chat-main">
        ${
          active
            ? `<div class="chat-head">
            ${active.kind === 'group'
              ? `<span class="avatar avatar-sm" style="background:var(--blue-soft);color:var(--blue-deep)">${M.icon('users', 13).__raw}</span>`
              : M.UI.avatar(threadTitle(active), { size: 'avatar-sm' })}
            <div class="grow"><div style="font-weight:800;font-size:13px">${M.esc(threadTitle(active))}</div>
              <div class="tiny muted">${M.fmtNum(messages.length)} پیام</div></div>
            <span class="badge badge-green"><span class="dot"></span>برخط</span>
          </div>
          <div class="chat-msgs" id="chatMsgs">
            ${messages.length ? msgsHtml : M.UI.empty({ icon: 'chat', title: 'اولین پیام را بفرستید' })}
          </div>
          <div class="chat-input-wrap">
            <button class="icon-btn" data-act="chat.attach" title="پیوست">${M.icon('paperclip', 18).__raw}</button>
            <textarea class="chat-input" id="chatInput" rows="1" placeholder="پیام خود را بنویسید… (Enter برای ارسال)"></textarea>
            <button class="btn btn-primary btn-icon" data-act="chat.send" title="ارسال">${M.icon('send', 17).__raw}</button>
          </div>`
            : M.UI.empty({ icon: 'chat', title: 'گفتگویی انتخاب نشده' })
        }
      </section>
    </div>`
  );
};

M.Actions['chat.open'] = (data) => {
  chatState.threadId = data.id;
  const me = M.Auth.currentUser();
  M.Store.commit((s) => {
    s.messages.forEach((m) => {
      if (m.threadId === data.id && !(m.readBy || []).some((r) => r.userId === me.id)) {
        m.readBy = [...(m.readBy || []), { userId: me.id, at: Date.now() }];
      }
    });
  }, { silent: true });
  M.Router.render();
  setTimeout(() => {
    const box = document.getElementById('chatMsgs');
    if (box) box.scrollTop = box.scrollHeight;
    const inp = document.getElementById('chatInput');
    if (inp) inp.focus();
  }, 20);
};

M.Actions['chat.send'] = () => {
  const input = document.getElementById('chatInput');
  if (!input || !input.value.trim() || !chatState.threadId) return;
  const me = M.Auth.currentUser();
  const b = M.H.b();
  const text = input.value.trim();
  input.value = '';
  M.Store.commit((s) => {
    s.messages.push({
      id: M.uid('msg'), threadId: chatState.threadId, buildingId: b.id, userId: me.id,
      name: me.name, text, at: Date.now(), attachmentId: null, readBy: [{ userId: me.id, at: Date.now() }],
    });
    const t = s.threads.find((x) => x.id === chatState.threadId);
    if (t) t.lastMessageAt = Date.now();
    // notify other participants
    const thread = s.threads.find((x) => x.id === chatState.threadId);
    if (thread && thread.kind === 'direct') {
      thread.participantIds.filter((id) => id !== me.id).forEach((id) => {
        s.notifications.unshift({ id: M.uid('ntf'), userId: id, buildingId: b.id, type: 'chat', title: 'پیام جدید از ' + me.name, body: text.slice(0, 70), link: 'chat', read: false, at: Date.now() });
      });
    }
  });
  M.Router.render();
  setTimeout(() => {
    const box = document.getElementById('chatMsgs');
    if (box) box.scrollTop = box.scrollHeight;
  }, 20);
};

M.Actions['chat.attach'] = () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = async () => {
    if (!input.files[0]) return;
    const saved = await M.Files.fromFile(input.files[0], 2);
    if (!saved) return;
    const me = M.Auth.currentUser();
    const b = M.H.b();
    M.Store.commit((s) => {
      s.messages.push({
        id: M.uid('msg'), threadId: chatState.threadId, buildingId: b.id, userId: me.id,
        name: me.name, text: '📷 تصویر', at: Date.now(), attachmentId: saved.id, readBy: [{ userId: me.id, at: Date.now() }],
      });
    });
    M.Router.render();
  };
  input.click();
};

M.Actions['chat.new'] = () => {
  const b = M.H.b();
  const me = M.Auth.currentUser();
  const residents = M.S.residentsOf(b.id).filter((r) => r.id !== me.id);
  M.UI.modal({
    title: 'گفتگوی خصوصی',
    body: `${M.UI.field({ label: 'مخاطب', name: 'user', type: 'select', options: residents.map((r) => ({ value: r.id, label: `${r.name} — واحد ${(M.S.unit(r.unitId) || {}).number || ''}` })) })}
      ${M.UI.field({ label: 'پیام اول (اختیاری)', name: 'text', type: 'textarea', rows: 2 })}`,
    footer: `<button class="btn btn-primary" data-start>شروع گفتگو</button>`,
    onMount(el, api) {
      el.querySelector('[data-start]').onclick = () => {
        const v = M.UI.formValues(el);
        if (!v.user) return M.toast('مخاطب را انتخاب کنید.', 'error');
        let thread = M.S.threads(b.id).find((t) => t.kind === 'direct' && t.participantIds.includes(me.id) && t.participantIds.includes(v.user));
        M.Store.commit((s) => {
          if (!thread) {
            thread = { id: M.uid('thr'), buildingId: b.id, kind: 'direct', title: '', participantIds: [me.id, v.user], lastMessageAt: Date.now() };
            s.threads.push(thread);
          }
          if (v.text) {
            s.messages.push({
              id: M.uid('msg'), threadId: thread.id, buildingId: b.id, userId: me.id, name: me.name,
              text: v.text, at: Date.now(), attachmentId: null, readBy: [{ userId: me.id, at: Date.now() }],
            });
          }
        });
        chatState.threadId = thread.id;
        api.close();
        M.Router.render();
      };
    },
  });
};

/* ------------------------------------------------------------------
   meters
   ------------------------------------------------------------------ */
const meterState = { period: M.periodOf(), tab: 'readings' };

M.Pages.meters = function metersPage() {
  const b = M.H.b();
  if (!b) return M.H.noBuilding();
  const meters = M.S.meters(b.id);
  const period = meterState.period;
  const readings = M.S.readings(b.id, period);
  const units = M.S.units(b.id);
  const withMeter = M.uniq(meters.map((m) => m.unitId)).length;

  const tabs = M.UI.tabs(
    [
      { key: 'readings', label: 'قرائت دوره', icon: 'meter' },
      { key: 'devices', label: 'کنتورها', icon: 'sliders', count: meters.length },
      { key: 'trend', label: 'روند مصرف', icon: 'chart' },
    ],
    meterState.tab,
    'data-act="meter.tab" data-key'
  );

  let content = '';
  if (meterState.tab === 'readings') {
    content = `<div class="card">
      <div class="card-head"><h3>قرائت ${M.periodLabel(period)}</h3>
        <div class="row g6">
          <span class="badge">${M.fmtNum(readings.length)} قرائت ثبت‌شده</span>
          <button class="btn btn-xs btn-primary" data-act="meter.saveAll">${M.icon('check', 12).__raw} ذخیره همه</button>
        </div>
      </div>
      ${
        meters.length
          ? `<div class="card-body" style="padding:0">
            <div class="meter-row head"><span>واحد / کنتور</span><span>قرائت قبل</span><span>قرائت جدید</span><span>مصرف</span><span>مبلغ</span></div>
            ${meters
              .map((m) => {
                const unit = M.S.unit(m.unitId) || {};
                const prev = (() => {
                  const list = M.Store.state.readings.filter((r) => r.meterId === m.id && r.period < period).sort((x, y) => (x.period < y.period ? -1 : 1));
                  return list.length ? list[list.length - 1].value : m.initial;
                })();
                const existing = readings.find((r) => r.meterId === m.id);
                return `<div class="meter-row" data-meter-row="${m.id}">
                  <div><b>واحد ${M.fmtNum(unit.number || 0)}</b>
                    <div class="tiny muted">${M.label('METER_TYPES', m.type)} · ${M.esc(m.serial)}</div></div>
                  <div class="num">${M.fmtNum(prev)}</div>
                  <div><input class="input input-sm meter-input" data-meter="${m.id}" data-prev="${prev}" data-rate="${m.rate}" value="${existing ? existing.value : ''}" placeholder="—" inputmode="numeric"/></div>
                  <div class="num meter-cons">${existing ? M.fmtNum(existing.consumption) : '—'}</div>
                  <div class="num meter-amount">${existing ? M.fmtMoney(existing.amount) : '—'}</div>
                </div>`;
              })
              .join('')}
          </div>`
          : M.UI.empty({
              icon: 'meter',
              title: 'کنتوری ثبت نشده',
              desc: 'برای هر واحد می‌توانید کنتور آب، برق یا گاز تعریف کنید و مصرف را روی شارژ بیاورید.',
              action: `<button class="btn btn-primary btn-sm" data-act="meter.new">افزودن کنتور</button>`,
            })
      }
      <div class="card-foot row-b">
        <div class="tiny muted">مصرف × نرخ هر واحد = مبلغ قابل افزودن به فاکتور</div>
        <button class="btn btn-outline btn-sm" data-act="meter.applyInvoice">${M.icon('receipt', 14).__raw} افزودن به فاکتور دوره</button>
      </div>
    </div>`;
  } else if (meterState.tab === 'devices') {
    content = `<div class="card">
      <div class="card-head"><h3>کنتورهای ساختمان</h3>
        <button class="btn btn-sm btn-primary" data-act="meter.new">${M.icon('plus', 14).__raw} کنتور جدید</button></div>
      <div class="tbl-wrap"><table class="tbl">
        <thead><tr><th>واحد</th><th>نوع</th><th>شماره سریال</th><th>نرخ (تومان/واحد)</th><th>قرائت اولیه</th><th></th></tr></thead>
        <tbody>${meters
          .map((m) => {
            const u = M.S.unit(m.unitId) || {};
            return `<tr><td>واحد ${M.fmtNum(u.number || 0)}</td>
              <td>${M.UI.badge(M.label('METER_TYPES', m.type), m.type === 'water' ? 'teal' : m.type === 'electric' ? 'amber' : 'red', { icon: M.C.METER_TYPES[m.type].icon })}</td>
              <td class="mono tiny ltr">${M.esc(m.serial || '—')}</td>
              <td class="num">${M.fmtMoney(m.rate)}</td>
              <td class="num">${M.fmtNum(m.initial)}</td>
              <td><div class="cell-actions">
                <button class="btn btn-icon btn-sm btn-ghost" data-act="meter.edit" data-id="${m.id}">${M.icon('edit', 14).__raw}</button>
                <button class="btn btn-icon btn-sm btn-ghost" data-act="meter.delete" data-id="${m.id}">${M.icon('trash', 14).__raw}</button>
              </div></td></tr>`;
          })
          .join('')}</tbody></table></div>
    </div>`;
  } else {
    const periodsList = M.recentPeriods(6);
    const byType = ['water', 'electric', 'gas'].map((type) => {
      const values = periodsList.map((p) => M.sum(M.S.readings(b.id, p).filter((r) => r.type === type), (r) => r.consumption));
      return { type, values };
    });
    content = `<div class="card">
      <div class="card-head"><h3>روند مصرف ۶ دوره</h3></div>
      <div class="card-body">
        ${M.Chart.line({
          labels: periodsList.map((p) => M.periodShort(p)),
          series: byType
            .filter((t) => t.values.some((v) => v > 0))
            .map((t) => ({ name: M.C.METER_TYPES[t.type].label, values: t.values, color: t.type === 'water' ? 'var(--teal)' : t.type === 'electric' ? 'var(--amber)' : 'var(--danger)' })),
          height: 220,
          format: (v) => M.fmtNum(Math.round(v)),
        })}
        ${M.Chart.legend(byType.filter((t) => t.values.some((v) => v > 0)).map((t) => ({ label: M.C.METER_TYPES[t.type].label, color: t.type === 'water' ? 'var(--teal)' : t.type === 'electric' ? 'var(--amber)' : 'var(--danger)' })))}
      </div>
    </div>`;
  }

  return (
    M.View.pageHead({
      title: 'کنتورها و مصرف',
      subtitle: `${b.name} · ${M.fmtNum(meters.length)} کنتور برای ${M.fmtNum(withMeter)} واحد`,
      icon: 'meter',
      actions: `${M.H.periodSelect('meterPeriod', period)}<button class="btn btn-primary btn-sm" data-act="meter.new">${M.icon('plus', 15).__raw} کنتور</button>`,
    }) +
    tabs +
    content
  );
};

M.Actions['meter.tab'] = (data) => { meterState.tab = data.key; M.Router.render(); };
M.Actions['meter.new'] = () => meterForm(null);
M.Actions['meter.edit'] = (data) => meterForm(data.id);

M.Actions['meter.delete'] = async (data) => {
  const ok = await M.UI.confirm({ message: 'این کنتور و قرائت‌های آن حذف شوند؟', danger: true });
  if (!ok) return;
  M.Store.commit((s) => {
    s.meters = s.meters.filter((m) => m.id !== data.id);
    s.readings = s.readings.filter((r) => r.meterId !== data.id);
  });
  M.toast('حذف شد.', 'success');
  M.Router.render();
};

function meterForm(id) {
  const b = M.H.b();
  const m = id ? M.Store.state.meters.find((x) => x.id === id) : null;
  const units = M.S.units(b.id);
  M.UI.modal({
    title: m ? 'ویرایش کنتور' : 'کنتور جدید',
    body: `<form>
      ${M.UI.field({ label: 'واحد', name: 'unit', type: 'select', value: m ? m.unitId : units[0].id, options: units.map((u) => ({ value: u.id, label: `واحد ${u.number} — ${M.H.occupantName(u)}` })) })}
      ${M.UI.field({ label: 'نوع', name: 'type', type: 'select', value: m ? m.type : 'water', options: Object.entries(M.C.METER_TYPES).map(([k, v]) => ({ value: k, label: v.label })) })}
      ${M.UI.field({ label: 'شماره سریال', name: 'serial', value: m ? m.serial : '' })}
      ${M.UI.field({ label: 'نرخ هر واحد مصرف (تومان)', name: 'rate', type: 'money', value: m ? m.rate : 4500, hint: 'برای آب معمولاً هر متر مکعب، برای برق هر کیلووات ساعت.' })}
      ${M.UI.field({ label: 'قرائت اولیه', name: 'initial', type: 'number', value: m ? m.initial : 0 })}
    </form>`,
    footer: `<button class="btn btn-primary" data-save>ذخیره</button>`,
    onMount(el, api) {
      M.UI.bindMoneyInputs(el);
      el.querySelector('[data-save]').onclick = () => {
        const v = M.UI.formValues(el);
        M.Store.commit((s) => {
          if (m) {
            const t = s.meters.find((x) => x.id === id);
            Object.assign(t, { unitId: v.unit, type: v.type, serial: v.serial, rate: v.rate, initial: Number(v.initial) || 0 });
          } else {
            s.meters.push({
              id: M.uid('mtr'), buildingId: b.id, unitId: v.unit, type: v.type, serial: v.serial,
              rate: v.rate, initial: Number(v.initial) || 0, active: true,
            });
          }
        });
        api.close();
        M.toast('کنتور ذخیره شد.', 'success');
        M.Router.render();
      };
    },
  });
}

M.Actions['meter.saveAll'] = () => {
  const b = M.H.b();
  const inputs = M.$$('.meter-input');
  if (!inputs.length) return M.toast('کنتوری برای قرائت نیست.', 'warn');
  let saved = 0;
  const period = meterState.period;
  M.Store.commit((s) => {
    inputs.forEach((inp) => {
      const value = Number(M.toEn(inp.value).replace(/[^\d.]/g, ''));
      if (!inp.value || !Number.isFinite(value)) return;
      const meterId = inp.dataset.meter;
      const prev = Number(inp.dataset.prev) || 0;
      const rate = Number(inp.dataset.rate) || 0;
      if (value < prev) return;
      const meter = s.meters.find((m) => m.id === meterId);
      if (!meter) return;
      const consumption = value - prev;
      const amount = Math.round(consumption * rate);
      const existing = s.readings.find((r) => r.meterId === meterId && r.period === period);
      if (existing) {
        Object.assign(existing, { value, prevValue: prev, consumption, amount, recordedAt: Date.now(), by: (M.Auth.session() || {}).userId });
      } else {
        s.readings.push({
          id: M.uid('rd'), buildingId: b.id, unitId: meter.unitId, meterId, type: meter.type,
          period, value, prevValue: prev, consumption, amount,
          recordedAt: Date.now(), by: (M.Auth.session() || {}).userId,
        });
      }
      saved++;
    });
  });
  M.Audit.log('meter.readings', 'building', b.id, { saved, period });
  M.toast(saved ? `${M.fmtNum(saved)} قرائت ذخیره شد.` : 'مقدار معتبری وارد نشد.', saved ? 'success' : 'warn');
  M.Router.render();
};

M.Actions['meter.applyInvoice'] = async () => {
  const b = M.H.b();
  const period = meterState.period;
  const readings = M.S.readings(b.id, period);
  if (!readings.length) return M.toast('اول قرائت‌ها را ذخیره کنید.', 'warn');
  const ok = await M.UI.confirm({
    title: 'افزودن هزینه کنتور به فاکتور',
    message: `مبلغ مصرف ${M.fmtNum(readings.length)} قرائت (${M.fmtToman(M.sum(readings, (r) => r.amount))}) به فاکتورهای ${M.periodLabel(period)} اضافه شود؟`,
    confirmText: 'افزودن',
  });
  if (!ok) return;
  let count = 0;
  M.Store.commit((s) => {
    readings.forEach((r) => {
      const inv = s.invoices.find((i) => i.buildingId === b.id && i.unitId === r.unitId && i.period === period && i.status !== 'void');
      if (!inv || r.amount <= 0) return;
      const title = `مصرف ${M.C.METER_TYPES[r.type].label} (${M.fmtNum(r.consumption)} واحد)`;
      const existing = inv.items.find((i) => i.sourceReadingId === r.id);
      if (existing) existing.amount = r.amount;
      else inv.items.push({ title, amount: r.amount, method: 'meter', sourceReadingId: r.id });
      inv.total = M.sum(inv.items, (x) => x.amount) + (inv.penalty || 0) - (inv.discount || 0);
      inv.status = inv.paidAmount >= inv.total ? 'paid' : inv.paidAmount > 0 ? 'partial' : 'unpaid';
      count++;
    });
  });
  M.toast(count ? `${M.fmtNum(count)} فاکتور به‌روزرسانی شد.` : 'فاکتور متناظری برای این دوره پیدا نشد.', count ? 'success' : 'warn');
  M.Router.render();
};
