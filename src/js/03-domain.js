/* ============================================================
   مهسا · Domain services: billing, payments, accounting, sms,
   voting, reservations, reports
   ============================================================ */

/* ------------------------------------------------------------------
   1. billing engine
   ------------------------------------------------------------------ */
M.Billing = {
  /** distribute a pooled amount over units by method */
  distribute(units, method, amount) {
    const total = Math.round(Number(amount) || 0);
    if (!units.length) return {};
    const out = {};
    if (method === 'equal') {
      const per = Math.round(total / units.length);
      units.forEach((u, i) => (out[u.id] = i === units.length - 1 ? total - per * (units.length - 1) : per));
      return out;
    }
    if (method === 'fixed') {
      units.forEach((u) => (out[u.id] = total));
      return out;
    }
    if (method === 'area') {
      const sumArea = M.sum(units, (u) => Number(u.area) || 0) || 1;
      let acc = 0;
      units.forEach((u, i) => {
        const share = i === units.length - 1 ? total - acc : Math.round((total * (Number(u.area) || 0)) / sumArea);
        out[u.id] = share;
        acc += share;
      });
      return out;
    }
    // coefficient (default)
    const sumCoef = M.sum(units, (u) => Number(u.coefficient) || 0) || 1;
    let acc = 0;
    units.forEach((u, i) => {
      const share = i === units.length - 1 ? total - acc : Math.round((total * (Number(u.coefficient) || 0)) / sumCoef);
      out[u.id] = share;
      acc += share;
    });
    return out;
  },

  /** compute invoice lines for every unit of a building */
  preview(buildingId, lines) {
    const units = M.S.units(buildingId).filter((u) => u.occupancy !== 'empty' || true);
    const perUnit = {};
    units.forEach((u) => (perUnit[u.id] = []));
    lines.forEach((line) => {
      if (!line.amount || Number(line.amount) <= 0) return;
      const dist = M.Billing.distribute(units, line.method || 'equal', line.amount);
      units.forEach((u) => {
        if (dist[u.id]) perUnit[u.id].push({ chargeId: line.chargeId || null, title: line.title, amount: dist[u.id], method: line.method });
      });
    });
    const rows = units.map((u) => {
      const items = perUnit[u.id] || [];
      return { unit: u, items, total: M.sum(items, (x) => x.amount) };
    });
    return { rows, grandTotal: M.sum(rows, (r) => r.total) };
  },

  /** create invoices for a period (idempotent per unit+period unless overwrite) */
  generate({ buildingId, period, lines, dueDate, overwrite = false, includeEmpty = true }) {
    const building = M.S.building(buildingId);
    if (!building) return { ok: false, error: 'ساختمان یافت نشد.' };
    const preview = M.Billing.preview(buildingId, lines);
    let created = 0, skipped = 0, updated = 0;
    const issueDate = Date.now();

    M.Store.commit((s) => {
      preview.rows.forEach((row) => {
        if (!includeEmpty && row.unit.occupancy === 'empty') return;
        const existing = s.invoices.find(
          (i) => i.buildingId === buildingId && i.unitId === row.unit.id && i.period === period && i.status !== 'void'
        );
        if (existing) {
          if (!overwrite) { skipped++; return; }
          if (existing.paidAmount > 0) { skipped++; return; }
          existing.items = row.items;
          existing.total = row.total + (existing.penalty || 0);
          existing.issueDate = issueDate;
          existing.dueDate = dueDate || existing.dueDate;
          existing.status = existing.paidAmount >= existing.total ? 'paid' : existing.paidAmount > 0 ? 'partial' : 'unpaid';
          updated++;
          return;
        }
        const inv = {
          id: M.uid('inv'),
          number: `۱۴۰۴-${String(3000 + s.counters.invoice++).slice(-4)}`,
          buildingId, unitId: row.unit.id, period,
          issueDate, dueDate: dueDate || M.periodStart(period).getTime() + (building.billingConfig.dueDay + 10) * 86400000,
          items: row.items, discount: 0, penalty: 0,
          total: row.total, paidAmount: 0, status: 'unpaid', note: '', createdAt: issueDate,
        };
        s.invoices.push(inv);
        created++;
        const resident = s.users.find((u) => u.unitId === row.unit.id && u.role === 'resident');
        if (resident) {
          s.notifications.unshift({
            id: M.uid('ntf'), userId: resident.id, buildingId, type: 'invoice',
            title: 'شارژ ' + M.periodLabel(period) + ' صادر شد',
            body: `مبلغ ${M.fmtToman(inv.total)} — مهلت پرداخت ${M.jDate(inv.dueDate)}`,
            link: 'invoices', read: false, at: issueDate,
          });
        }
      });
    });

    M.Audit.log('invoice.generate', 'building', buildingId, { period, created, updated, skipped });
    return { ok: true, created, skipped, updated, rows: preview.rows, grandTotal: preview.grandTotal };
  },

  /** recompute status from paid amount */
  syncStatus(invoiceId) {
    M.Store.commit((s) => {
      const inv = s.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status === 'void') return;
      inv.status = inv.paidAmount >= inv.total ? 'paid' : inv.paidAmount > 0 ? 'partial' : 'unpaid';
    });
  },

  addPenalty(invoiceId, rate) {
    const inv = M.S.invoice(invoiceId);
    if (!inv || inv.status === 'paid' || inv.status === 'void') return 0;
    const base = Math.max(0, inv.total - inv.paidAmount - inv.penalty);
    const penalty = Math.round((base * (Number(rate) || 0)) / 100);
    if (penalty <= 0) return 0;
    M.Store.commit((s) => {
      const i = s.invoices.find((x) => x.id === invoiceId);
      i.penalty = (i.penalty || 0) + penalty;
      i.total = M.sum(i.items, (x) => x.amount) + i.penalty - (i.discount || 0);
    });
    return penalty;
  },

  applyLateFees(buildingId, rate, graceDays = 0) {
    const now = Date.now();
    const list = M.S.invoices(buildingId).filter(
      (i) => ['unpaid', 'partial'].includes(i.status) && i.dueDate + graceDays * 86400000 < now && !i.penalizedAt
    );
    let total = 0;
    list.forEach((inv) => {
      const applied = M.Billing.addPenalty(inv.id, rate);
      if (applied > 0) {
        total += applied;
        M.Store.commit((s) => {
          const i = s.invoices.find((x) => x.id === inv.id);
          if (i) i.penalizedAt = now;
        }, { silent: true });
      }
    });
    M.Audit.log('invoice.latefees', 'building', buildingId, { count: list.length, total });
    return { count: list.length, total };
  },

  voidInvoice(invoiceId, reason = '') {
    M.Store.commit((s) => {
      const inv = s.invoices.find((i) => i.id === invoiceId);
      if (!inv) return;
      inv.status = 'void';
      inv.voidReason = reason;
      inv.voidedAt = Date.now();
    });
    M.Audit.log('invoice.void', 'invoice', invoiceId, { reason });
  },

  removeInvoice(invoiceId) {
    const inv = M.S.invoice(invoiceId);
    if (!inv) return;
    if (inv.paidAmount > 0) {
      M.toast('این فاکتور پرداخت دارد؛ ابتدا باید پرداخت‌ها برگشت داده شوند.', 'error');
      return;
    }
    M.Store.commit((s) => {
      s.invoices = s.invoices.filter((i) => i.id !== invoiceId);
    });
    M.Audit.log('invoice.delete', 'invoice', invoiceId);
  },

  /** debt aging buckets for a building */
  aging(buildingId) {
    const now = Date.now();
    const buckets = { current: 0, d30: 0, d60: 0, d90: 0, more: 0 };
    M.S.invoices(buildingId).forEach((inv) => {
      const debt = Math.max(0, inv.total - inv.paidAmount);
      if (debt <= 0) return;
      const days = Math.floor((now - inv.dueDate) / 86400000);
      if (days <= 0) buckets.current += debt;
      else if (days <= 30) buckets.d30 += debt;
      else if (days <= 60) buckets.d60 += debt;
      else if (days <= 90) buckets.d90 += debt;
      else buckets.more += debt;
    });
    return buckets;
  },

  debtors(buildingId) {
    return M.S.units(buildingId)
      .map((u) => ({ unit: u, debt: M.Money.unitDebt(u.id) }))
      .filter((x) => x.debt > 0)
      .sort((a, b) => b.debt - a.debt);
  },
};

/* ------------------------------------------------------------------
   2. payments + sandbox gateway
   ------------------------------------------------------------------ */
M.Pay = {
  SANDBOX_GATEWAY: 'zarinpal-sandbox',

  /** step 1: create a pending payment and a fake gateway authority */
  request({ invoiceId, amount, method = 'gateway', userId = null, description = '' }) {
    const inv = M.S.invoice(invoiceId);
    if (!inv) return { ok: false, error: 'فاکتور یافت نشد.' };
    const remaining = Math.max(0, inv.total - inv.paidAmount);
    const value = Math.min(remaining, Math.round(Number(amount) || remaining));
    if (value <= 0) return { ok: false, error: 'مبلغ قابل پرداخت نیست.' };
    const payment = {
      id: M.uid('pay'), buildingId: inv.buildingId, invoiceId, unitId: inv.unitId,
      userId: userId || (M.Auth.session() || {}).userId || null,
      amount: value, method, status: method === 'gateway' ? 'pending' : 'pending',
      refId: null, authority: 'A000000000000000000000000' + M.token(6),
      gateway: method === 'gateway' ? M.Pay.SANDBOX_GATEWAY : null,
      receiptFileId: null, description: description || 'پرداخت شارژ ' + M.periodLabel(inv.period),
      createdAt: Date.now(), confirmedAt: null, confirmedBy: null,
    };
    M.Store.commit((s) => s.payments.push(payment));
    M.Audit.log('payment.request', 'invoice', invoiceId, { amount: value, method });
    return { ok: true, payment };
  },

  /** step 2: gateway callback (sandbox always succeeds unless cancelled) */
  verify(paymentId, { success = true } = {}) {
    const pay = M.Store.state.payments.find((p) => p.id === paymentId);
    if (!pay) return { ok: false, error: 'تراکنش یافت نشد.' };
    if (!success) {
      M.Store.commit((s) => {
        const p = s.payments.find((x) => x.id === paymentId);
        if (p) { p.status = 'rejected'; p.failReason = 'کاربر پرداخت را لغو کرد.'; }
      });
      return { ok: false, error: 'پرداخت لغو شد.' };
    }
    const refId = String(100000000 + Math.floor(Math.random() * 899999999));
    M.Pay.confirm(paymentId, { refId, auto: true });
    return { ok: true, refId };
  },

  confirm(paymentId, { refId = null, by = null } = {}) {
    const pay = M.Store.state.payments.find((p) => p.id === paymentId);
    if (!pay) return { ok: false, error: 'تراکنش یافت نشد.' };
    if (pay.status === 'confirmed') return { ok: false, error: 'این تراکنش قبلاً تأیید شده است.' };
    M.Store.commit((s) => {
      const p = s.payments.find((x) => x.id === paymentId);
      p.status = 'confirmed';
      p.confirmedAt = Date.now();
      p.confirmedBy = by || (M.Auth.session() || {}).userId || 'system';
      p.refId = refId || p.refId || String(100000000 + Math.floor(Math.random() * 899999999));
      const inv = s.invoices.find((i) => i.id === p.invoiceId);
      if (inv) {
        inv.paidAmount = Math.min(inv.total, inv.paidAmount + p.amount);
        inv.status = inv.paidAmount >= inv.total ? 'paid' : inv.paidAmount > 0 ? 'partial' : 'unpaid';
      }
      const user = s.users.find((u) => u.id === p.userId);
      if (user) {
        s.notifications.unshift({
          id: M.uid('ntf'), userId: user.id, buildingId: p.buildingId, type: 'payment',
          title: 'پرداخت شما تأیید شد', body: `${M.fmtToman(p.amount)} — کد پیگیری ${p.refId}`,
          link: 'invoices', read: false, at: Date.now(),
        });
      }
      const manager = s.users.find((u) => u.role === 'manager' && (u.buildingIds || []).includes(p.buildingId));
      if (manager && manager.id !== p.userId) {
        s.notifications.unshift({
          id: M.uid('ntf'), userId: manager.id, buildingId: p.buildingId, type: 'payment',
          title: 'پرداخت جدید تأیید شد', body: `${M.fmtToman(p.amount)} برای واحد ${(s.units.find((u) => u.id === p.unitId) || {}).number || '—'}`,
          link: 'payments', read: false, at: Date.now(),
        });
      }
    });
    M.Audit.log('payment.confirm', 'payment', paymentId, { amount: pay.amount });
    M.Bus.emit('data:changed');
    return { ok: true };
  },

  reject(paymentId, reason = '') {
    M.Store.commit((s) => {
      const p = s.payments.find((x) => x.id === paymentId);
      if (!p || p.status === 'confirmed') return;
      p.status = 'rejected';
      p.failReason = reason;
    });
    M.Audit.log('payment.reject', 'payment', paymentId, { reason });
    M.Bus.emit('data:changed');
  },

  refund(paymentId, reason = '') {
    const pay = M.Store.state.payments.find((p) => p.id === paymentId);
    if (!pay || pay.status !== 'confirmed') return { ok: false, error: 'فقط پرداخت تأییدشده قابل برگشت است.' };
    M.Store.commit((s) => {
      const p = s.payments.find((x) => x.id === paymentId);
      p.status = 'refunded';
      p.refundedAt = Date.now();
      p.refundReason = reason;
      const inv = s.invoices.find((i) => i.id === p.invoiceId);
      if (inv) {
        inv.paidAmount = Math.max(0, inv.paidAmount - p.amount);
        inv.status = inv.paidAmount >= inv.total ? 'paid' : inv.paidAmount > 0 ? 'partial' : 'unpaid';
      }
    });
    M.Audit.log('payment.refund', 'payment', paymentId, { reason });
    return { ok: true };
  },

  /** attach a bank receipt image to a pending payment */
  async attachReceipt(paymentId, file) {
    const saved = await M.Files.fromFile(file);
    if (!saved) return { ok: false };
    M.Store.commit((s) => {
      const p = s.payments.find((x) => x.id === paymentId);
      if (p) { p.receiptFileId = saved.id; p.receiptMeta = saved; }
    });
    return { ok: true, file: saved };
  },

  /** manual (cash / pos) payment recorded by the manager */
  manual({ invoiceId, amount, method = 'cash', note = '' }) {
    const res = M.Pay.request({ invoiceId, amount, method, description: note || 'ثبت دستی پرداخت' });
    if (!res.ok) return res;
    M.Pay.confirm(res.payment.id, { by: (M.Auth.session() || {}).userId });
    return { ok: true, payment: res.payment };
  },

  stats(buildingId) {
    const list = M.S.payments(buildingId);
    return {
      confirmed: list.filter((p) => p.status === 'confirmed'),
      pending: list.filter((p) => p.status === 'pending'),
      rejected: list.filter((p) => p.status === 'rejected'),
      totalConfirmed: M.sum(list.filter((p) => p.status === 'confirmed'), (p) => p.amount),
      totalPending: M.sum(list.filter((p) => p.status === 'pending'), (p) => p.amount),
    };
  },
};

/* ------------------------------------------------------------------
   3. accounting
   ------------------------------------------------------------------ */
M.Accounting = {
  ledger(buildingId, { from = null, to = null } = {}) {
    const rows = [];
    M.S.payments(buildingId)
      .filter((p) => p.status === 'confirmed')
      .forEach((p) =>
        rows.push({
          id: p.id, date: p.confirmedAt || p.createdAt, direction: 'in', amount: p.amount,
          title: p.description, category: 'charge', ref: p.refId, method: p.method, type: 'payment',
        })
      );
    M.S.expenses(buildingId).forEach((e) =>
      rows.push({
        id: e.id, date: e.date, direction: 'out', amount: e.amount, title: e.title,
        category: e.category, ref: e.refNo, method: e.method, type: 'expense', approved: e.approved,
      })
    );
    M.S.fund(buildingId).forEach((f) =>
      rows.push({
        id: f.id, date: f.date, direction: f.direction, amount: f.amount, title: f.description,
        category: 'other', ref: null, method: null, type: 'fund',
      })
    );
    return rows
      .filter((r) => (!from || r.date >= from) && (!to || r.date <= to))
      .sort((a, b) => b.date - a.date);
  },

  summary(buildingId, { from = null, to = null } = {}) {
    const ledger = M.Accounting.ledger(buildingId, { from, to });
    const income = M.sum(ledger.filter((r) => r.direction === 'in'), (r) => r.amount);
    const outcome = M.sum(ledger.filter((r) => r.direction === 'out'), (r) => r.amount);
    return { income, outcome, net: income - outcome, count: ledger.length, balance: M.Money.fundBalance(buildingId) };
  },

  byCategory(buildingId, { from = null, to = null } = {}) {
    const groups = M.groupBy(
      M.S.expenses(buildingId).filter((e) => (!from || e.date >= from) && (!to || e.date <= to)),
      (e) => e.category
    );
    return Object.entries(groups)
      .map(([key, items]) => ({
        key, label: M.label('EXPENSE_CATEGORIES', key), amount: M.sum(items, (i) => i.amount), count: items.length,
      }))
      .sort((a, b) => b.amount - a.amount);
  },

  monthlySeries(buildingId, periods = 6) {
    const list = M.recentPeriods(periods);
    return list.map((period) => {
      const start = M.periodStart(period).getTime();
      const end = M.periodEnd(period).getTime() + 86399999;
      return {
        period,
        label: M.periodShort(period),
        invoiced: M.Money.totalInvoiced(buildingId, period),
        collected: M.Money.totalPaid(buildingId, period),
        expense: M.Money.expenseTotal(buildingId, start, end),
        income: M.Money.incomeTotal(buildingId, start, end),
      };
    });
  },

  /** per-unit statement for a range */
  unitStatement(unitId, { from = null, to = null } = {}) {
    const invoices = M.S.invoicesOfUnit(unitId).filter((i) => (!from || i.issueDate >= from) && (!to || i.issueDate <= to));
    const payments = M.S.paymentsOfUnit(unitId).filter((p) => p.status === 'confirmed' && (!from || p.createdAt >= from) && (!to || p.createdAt <= to));
    return {
      invoices,
      payments,
      totalDebit: M.sum(invoices, (i) => i.total),
      totalCredit: M.sum(payments, (p) => p.amount),
      balance: M.sum(invoices, (i) => i.total) - M.sum(payments, (p) => p.amount),
    };
  },

  balanceSheet(buildingId) {
    const cash = M.Money.fundBalance(buildingId);
    const receivable = M.Money.totalDebt(buildingId);
    const prepaid = 0;
    const fundReserve = M.sum(M.S.fund(buildingId).filter((f) => f.direction === 'in'), (f) => f.amount);
    return {
      assets: [
        { label: 'موجودی نقد و بانک', amount: cash },
        { label: 'مطالبات از ساکنین', amount: receivable },
      ],
      liabilities: [{ label: 'ذخیره صندوق احتیاطی', amount: Math.max(0, fundReserve) }],
      equity: cash + receivable - Math.max(0, fundReserve),
    };
  },

  budget(buildingId, period) {
    const charges = M.S.charges(buildingId);
    const planned = M.sum(charges, (c) => c.defaultAmount);
    const start = M.periodStart(period).getTime();
    const end = M.periodEnd(period).getTime() + 86399999;
    const actual = M.Money.expenseTotal(buildingId, start, end);
    return {
      planned,
      actual,
      remaining: planned - actual,
      percent: planned ? Math.min(100, Math.round((actual / planned) * 100)) : 0,
    };
  },
};

/* ------------------------------------------------------------------
   4. SMS service (sandbox / Kavenegar adapter)
   ------------------------------------------------------------------ */
M.Sms = {
  parts(text) {
    const len = String(text || '').length;
    if (!len) return 0;
    // Persian text → UCS-2, 70 chars per part
    return Math.ceil(len / 70);
  },

  render(template, vars) {
    let out = String(template || '');
    Object.entries(vars || {}).forEach(([k, v]) => {
      out = out.split(`{${k}}`).join(String(v ?? ''));
    });
    return out;
  },

  recipients(buildingId, segment = 'all', options = {}) {
    const units = M.S.units(buildingId);
    const debtors = new Set(M.Billing.debtors(buildingId).map((d) => d.unit.id));
    return units.filter((u) => {
      const phone = u.occupancy === 'tenant' ? u.tenantPhone : u.ownerPhone;
      if (!phone) return false;
      if (segment === 'debtors') return debtors.has(u.id);
      if (segment === 'owners') return u.occupancy === 'owner';
      if (segment === 'tenants') return u.occupancy === 'tenant';
      if (segment === 'vacant') return u.occupancy === 'empty';
      if (segment === 'custom') return (options.unitIds || []).includes(u.id);
      return true;
    }).map((u) => ({
      unit: u,
      name: (u.occupancy === 'tenant' ? u.tenantName : u.ownerName) || 'ساکن',
      phone: (u.occupancy === 'tenant' ? u.tenantPhone : u.ownerPhone) || '',
      debt: M.Money.unitDebt(u.id),
    }));
  },

  cost(count, parts) {
    const price = M.Store.state.settings.smsPrice || 180;
    return count * Math.max(1, parts) * price;
  },

  balance() {
    return M.Store.state.sms.balance || 0;
  },

  topUp(amount) {
    M.Store.commit((s) => {
      s.sms.balance = (s.sms.balance || 0) + Number(amount || 0);
    });
    M.Audit.log('sms.topup', 'sms', null, { amount });
  },

  /** sandbox send: records history, deducts credit; real provider call is pluggable */
  send({ buildingId, segment = 'all', text, recipients = null, unitIds = null, provider = null }) {
    const list = recipients || M.Sms.recipients(buildingId, segment, { unitIds });
    if (!list.length) return { ok: false, error: 'گیرنده‌ای برای این گروه پیدا نشد.' };
    if (!String(text || '').trim()) return { ok: false, error: 'متن پیامک خالی است.' };
    const parts = M.Sms.parts(text);
    const cost = M.Sms.cost(list.length, parts);
    if (cost > M.Sms.balance()) return { ok: false, error: 'اعتبار پیامک کافی نیست. اعتبار را افزایش دهید.' };

    const rec = {
      id: M.uid('sms'), buildingId, segment, text, recipients: list.length, parts, cost,
      status: 'sent', at: Date.now(), provider: provider || (M.Store.state.settings.kavenegarSandbox ? 'kavenegar-sandbox' : 'kavenegar'),
      sample: list.slice(0, 3).map((r) => r.phone),
    };
    M.Store.commit((s) => {
      s.sms.history.unshift(rec);
      s.sms.history = s.sms.history.slice(0, 200);
      s.sms.balance -= cost;
    });
    M.Audit.log('sms.send', 'sms', rec.id, { recipients: list.length, cost });
    return { ok: true, record: rec, cost, count: list.length, parts };
  },

  templates() {
    return M.Store.state.sms.templates || [];
  },

  saveTemplate({ title, text, id = null }) {
    M.Store.commit((s) => {
      if (id) {
        const t = s.sms.templates.find((x) => x.id === id);
        if (t) { t.title = title; t.text = text; }
      } else {
        s.sms.templates.push({ id: M.uid('tpl'), title, text });
      }
    });
  },

  removeTemplate(id) {
    M.Store.commit((s) => {
      s.sms.templates = s.sms.templates.filter((t) => t.id !== id);
    });
  },
};

/* ------------------------------------------------------------------
   5. voting / assembly
   ------------------------------------------------------------------ */
M.Vote = {
  isOpen(poll) {
    const now = Date.now();
    return poll.status === 'open' && poll.opensAt <= now && poll.closesAt >= now;
  },

  tally(poll) {
    const building = M.S.building(poll.buildingId);
    const units = M.S.units(poll.buildingId);
    const totalWeight =
      poll.weighting === 'coefficient' ? M.sum(units, (u) => Number(u.coefficient) || 0) : units.length;
    const votedWeight = M.sum(poll.votes, (v) => Number(v.weight) || 1);
    const byOption = poll.options.map((opt) => {
      const votes = poll.votes.filter((v) => v.optionId === opt.id);
      return {
        option: opt,
        count: votes.length,
        weight: M.sum(votes, (v) => Number(v.weight) || 1),
      };
    });
    const winner = [...byOption].sort((a, b) => b.weight - a.weight)[0];
    return {
      byOption,
      votedWeight,
      totalWeight,
      participation: totalWeight ? Math.round((votedWeight / totalWeight) * 100) : 0,
      quorumMet: totalWeight ? (votedWeight / totalWeight) * 100 >= poll.quorumPercent : false,
      winner,
      totalVotes: poll.votes.length,
      unitCount: units.length,
    };
  },

  vote(pollId, optionId, user = null) {
    const poll = M.Store.state.polls.find((p) => p.id === pollId);
    if (!poll) return { ok: false, error: 'نظرسنجی یافت نشد.' };
    if (!M.Vote.isOpen(poll)) return { ok: false, error: 'این نظرسنجی باز نیست.' };
    const me = user || M.Auth.currentUser();
    if (!me) return { ok: false, error: 'ابتدا وارد شوید.' };
    const unit = me.unitId ? M.S.unit(me.unitId) : M.S.units(poll.buildingId).find((u) => u.userId === me.id);
    const weight = poll.weighting === 'coefficient' ? Number((unit || {}).coefficient) || 1 : 1;
    M.Store.commit((s) => {
      const p = s.polls.find((x) => x.id === pollId);
      if (p.votes.some((v) => v.userId === me.id)) {
        p.votes = p.votes.filter((v) => v.userId !== me.id);
      }
      p.votes.push({
        id: M.uid('vt'), userId: me.id, unitId: unit ? unit.id : null,
        optionId, weight, at: Date.now(),
      });
    });
    return { ok: true };
  },

  close(pollId) {
    M.Store.commit((s) => {
      const p = s.polls.find((x) => x.id === pollId);
      if (p) { p.status = 'closed'; p.closesAt = Math.min(p.closesAt, Date.now()); }
    });
    M.Audit.log('poll.close', 'poll', pollId);
  },

  create(payload) {
    if (!payload.title || !payload.title.trim()) return { ok: false, error: 'عنوان نظرسنجی را وارد کنید.' };
    const options = (payload.options || []).filter((o) => String(o || '').trim());
    if (options.length < 2) return { ok: false, error: 'حداقل دو گزینه لازم است.' };
    const poll = {
      id: M.uid('pol'), buildingId: payload.buildingId, title: payload.title.trim(),
      description: payload.description || '', options: options.map((o, i) => ({ id: 'opt_' + (i + 1), label: o })),
      quorumPercent: Number(payload.quorumPercent) || 50,
      weighting: payload.weighting || 'coefficient',
      opensAt: payload.opensAt || Date.now(), closesAt: payload.closesAt || Date.now() + 7 * 86400000,
      status: 'open', createdBy: (M.Auth.session() || {}).userId, votes: [], minutes: '',
    };
    M.Store.commit((s) => s.polls.push(poll));
    M.Notify.pushMany(
      M.S.residentsOf(payload.buildingId).map((r) => r.id),
      { buildingId: payload.buildingId, type: 'poll', title: 'نظرسنجی جدید: ' + poll.title, body: 'رأی شما در تصمیم‌گیری ساختمان مؤثر است.', link: 'polls' }
    );
    M.Audit.log('poll.create', 'poll', poll.id);
    return { ok: true, poll };
  },
};

/* ------------------------------------------------------------------
   6. reservations
   ------------------------------------------------------------------ */
M.Book = {
  slots(amenity, date, reservations) {
    const toMin = (t) => {
      const [h, m] = String(t || '0:0').split(':').map(Number);
      return h * 60 + (m || 0);
    };
    const from = toMin(amenity.openFrom);
    const to = toMin(amenity.openTo || '23:59');
    const step = Number(amenity.slotMinutes) || 60;
    const out = [];
    for (let t = from; t + step <= to; t += step) {
      const start = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      const endT = t + step;
      const end = `${String(Math.floor(endT / 60)).padStart(2, '0')}:${String(endT % 60).padStart(2, '0')}`;
      const taken = reservations.some(
        (r) =>
          r.amenityId === amenity.id &&
          M.startOfDay(new Date(r.date)).getTime() === M.startOfDay(new Date(date)).getTime() &&
          ['pending', 'approved'].includes(r.status) &&
          toMin(r.from) < endT &&
          toMin(r.to) > t
      );
      out.push({ from: start, to: end, taken });
    }
    return out;
  },

  request({ amenityId, date, from, to, note, buildingId }) {
    const amenity = M.Store.state.amenities.find((a) => a.id === amenityId);
    if (!amenity) return { ok: false, error: 'امکانات انتخابی معتبر نیست.' };
    const me = M.Auth.currentUser();
    if (!me) return { ok: false, error: 'ابتدا وارد شوید.' };
    const unit = me.unitId ? M.S.unit(me.unitId) : M.S.units(buildingId).find((u) => u.userId === me.id);
    const slots = M.Book.slots(amenity, date, M.S.reservations(buildingId));
    const wanted = slots.find((s) => s.from === from);
    if (!wanted) return { ok: false, error: 'ساعت انتخابی در بازه مجاز نیست.' };
    if (wanted.taken) return { ok: false, error: 'این بازه قبلاً رزرو شده است.' };
    const res = {
      id: M.uid('rsv'), buildingId, amenityId, unitId: unit ? unit.id : null,
      userId: me.id, date: M.startOfDay(new Date(date)).getTime(), from, to, status: 'pending',
      note: note || '', createdAt: Date.now(), decidedBy: null, decidedAt: null, fee: amenity.fee || 0,
    };
    M.Store.commit((s) => s.reservations.push(res));
    const manager = M.Store.state.users.find((u) => u.role === 'manager' && (u.buildingIds || []).includes(buildingId));
    if (manager) {
      M.Notify.push(manager.id, {
        buildingId, type: 'reserve', title: 'درخواست رزرو جدید',
        body: `${amenity.name} — ${M.jDate(date)} ساعت ${M.toFa(from)}`,
        link: 'reservations',
      });
    }
    M.Audit.log('reserve.request', 'reservation', res.id);
    return { ok: true, reservation: res };
  },

  decide(id, status) {
    M.Store.commit((s) => {
      const r = s.reservations.find((x) => x.id === id);
      if (!r) return;
      r.status = status;
      r.decidedBy = (M.Auth.session() || {}).userId;
      r.decidedAt = Date.now();
      if (status === 'approved') {
        M.Notify.push(r.userId, {
          buildingId: r.buildingId, type: 'reserve', title: 'رزرو شما تأیید شد',
          body: `${M.jDate(r.date)} ساعت ${M.toFa(r.from)} تا ${M.toFa(r.to)}`, link: 'reservations',
        });
      }
    });
    M.Audit.log('reserve.decide', 'reservation', id, { status });
  },

  cancel(id) {
    M.Store.commit((s) => {
      const r = s.reservations.find((x) => x.id === id);
      if (r) r.status = 'cancelled';
    });
  },
};

/* ------------------------------------------------------------------
   7. reports helpers (data shaping for charts)
   ------------------------------------------------------------------ */
M.Reports = {
  overview(buildingId) {
    const b = M.S.building(buildingId);
    const period = M.periodOf();
    const units = M.S.units(buildingId);
    const occupied = units.filter((u) => u.occupancy !== 'empty');
    const invoices = M.S.invoices(buildingId, period);
    const debt = M.Money.totalDebt(buildingId);
    const pending = M.Pay.stats(buildingId).pending;
    return {
      building: b,
      period,
      unitCount: units.length,
      occupiedCount: occupied.length,
      vacantCount: units.length - occupied.length,
      occupantRate: units.length ? Math.round((occupied.length / units.length) * 100) : 0,
      invoiced: M.Money.totalInvoiced(buildingId, period),
      collected: M.Money.totalPaid(buildingId, period),
      collectionRate: M.Money.collectionRate(buildingId, period),
      debt,
      debtorsCount: M.Billing.debtors(buildingId).length,
      fund: M.Money.fundBalance(buildingId),
      expenseThisMonth: M.Accounting.summary(buildingId, {
        from: M.periodStart(period).getTime(),
        to: M.periodEnd(period).getTime(),
      }).outcome,
      openTickets: M.S.tickets(buildingId).filter((t) => ['open', 'in_progress', 'waiting'].includes(t.status)).length,
      pendingPayments: pending.length,
      pendingPaymentsAmount: M.sum(pending, (p) => p.amount),
      pendingReservations: M.S.reservations(buildingId).filter((r) => r.status === 'pending').length,
      openPolls: M.S.polls(buildingId).filter((p) => M.Vote.isOpen(p)).length,
      invoiceCount: invoices.length,
      paidInvoices: invoices.filter((i) => i.status === 'paid').length,
      upcomingServices: M.S.assets(buildingId)
        .filter((a) => a.nextServiceAt && a.nextServiceAt < Date.now() + 45 * 86400000)
        .sort((x, y) => x.nextServiceAt - y.nextServiceAt)
        .slice(0, 4),
    };
  },

  residentOverview(userId) {
    const user = M.S.user(userId);
    if (!user) return null;
    const unit = user.unitId ? M.S.unit(user.unitId) : null;
    const building = unit ? M.S.building(unit.buildingId) : null;
    const invoices = unit ? M.S.invoicesOfUnit(unit.id) : [];
    const unpaid = invoices.filter((i) => ['unpaid', 'partial'].includes(i.status));
    return {
      user, unit, building,
      debt: M.sum(unpaid, (i) => Math.max(0, i.total - i.paidAmount)),
      nextInvoice: [...unpaid].sort((a, b) => a.dueDate - b.dueDate)[0] || null,
      invoices,
      announcements: building ? M.S.announcements(building.id).filter((a) => !a.expiresAt || a.expiresAt > Date.now()).slice(0, 4) : [],
      tickets: M.S.tickets(building ? building.id : '').filter((t) => t.userId === userId),
      notifications: M.S.notifications(userId),
    };
  },

  occupancySplit(buildingId) {
    const units = M.S.units(buildingId);
    return [
      { key: 'owner', label: 'مالک‌نشین', value: units.filter((u) => u.occupancy === 'owner').length, color: 'var(--blue)' },
      { key: 'tenant', label: 'مستأجر', value: units.filter((u) => u.occupancy === 'tenant').length, color: 'var(--violet)' },
      { key: 'empty', label: 'خالی', value: units.filter((u) => u.occupancy === 'empty').length, color: 'var(--line-strong)' },
    ];
  },

  ticketSplit(buildingId) {
    const tickets = M.S.tickets(buildingId);
    return Object.keys(M.C.TICKET_STATUS).map((k) => ({
      key: k, label: M.C.TICKET_STATUS[k].label, value: tickets.filter((t) => t.status === k).length,
      color: { red: 'var(--danger)', amber: 'var(--amber)', violet: 'var(--violet)', green: 'var(--green)', neutral: 'var(--muted-2)' }[M.C.TICKET_STATUS[k].color],
    }));
  },

  monthlyIncomeExpense(buildingId, periods = 6) {
    const series = M.Accounting.monthlySeries(buildingId, periods);
    return {
      labels: series.map((s) => s.label),
      income: series.map((s) => s.collected),
      expense: series.map((s) => s.expense),
      invoiced: series.map((s) => s.invoiced),
    };
  },
};
