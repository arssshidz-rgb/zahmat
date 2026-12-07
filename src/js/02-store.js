/* ============================================================
   مهسا · Domain constants, local database, session & permissions
   ============================================================ */

/* ------------------------------------------------------------------
   1. constants
   ------------------------------------------------------------------ */
M.C = {
  ROLES: {
    owner: { key: 'owner', label: 'مدیر سامانه', icon: 'server', color: 'violet' },
    manager: { key: 'manager', label: 'مدیر ساختمان', icon: 'shield', color: 'blue' },
    accountant: { key: 'accountant', label: 'حسابدار', icon: 'calculator', color: 'teal' },
    staff: { key: 'staff', label: 'سرایدار', icon: 'wrench', color: 'amber' },
    resident: { key: 'resident', label: 'ساکن', icon: 'home', color: 'green' },
  },
  PLANS: {
    free: { key: 'free', label: 'رایگان', price: 0, unitLimit: 10 },
    premium: { key: 'premium', label: 'برتر', price: 200_000, unitLimit: Infinity },
  },
  FEATURES: {
    sms: { label: 'پیامک انبوه', minPlan: 'premium', icon: 'sms' },
    onlinePay: { label: 'پرداخت آنلاین شارژ', minPlan: 'premium', icon: 'card' },
    advancedReports: { label: 'گزارش‌های پیشرفته و PDF', minPlan: 'premium', icon: 'chart' },
    multiBuilding: { label: 'چند ساختمان هم‌زمان', minPlan: 'premium', icon: 'building' },
    polls: { label: 'مجمع و رأی‌گیری آنلاین', minPlan: 'premium', icon: 'vote' },
    adsFree: { label: 'بدون تبلیغات', minPlan: 'premium', icon: 'sparkles' },
    unlimitedUnits: { label: 'واحد نامحدود', minPlan: 'premium', icon: 'units' },
  },
  TICKET_CATEGORIES: [
    { key: 'plumbing', label: 'لوله‌کشی و آب', icon: 'droplet' },
    { key: 'electrical', label: 'برق و روشنایی', icon: 'zap' },
    { key: 'elevator', label: 'آسانسور', icon: 'units' },
    { key: 'heating', label: 'گرمایش و سرمایش', icon: 'flame' },
    { key: 'cleaning', label: 'نظافت', icon: 'sparkles' },
    { key: 'structure', label: 'سازه و نما', icon: 'building' },
    { key: 'parking', label: 'پارکینگ', icon: 'car' },
    { key: 'other', label: 'سایر', icon: 'more' },
  ],
  TICKET_STATUS: {
    open: { label: 'باز', color: 'red', icon: 'alert' },
    in_progress: { label: 'در حال بررسی', color: 'amber', icon: 'clock' },
    waiting: { label: 'در انتظار قطعه', color: 'violet', icon: 'inbox' },
    resolved: { label: 'حل‌شده', color: 'green', icon: 'checkCircle' },
    closed: { label: 'بسته‌شده', color: 'neutral', icon: 'archive' },
  },
  PRIORITY: {
    low: { label: 'کم', color: 'neutral' },
    normal: { label: 'معمولی', color: 'blue' },
    important: { label: 'مهم', color: 'amber' },
    high: { label: 'زیاد', color: 'amber' },
    urgent: { label: 'فوری', color: 'red' },
  },
  EXPENSE_CATEGORIES: [
    { key: 'cleaning', label: 'نظافت و خدمات', icon: 'sparkles' },
    { key: 'elevator', label: 'آسانسور', icon: 'units' },
    { key: 'electricity', label: 'برق مشاعات', icon: 'zap' },
    { key: 'water', label: 'آب و فاضلاب', icon: 'droplet' },
    { key: 'gas', label: 'گاز', icon: 'flame' },
    { key: 'repair', label: 'تعمیرات', icon: 'wrench' },
    { key: 'salary', label: 'حقوق و دستمزد', icon: 'users' },
    { key: 'insurance', label: 'بیمه', icon: 'shield' },
    { key: 'garden', label: 'فضای سبز', icon: 'layers' },
    { key: 'admin', label: 'اداری', icon: 'briefcase' },
    { key: 'other', label: 'سایر', icon: 'more' },
  ],
  CHARGE_HEADS: [
    { key: 'base', label: 'شارژ ماهیانه', method: 'coefficient' },
    { key: 'elevator', label: 'آسانسور', method: 'equal' },
    { key: 'cleaning', label: 'نظافت', method: 'equal' },
    { key: 'water', label: 'آب مشاعات', method: 'equal' },
    { key: 'electricity', label: 'برق مشاعات', method: 'equal' },
    { key: 'repair', label: 'تعمیرات', method: 'equal' },
    { key: 'salary', label: 'حقوق سرایدار', method: 'equal' },
    { key: 'garden', label: 'فضای سبز', method: 'equal' },
    { key: 'reserve', label: 'ذخیره احتیاطی', method: 'area' },
    { key: 'other', label: 'سایر', method: 'equal' },
  ],
  PAY_METHODS: {
    gateway: { label: 'درگاه آنلاین', icon: 'card' },
    receipt: { label: 'رسید بانکی', icon: 'receipt' },
    cash: { label: 'نقدی', icon: 'wallet' },
    pos: { label: 'کارت‌خوان', icon: 'credit' },
    bank: { label: 'انتقال بانکی', icon: 'credit' },
    check: { label: 'چک', icon: 'file' },
    online: { label: 'پرداخت اینترنتی', icon: 'card' },
  },
  PAY_STATUS: {
    pending: { label: 'در انتظار تأیید', color: 'amber' },
    confirmed: { label: 'تأییدشده', color: 'green' },
    rejected: { label: 'ردشده', color: 'red' },
    refunded: { label: 'برگشت‌خورده', color: 'violet' },
  },
  INVOICE_STATUS: {
    draft: { label: 'پیش‌نویس', color: 'neutral' },
    unpaid: { label: 'پرداخت‌نشده', color: 'red' },
    partial: { label: 'پرداخت ناقص', color: 'amber' },
    paid: { label: 'تسویه‌شده', color: 'green' },
    void: { label: 'باطل', color: 'neutral' },
  },
  OCCUPANCY: {
    owner: { label: 'مالک', color: 'blue' },
    tenant: { label: 'مستأجر', color: 'violet' },
    empty: { label: 'خالی', color: 'neutral' },
  },
  METER_TYPES: {
    water: { label: 'آب', unit: 'متر مکعب', icon: 'droplet', color: 'teal' },
    electric: { label: 'برق', unit: 'کیلووات ساعت', icon: 'zap', color: 'amber' },
    gas: { label: 'گاز', unit: 'متر مکعب', icon: 'flame', color: 'red' },
  },
  DOC_CATEGORIES: [
    { key: 'minutes', label: 'صورتجلسه مجمع' },
    { key: 'contract', label: 'قراردادها' },
    { key: 'insurance', label: 'بیمه‌نامه' },
    { key: 'plan', label: 'نقشه و مدارک فنی' },
    { key: 'invoice', label: 'فاکتورها' },
    { key: 'other', label: 'سایر' },
  ],
  ASSET_TYPES: [
    { key: 'elevator', label: 'آسانسور', icon: 'units' },
    { key: 'pump', label: 'پمپ آب', icon: 'droplet' },
    { key: 'boiler', label: 'موتورخانه', icon: 'flame' },
    { key: 'generator', label: 'ژنراتور برق', icon: 'zap' },
    { key: 'door', label: 'درب برقی', icon: 'door' },
    { key: 'cctv', label: 'دوربین مداربسته', icon: 'eye' },
    { key: 'fire', label: 'سیستم اطفای حریق', icon: 'siren' },
    { key: 'other', label: 'سایر', icon: 'box' },
  ],
  AMENITIES_DEFAULT: [
    { name: 'سالن اجتماعات', fee: 0, from: '09:00', to: '22:00', slot: 120 },
    { name: 'آسانسور حمل بار', fee: 50_000, from: '08:00', to: '20:00', slot: 60 },
    { name: 'روف‌تاپ / تراس مشترک', fee: 0, from: '10:00', to: '23:00', slot: 120 },
    { name: 'پارکینگ مهمان', fee: 20_000, from: '07:00', to: '23:00', slot: 240 },
  ],
  NOTIF_TYPES: {
    invoice: { icon: 'receipt', color: 'blue' },
    payment: { icon: 'card', color: 'green' },
    ticket: { icon: 'ticket', color: 'amber' },
    announcement: { icon: 'megaphone', color: 'violet' },
    chat: { icon: 'chat', color: 'teal' },
    reserve: { icon: 'calendar', color: 'blue' },
    poll: { icon: 'vote', color: 'violet' },
    system: { icon: 'info', color: 'neutral' },
    warning: { icon: 'alert', color: 'red' },
  },
};

M.label = (group, key) => {
  const dict = M.C[group];
  if (!dict || key === undefined || key === null || key === '') return key || '—';
  if (Array.isArray(dict)) {
    const found = dict.find((x) => x && x.key === key);
    return found ? found.label || key : key;
  }
  const item = dict[key];
  return item ? item.label || key : key;
};

/* ------------------------------------------------------------------
   2. state factory + demo seed
   ------------------------------------------------------------------ */
const SCHEMA_VERSION = 4;

function emptyState() {
  return {
    meta: { schema: SCHEMA_VERSION, createdAt: Date.now(), updatedAt: Date.now(), installId: M.token(8) },
    settings: {
      theme: 'light',
      animations: true,
      compact: false,
      platformName: 'مهسا',
      supportPhone: '۰۲۱-۹۱۰۰۲۲۳۳',
      supportEmail: 'hello@mahsa.app',
      zarinpalMerchant: 'sandbox-merchant-id',
      zarinpalSandbox: true,
      kavenegarKey: '',
      kavenegarSender: '10004567',
      kavenegarSandbox: true,
      smsPrice: 180,
      maintenanceMode: false,
      allowResidentSignup: true,
      demoMode: true,
    },
    plans: {
      free: { label: 'رایگان', price: 0, units: 10 },
      premium: { label: 'برتر', price: 2_000_000, units: 0 },
    },
    users: [],
    buildings: [],
    units: [],
    charges: [],
    invoices: [],
    payments: [],
    expenses: [],
    fund: [],
    announcements: [],
    tickets: [],
    threads: [],
    messages: [],
    meters: [],
    readings: [],
    amenities: [],
    reservations: [],
    polls: [],
    documents: [],
    assets: [],
    serviceLogs: [],
    staff: [],
    notifications: [],
    sms: { balance: 5000, history: [], templates: [] },
    audit: [],
    otps: [],
    feedback: [],
    counters: { invoice: 1000, ticket: 100, receipt: 5000, vote: 0 },
  };
}

function defaultSmsTemplates() {
  return [
    { id: 'tpl_charge', title: 'یادآوری شارژ', text: '{name} عزیز، شارژ {period} واحد {unit} به مبلغ {amount} تومان پرداخت نشده است. با تشکر، مدیریت {building}' },
    { id: 'tpl_water', title: 'قطع آب', text: 'ساکنین محترم {building}: به دلیل تعمیرات شبکه آب، آب ساختمان {date} از ساعت {time} قطع خواهد بود.' },
    { id: 'tpl_elevator', title: 'سرویس آسانسور', text: 'ساکنین گرامی، آسانسور {date} سرویس دوره‌ای می‌شود. لطفاً همکاری فرمایید. مدیریت {building}' },
    { id: 'tpl_meeting', title: 'دعوت به مجمع', text: '{name} عزیز، مجمع عمومی ساختمان {date} ساعت {time} برگزار می‌شود. حضور شما باعث امتنان است.' },
    { id: 'tpl_welcome', title: 'خوش‌آمد', text: '{name} عزیز، به ساختمان {building} خوش آمدید. برای مشاهده شارژ و اطلاعیه‌ها وارد پنل مهسا شوید.' },
  ];
}

M.emptyState = emptyState;

/** build a rich, believable demo dataset (used on first run & "reset demo") */
M.buildDemoState = function buildDemoState() {
  const s = emptyState();
  const now = Date.now();
  const day = 86400000;
  const id = M.uid;

  s.sms.templates = defaultSmsTemplates();
  s.settings.demoMode = true;

  /* ── platform owner ── */
  const owner = {
    id: 'usr_owner', role: 'owner', name: 'مدیر سامانه', mobile: '09120000000',
    passwordHash: '', salt: '', iterations: 0, plainDemo: 'Admin@1234',
    buildingIds: [], status: 'active', createdAt: now - 200 * day, lastLoginAt: null, avatarColor: '#7c3aed',
  };
  /* ── manager ── */
  const manager = {
    id: 'usr_manager', role: 'manager', name: 'رضا محمدی', mobile: '09121234567',
    passwordHash: '', salt: '', iterations: 0, plainDemo: 'Mahsa@1234',
    buildingIds: ['bld_1'], status: 'active', createdAt: now - 180 * day, lastLoginAt: now - day, avatarColor: '#1d4ed8',
    nationalId: '0079521465', email: 'reza@example.com',
  };
  const accountant = {
    id: 'usr_acc', role: 'accountant', name: 'الهام کریمی', mobile: '09351112233',
    passwordHash: '', salt: '', iterations: 0, plainDemo: 'Mahsa@1234',
    buildingIds: ['bld_1'], status: 'active', createdAt: now - 90 * day, avatarColor: '#0d9488',
  };
  const janitor = {
    id: 'usr_staff', role: 'staff', name: 'اکبر رضایی', mobile: '09301234567',
    passwordHash: '', salt: '', iterations: 0, plainDemo: 'Mahsa@1234',
    buildingIds: ['bld_1'], status: 'active', createdAt: now - 120 * day, avatarColor: '#d97706',
  };
  s.users.push(owner, manager, accountant, janitor);

  /* ── building ── */
  const building = {
    id: 'bld_1', code: '48213', goldCode: '739251', managerId: manager.id,
    name: 'برج آفتاب', address: 'تهران، سعادت‌آباد، بلوار دریا، کوچه صراف‌ها، پلاک ۲۲',
    city: 'تهران', province: 'تهران', district: 'سعادت‌آباد', postalCode: '1998754123',
    floors: 6, unitCount: 12, totalArea: 1560, builtYear: 1396,
    plan: 'premium', planStartedAt: now - 120 * day, planExpiresAt: now + 245 * day,
    createdAt: now - 180 * day,
    billingConfig: {
      method: 'coefficient', dueDay: 10, penaltyRate: 2, graceDays: 5, autoInvoice: true,
      baseCharge: 850_000, currency: 'تومان',
    },
    settings: {
      maskPhones: false, allowResidentChat: true, allowResidentTickets: true,
      allowResidentReservations: true, allowResidentDocs: true, lateFee: true,
    },
    staffIds: [accountant.id, janitor.id],
    stats: { views: 0 },
  };
  s.buildings.push(building);

  const secondBuilding = {
    id: 'bld_2', code: '51092', goldCode: '118043', managerId: manager.id,
    name: 'مجتمع نگین', address: 'تهران، شهرک غرب، خیابان ایران‌زمین، پلاک ۸',
    city: 'تهران', province: 'تهران', district: 'شهرک غرب', postalCode: '1466745123',
    floors: 4, unitCount: 8, totalArea: 1040, builtYear: 1399,
    plan: 'free', planStartedAt: null, planExpiresAt: null,
    createdAt: now - 60 * day,
    billingConfig: { method: 'equal', dueDay: 15, penaltyRate: 1.5, graceDays: 3, autoInvoice: false, baseCharge: 620_000, currency: 'تومان' },
    settings: { maskPhones: true, allowResidentChat: true, allowResidentTickets: true, allowResidentReservations: false, allowResidentDocs: true, lateFee: true },
    staffIds: [],
    stats: { views: 0 },
  };
  s.buildings.push(secondBuilding);
  manager.buildingIds.push('bld_2');

  /* ── units ── */
  const names = [
    ['علی حسینی', 'سارا احمدی'], ['مریم نوری', 'بابک صادقی'], ['حسین موسوی', 'نگار رستمی'],
    ['فاطمه اکبری', 'امیر قاسمی'], ['محمد کریمی', 'شیما بهرامی'], ['زهرا شریفی', 'کاوه امینی'],
    ['مهدی طاهری', 'پریسا کاظمی'], ['نرگس یوسفی', 'سعید مرادی'], ['رضا جعفری', null],
    ['الهام سلطانی', 'حامد رحیمی'], ['سینا فرهادی', null], ['آزاده نیک‌پور', 'یاسر عباسی'],
  ];
  const unitIds = [];
  names.forEach((pair, i) => {
    const floor = Math.floor(i / 2) + 1;
    const occupant = pair[0];
    const isTenant = i % 3 === 0;
    const empty = i === 8 || i === 10;
    const area = 118 + (i % 4) * 14;
    const unitId = `unt_${i + 1}`;
    unitIds.push(unitId);
    const u = {
      id: unitId, buildingId: building.id, number: String(i % 2 === 0 ? i + 1 : i + 1),
      floor, area, coefficient: Math.round((area / 1560) * 10000) / 100,
      rooms: 2 + (i % 2), parking: i % 2 === 0 ? 1 : 0, storage: 1,
      occupancy: empty ? 'empty' : isTenant ? 'tenant' : 'owner',
      residentsCount: empty ? 0 : 2 + (i % 3),
      ownerName: occupant, ownerPhone: `0912${String(1000000 + i * 13571).slice(0, 7)}`,
      tenantName: isTenant && !empty ? pair[1] : '',
      tenantPhone: isTenant && !empty ? `0935${String(2000000 + i * 24681).slice(0, 7)}` : '',
      accessCode: String(100000 + i * 7331).slice(0, 6),
      intercom: String(100 + i),
      moveInDate: now - (60 + i * 9) * day,
      note: empty ? 'واحد آماده فروش' : '',
      userId: null,
    };
    s.units.push(u);
    if (!empty) {
      const resident = {
        id: `usr_res_${i + 1}`, role: 'resident', name: isTenant ? pair[1] : occupant,
        mobile: isTenant ? u.tenantPhone : u.ownerPhone,
        passwordHash: '', salt: '', iterations: 0, plainDemo: 'Mahsa@1234',
        buildingIds: [building.id], unitId: u.id, residencyType: isTenant ? 'tenant' : 'owner',
        status: 'active', createdAt: u.moveInDate, avatarColor: M.avatarColor(pair[0]),
      };
      s.users.push(resident);
      u.userId = resident.id;
    }
  });
  // units of second building
  for (let i = 0; i < 8; i++) {
    s.units.push({
      id: `unt_b2_${i + 1}`, buildingId: secondBuilding.id, number: String(i + 1),
      floor: Math.floor(i / 2) + 1, area: 105 + i * 6, coefficient: Math.round(((105 + i * 6) / 1040) * 10000) / 100,
      rooms: 2, parking: 1, storage: 0,
      occupancy: i === 5 ? 'empty' : i % 4 === 0 ? 'tenant' : 'owner',
      residentsCount: i === 5 ? 0 : 3,
      ownerName: ['کامران اسدی', 'لیلا محمدی', 'بهرام ناصری', 'سمیرا حیدری', 'جواد رفیعی', 'مهسا صفری', 'رامین دهقان', 'شیرین ولدی'][i],
      ownerPhone: `0912${String(3000000 + i * 19873).slice(0, 7)}`,
      tenantName: '', tenantPhone: '', accessCode: String(200000 + i * 5321).slice(0, 6),
      intercom: String(200 + i), moveInDate: now - (30 + i * 5) * day, note: '', userId: null,
    });
  }

  /* ── charges (billing heads) ── */
  const chargeDefs = [
    ['chg_base', 'شارژ ماهیانه ساختمان', 'coefficient', 850000],
    ['chg_elev', 'سرویس و نگهداری آسانسور', 'equal', 95000],
    ['chg_clean', 'نظافت راه‌پله و مشاعات', 'equal', 140000],
    ['chg_water', 'آب مشاعات و آبیاری', 'equal', 60000],
    ['chg_elec', 'برق مشاعات', 'equal', 110000],
    ['chg_staff', 'حقوق سرایدار', 'equal', 180000],
  ];
  chargeDefs.forEach(([cid, title, method, amount]) => {
    s.charges.push({ id: cid, buildingId: building.id, title, method, defaultAmount: amount, active: true, order: s.charges.length });
  });

  /* ── invoices for last 3 periods ── */
  const periods = M.recentPeriods(3);
  const invoiceIds = [];
  periods.forEach((period, pi) => {
    const isCurrent = pi === periods.length - 1;
    s.units
      .filter((u) => u.buildingId === building.id)
      .forEach((u) => {
        const items = chargeDefs.map(([cid, title, method, amount]) => {
          let value = amount;
          if (method === 'coefficient') value = Math.round(amount * (u.coefficient / 100) * 12 / 12);
          if (method === 'area') value = Math.round(amount * (u.area / 1560) * 12);
          return { chargeId: cid, title, amount: value, method };
        });
        const total = M.sum(items, (x) => x.amount);
        // deterministic-ish payment distribution
        const seed = (u.number * 7 + pi * 13) % 10;
        let pa = 0;
        let status = 'unpaid';
        if (!isCurrent) {
          if (seed < 7) { pa = total; status = 'paid'; }
          else if (seed < 9) { pa = Math.round(total / 2); status = 'partial'; }
        } else {
          if (seed < 3) { pa = total; status = 'paid'; }
          else if (seed < 5) { pa = Math.round(total * 0.4); status = 'partial'; }
        }
        const issueDate = M.periodStart(period).getTime() + 2 * day;
        const dueDate = M.periodStart(period).getTime() + (building.billingConfig.dueDay + 12) * day;
        const overdue = status !== 'paid' && dueDate < now;
        const penalty = overdue ? Math.round(((total - pa) * building.billingConfig.penaltyRate) / 100) : 0;
        const inv = {
          id: id('inv'), number: `۱۴۰۴-${String(2000 + s.counters.invoice++).slice(-4)}`,
          buildingId: building.id, unitId: u.id, period,
          issueDate, dueDate, items, discount: 0, penalty,
          total: total + penalty, paidAmount: pa, status, note: '', createdAt: issueDate,
        };
        s.invoices.push(inv);
        invoiceIds.push(inv.id);
      });
  });

  /* ── payments ── */
  s.invoices
    .filter((i) => i.paidAmount > 0)
    .slice(0, 26)
    .forEach((inv, i) => {
      const method = ['gateway', 'gateway', 'receipt', 'cash', 'pos'][i % 5];
      s.payments.push({
        id: id('pay'), buildingId: building.id, invoiceId: inv.id, unitId: inv.unitId,
        userId: (s.units.find((u) => u.id === inv.unitId) || {}).userId || null,
        amount: inv.paidAmount, method,
        status: i === 3 ? 'pending' : 'confirmed',
        refId: String(100000000 + i * 73519), authority: M.token(8),
        gateway: method === 'gateway' ? 'zarinpal-sandbox' : null,
        description: 'پرداخت شارژ ' + M.periodLabel(inv.period),
        createdAt: inv.issueDate + (3 + (i % 9)) * day,
        confirmedAt: inv.issueDate + (3 + (i % 9)) * day + 3600000,
        confirmedBy: manager.id,
      });
    });

  /* ── expenses ── */
  const expSeeds = [
    ['elevator', 'سرویس دوره‌ای آسانسور بلوک A', 1_450_000, 'شرکت آسانسور پارس', 2],
    ['cleaning', 'حقوق ماهانه نیروی نظافت', 3_200_000, 'خانم صابری', 3],
    ['electricity', 'قبض برق مشاعات', 1_180_000, 'شرکت توزیع برق تهران', 4],
    ['water', 'قبض آب ساختمان', 640_000, 'آبفای منطقه ۲', 5],
    ['repair', 'تعمیر پمپ آب و تعویض شیر', 890_000, 'آقای نعمتی', 7],
    ['garden', 'خرید گل و گیاه برای حیاط', 420_000, 'گل‌فروشی بهار', 9],
    ['salary', 'حقوق سرایدار', 6_500_000, 'اکبر رضایی', 11],
    ['gas', 'قبض گاز موتورخانه', 980_000, 'شرکت گاز استان تهران', 13],
    ['insurance', 'بیمه ساختمان (سالانه)', 12_000_000, 'بیمه ایران', 16],
    ['admin', 'لوازم مصرفی دفتر مدیریت', 260_000, 'فروشگاه اداری', 18],
    ['cleaning', 'خرید مواد شوینده', 380_000, 'هایپر مارکت', 21],
    ['repair', 'تعمیر درب پارکینگ', 1_150_000, 'شرکت درب سازان', 24],
  ];
  expSeeds.forEach(([cat, title, amount, payee, daysAgo], i) => {
    s.expenses.push({
      id: id('exp'), buildingId: building.id, date: now - daysAgo * day,
      category: cat, title, amount, payee,
      method: ['cash', 'bank', 'check'][i % 3], refNo: String(700000 + i * 137),
      description: '', attachmentId: null, createdBy: accountant.id,
      approved: i % 7 !== 0, approvedBy: manager.id,
    });
  });

  /* ── fund ledger (derived view kept for fast reads) ── */
  s.fund.push({ id: id('fund'), buildingId: building.id, date: now - 150 * day, direction: 'in', amount: 25_000_000, source: 'other', description: 'موجودی اولیه صندوق', balanceAfter: 25_000_000 });

  /* ── announcements ── */
  s.announcements = [
    {
      id: id('ann'), buildingId: building.id, title: 'قطعی آب در روز پنجشنبه',
      body: 'ساکنین محترم، به دلیل تعمیرات شبکه آب شهری، آب ساختمان روز پنجشنبه از ساعت ۹ صبح تا ۱۴ قطع خواهد بود. لطفاً ذخیره آب مورد نیاز خود را در نظر بگیرید.\n\nبا تشکر — مدیریت ساختمان',
      priority: 'important', pinned: true, audience: 'all',
      publishAt: now - 2 * day, expiresAt: now + 3 * day, createdBy: manager.id,
      attachments: [], reads: [{ userId: 'usr_manager', at: now - 2 * day }],
    },
    {
      id: id('ann'), buildingId: building.id, title: 'سرویس دوره‌ای آسانسور — هفته آینده',
      body: 'آسانسورهای بلوک A و B روز سه‌شنبه سرویس دوره‌ای می‌شوند. در بازه ۱۰ تا ۱۲ ظرفیت هر کابین به دو نفر محدود است.',
      priority: 'normal', pinned: false, audience: 'all',
      publishAt: now - 6 * day, expiresAt: now + 10 * day, createdBy: manager.id,
      attachments: [], reads: [{ userId: 'usr_manager', at: now - 6 * day }, { userId: 'usr_res_1', at: now - 5 * day }],
    },
    {
      id: id('ann'), buildingId: building.id, title: 'دعوت به مجمع عمومی سالانه',
      body: 'مجمع عمومی عادی سالانه ساختمان با موضوع تصویب بودجه سال آینده و انتخاب اعضای هیئت‌مدیره، روز ۲۵ ماه جاری ساعت ۱۸ در سالن اجتماعات برگزار می‌شود. حضور مالکان الزامی است.',
      priority: 'urgent', pinned: true, audience: 'owners',
      publishAt: now - 9 * day, expiresAt: now + 20 * day, createdBy: manager.id,
      attachments: [], reads: [{ userId: 'usr_manager', at: now - 9 * day }],
    },
  ];

  /* ── tickets ── */
  const ticketSeeds = [
    ['نشتی آب زیر سینک آشپزخانه', 'plumbing', 'high', 'open', 0, 'از دیشب زیر سینک آب جمع می‌شود و کابینت خیس شده.'],
    ['لامپ راه‌پله طبقه سوم سوخته', 'electrical', 'low', 'in_progress', 2, 'لامپ راه‌پله بین طبقه ۲ و ۳ سوخته و شب‌ها تاریک است.'],
    ['صدای غیرعادی آسانسور', 'elevator', 'urgent', 'in_progress', 1, 'آسانسور بلوک B موقع حرکت صدای تق تق می‌دهد.'],
    ['رادیاتور اتاق خواب گرم نمی‌شود', 'heating', 'normal', 'waiting', 3, 'رادیاتور اتاق خواب از هفته پیش گرم نمی‌شود.'],
    ['درب پارکینگ بسته نمی‌شود', 'parking', 'high', 'resolved', 4, 'درب پارکینگ طبقه منفی یک کامل بسته نمی‌شود.'],
    ['نظافت راه‌پله انجام نشده', 'cleaning', 'normal', 'closed', 5, 'راه‌پله طبقه ۴ چند روزی نظافت نشده است.'],
    ['ترک در نمای ساختمان', 'structure', 'urgent', 'open', 6, 'در نمای ضلع شمالی ترک عمیقی مشاهده می‌شود.'],
  ];
  ticketSeeds.forEach(([title, cat, prio, status, unitIdx, desc], i) => {
    const unit = s.units[unitIdx];
    const createdAt = now - (3 + i * 2) * day;
    s.tickets.push({
      id: id('tkt'), buildingId: building.id, number: `${1024 + i}`, unitId: unit.id,
      userId: unit.userId, title, description: desc, category: cat, priority: prio, status,
      assigneeId: status === 'open' ? null : janitor.id,
      attachments: [],
      comments:
        status === 'open'
          ? []
          : [
              { id: id('cm'), userId: manager.id, name: 'رضا محمدی', text: 'دریافت شد، بررسی می‌کنیم.', at: createdAt + 3600000, staff: true },
              ...(status === 'resolved' || status === 'closed'
                ? [{ id: id('cm'), userId: janitor.id, name: 'اکبر رضایی', text: 'مشکل برطرف شد، لطفاً تأیید کنید.', at: createdAt + 2 * day, staff: true }]
                : []),
            ],
      createdAt, updatedAt: createdAt + day,
      resolvedAt: status === 'resolved' || status === 'closed' ? createdAt + 2 * day : null,
      slaHours: prio === 'urgent' ? 4 : prio === 'high' ? 24 : 72,
    });
  });

  /* ── chat threads ── */
  const groupThread = { id: 'thr_group', buildingId: building.id, kind: 'group', title: 'گفتگوی ساختمان', participantIds: [], lastMessageAt: now - 3600000 };
  s.threads.push(groupThread);
  const chatSeeds = [
    ['usr_manager', 'رضا محمدی', 'سلام به همه، اطلاعیه قطعی آب رو حتماً ببینید.', 5],
    ['usr_res_1', 'علی حسینی', 'ممنون از اطلاع‌رسانی. ساعت دقیقش مشخصه؟', 4.6],
    ['usr_manager', 'رضا محمدی', 'از ۹ صبح تا حدود ۱۴.', 4.2],
    ['usr_staff', 'اکبر رضایی', 'مخزن آب رو پر کردم، مشکلی پیش نمی‌آد.', 3.4],
    ['usr_res_2', 'سارا احمدی', 'دستتون درد نکنه 🙏', 2.8],
    ['usr_res_4', 'فاطمه اکبری', 'آسانسور بلوک B امروز صبح خیلی کند بود.', 1.2],
  ];
  chatSeeds.forEach(([uid, name, text, hoursAgo]) => {
    s.messages.push({
      id: id('msg'), threadId: groupThread.id, buildingId: building.id, userId: uid, name,
      text, at: now - hoursAgo * 3600000, attachmentId: null,
      readBy: [{ userId: uid, at: now - hoursAgo * 3600000 }],
    });
  });
  groupThread.lastMessageAt = now - 1.2 * 3600000;

  // direct threads manager ↔ resident 1
  const direct = { id: 'thr_d1', buildingId: building.id, kind: 'direct', title: '', participantIds: ['usr_manager', 'usr_res_1'], lastMessageAt: now - 2 * day };
  s.threads.push(direct);
  s.messages.push(
    { id: id('msg'), threadId: direct.id, buildingId: building.id, userId: 'usr_res_1', name: 'علی حسینی', text: 'سلام، در مورد قبض آب سؤال داشتم.', at: now - 2.2 * day, attachmentId: null, readBy: [] },
    { id: id('msg'), threadId: direct.id, buildingId: building.id, userId: 'usr_manager', name: 'رضا محمدی', text: 'سلام، بفرمایید.', at: now - 2.1 * day, attachmentId: null, readBy: [] }
  );

  /* ── meters + readings ── */
  s.units
    .filter((u) => u.buildingId === building.id)
    .slice(0, 6)
    .forEach((u, i) => {
      const meter = {
        id: id('mtr'), buildingId: building.id, unitId: u.id, type: i % 2 === 0 ? 'water' : 'electric',
        serial: String(900000 + i * 1379), rate: i % 2 === 0 ? 4500 : 1200, initial: 120 + i * 7, active: true,
      };
      s.meters.push(meter);
      let prev = meter.initial;
      M.recentPeriods(3).forEach((period, pi) => {
        const value = prev + (i % 2 === 0 ? 6 + ((i + pi) % 5) : 95 + ((i * 3 + pi * 7) % 60));
        s.readings.push({
          id: id('rd'), buildingId: building.id, unitId: u.id, meterId: meter.id, type: meter.type,
          period, value, prevValue: prev, consumption: value - prev,
          amount: Math.round((value - prev) * meter.rate),
          recordedAt: M.periodEnd(period).getTime(), by: manager.id,
        });
        prev = value;
      });
    });

  /* ── amenities & reservations ── */
  M.C.AMENITIES_DEFAULT.forEach((a, i) => {
    s.amenities.push({
      id: `amn_${i + 1}`, buildingId: building.id, name: a.name, fee: a.fee,
      openFrom: a.from, openTo: a.to, slotMinutes: a.slot,
      rules: 'حداکثر ۲ ساعت، رعایت سکوت شبانه، نظافت پس از استفاده الزامی است.',
      capacity: i === 0 ? 30 : i === 3 ? 4 : 12, active: true,
    });
  });
  s.reservations.push(
    { id: id('rsv'), buildingId: building.id, amenityId: 'amn_1', unitId: s.units[0].id, userId: 'usr_res_1', date: M.startOfDay(new Date(now + day)).getTime(), from: '18:00', to: '20:00', status: 'approved', note: 'جلسه خانوادگی', createdAt: now - day, decidedBy: manager.id, decidedAt: now - day },
    { id: id('rsv'), buildingId: building.id, amenityId: 'amn_2', unitId: s.units[1].id, userId: 'usr_res_2', date: M.startOfDay(new Date(now + 2 * day)).getTime(), from: '10:00', to: '11:00', status: 'pending', note: 'اسباب‌کشی', createdAt: now - 3 * 3600000 },
    { id: id('rsv'), buildingId: building.id, amenityId: 'amn_4', unitId: s.units[3].id, userId: 'usr_res_4', date: M.startOfDay(new Date(now + 3 * day)).getTime(), from: '08:00', to: '12:00', status: 'approved', note: 'مهمان', createdAt: now - 2 * day, decidedBy: manager.id }
  );

  /* ── polls ── */
  s.polls.push({
    id: id('pol'), buildingId: building.id, title: 'تعویض درب پارکینگ با درب برقی هوشمند',
    description: 'پیشنهاد شده است درب پارکینگ فرسوده با درب برقی هوشمند تعویض شود. هزینه برآوردی ۱۸۰ میلیون تومان است که از صندوق و شارژ یک‌ماهه تأمین می‌شود.',
    options: [
      { id: 'opt_1', label: 'موافق تعویض هستم' },
      { id: 'opt_2', label: 'مخالف هستم' },
      { id: 'opt_3', label: 'نظر دیگری دارم (در مجمع بررسی شود)' },
    ],
    quorumPercent: 60, weighting: 'coefficient',
    opensAt: now - 4 * day, closesAt: now + 6 * day, status: 'open', createdBy: manager.id,
    votes: [
      { id: id('vt'), userId: 'usr_res_1', unitId: s.units[0].id, optionId: 'opt_1', weight: s.units[0].coefficient, at: now - 3 * day },
      { id: id('vt'), userId: 'usr_res_2', unitId: s.units[1].id, optionId: 'opt_1', weight: s.units[1].coefficient, at: now - 3 * day },
      { id: id('vt'), userId: 'usr_res_4', unitId: s.units[3].id, optionId: 'opt_2', weight: s.units[3].coefficient, at: now - 2 * day },
      { id: id('vt'), userId: 'usr_res_6', unitId: s.units[5].id, optionId: 'opt_1', weight: s.units[5].coefficient, at: now - day },
    ],
    minutes: '',
  });
  s.polls.push({
    id: id('pol'), buildingId: building.id, title: 'ساعت قطع موقت موتورخانه برای تعمیرات',
    description: 'برای تعمیر پمپ سیرکولاسیون، موتورخانه به مدت ۶ ساعت خاموش می‌شود. کدام بازه مناسب‌تر است؟',
    options: [
      { id: 'opt_1', label: 'صبح (۸ تا ۱۴)' },
      { id: 'opt_2', label: 'بعدازظهر (۱۴ تا ۲۰)' },
      { id: 'opt_3', label: 'شب (۲۲ تا ۴)' },
    ],
    quorumPercent: 50, weighting: 'unit',
    opensAt: now - 20 * day, closesAt: now - 12 * day, status: 'closed', createdBy: manager.id,
    votes: [
      { id: id('vt'), userId: 'usr_res_1', unitId: s.units[0].id, optionId: 'opt_1', weight: 1, at: now - 18 * day },
      { id: id('vt'), userId: 'usr_res_2', unitId: s.units[1].id, optionId: 'opt_1', weight: 1, at: now - 18 * day },
      { id: id('vt'), userId: 'usr_res_4', unitId: s.units[3].id, optionId: 'opt_3', weight: 1, at: now - 17 * day },
      { id: id('vt'), userId: 'usr_res_6', unitId: s.units[5].id, optionId: 'opt_1', weight: 1, at: now - 16 * day },
      { id: id('vt'), userId: 'usr_res_8', unitId: s.units[7].id, optionId: 'opt_2', weight: 1, at: now - 15 * day },
    ],
    minutes: 'در مجمع مورخ ۲۵ ماه گذشته، بازه صبح با اکثریت آرا انتخاب شد.',
  });

  /* ── documents (metadata only, blobs are generated on demand) ── */
  s.documents.push(
    { id: id('doc'), buildingId: building.id, title: 'صورتجلسه مجمع عمومی ۱۴۰۳.pdf', category: 'minutes', fileId: null, size: 184320, mime: 'application/pdf', uploadedBy: manager.id, at: now - 120 * day, tags: ['مجمع', 'سالانه'], virtual: true },
    { id: id('doc'), buildingId: building.id, title: 'قرارداد نگهداری آسانسور.pdf', category: 'contract', fileId: null, size: 98000, mime: 'application/pdf', uploadedBy: manager.id, at: now - 200 * day, tags: ['آسانسور'], virtual: true },
    { id: id('doc'), buildingId: building.id, title: 'بیمه‌نامه آتش‌سوزی ساختمان.pdf', category: 'insurance', fileId: null, size: 210000, mime: 'application/pdf', uploadedBy: accountant.id, at: now - 60 * day, tags: ['بیمه'], virtual: true },
    { id: id('doc'), buildingId: building.id, title: 'نقشه تأسیسات موتورخانه.pdf', category: 'plan', fileId: null, size: 420000, mime: 'application/pdf', uploadedBy: manager.id, at: now - 300 * day, tags: ['فنی'], virtual: true }
  );

  /* ── assets & services ── */
  const assetSeeds = [
    ['آسانسور بلوک A', 'elevator', 'ELV-8842', 'شرکت آسانسور پارس', 30, 3200000],
    ['آسانسور بلوک B', 'elevator', 'ELV-8843', 'شرکت آسانسور پارس', 45, 3200000],
    ['پمپ آب اصلی', 'pump', 'PM-2210', 'تأسیسات نوین', 120, 850000],
    ['درب برقی پارکینگ', 'door', 'DR-771', 'درب‌سازان البرز', 90, 450000],
    ['دوربین‌های مداربسته (۸ عدد)', 'cctv', 'CCTV-SET', 'امنیت گستر', 180, 1200000],
    ['سیستم اطفای حریق', 'fire', 'FIRE-119', 'ایمن سازان', 365, 2500000],
  ];
  assetSeeds.forEach(([name, type, serial, vendor, interval, cost], i) => {
    const lastService = now - (10 + i * 12) * day;
    s.assets.push({
      id: id('ast'), buildingId: building.id, name, type, serial, vendor,
      installDate: now - (400 + i * 60) * day,
      warrantyUntil: now + (200 - i * 25) * day,
      serviceIntervalDays: interval, lastServiceAt: lastService,
      nextServiceAt: lastService + interval * day, cost, notes: '',
    });
    s.serviceLogs.push({
      id: id('srv'), assetId: s.assets[s.assets.length - 1].id, buildingId: building.id,
      date: lastService, title: 'سرویس دوره‌ای', cost, vendor, notes: 'وضعیت عمومی مناسب.', nextDue: lastService + interval * day,
    });
  });

  /* ── staff ── */
  s.staff.push(
    { id: 'stf_1', buildingId: building.id, name: 'اکبر رضایی', role: 'سرایدار', phone: '09301234567', salary: 6_500_000, startDate: now - 400 * day, active: true, userId: janitor.id },
    { id: 'stf_2', buildingId: building.id, name: 'مریم صابری', role: 'نیروی نظافت', phone: '09123334455', salary: 3_200_000, startDate: now - 220 * day, active: true },
    { id: 'stf_3', buildingId: building.id, name: 'شرکت آسانسور پارس', role: 'پیمانکار آسانسور', phone: '02188776655', salary: 0, startDate: now - 500 * day, active: true }
  );

  /* ── notifications ── */
  const notifSeeds = [
    ['usr_manager', 'payment', 'پرداخت جدید ثبت شد', 'واحد ۳ مبلغ ۲٬۴۸۰٬۰۰۰ تومان از طریق درگاه پرداخت کرد.', 'payments', 1],
    ['usr_manager', 'ticket', 'تیکت فوری جدید', 'واحد ۲: صدای غیرعادی آسانسور', 'tickets', 2],
    ['usr_manager', 'reserve', 'درخواست رزرو سالن', 'واحد ۲ برای سالن اجتماعات درخواست ثبت کرده است.', 'reservations', 3],
    ['usr_res_1', 'invoice', 'شارژ ماه جدید صادر شد', 'مبلغ شارژ این ماه شما آماده پرداخت است.', 'invoices', 4],
    ['usr_res_1', 'announcement', 'اطلاعیه جدید: قطعی آب', 'لطفاً اطلاعیه مهم ساختمان را ببینید.', 'announcements', 5],
  ];
  notifSeeds.forEach(([uid, type, title, body, link, hoursAgo]) => {
    s.notifications.push({
      id: id('ntf'), userId: uid, buildingId: building.id, type, title, body, link,
      read: hoursAgo > 3, at: now - hoursAgo * 3600000,
    });
  });

  /* ── sms history ── */
  s.sms.history.push(
    { id: id('sms'), buildingId: building.id, segment: 'debtors', text: 'یادآوری: شارژ معوق واحد شما را لطفاً پرداخت کنید. مدیریت برج آفتاب', recipients: 4, parts: 1, cost: 4 * 180, status: 'sent', at: now - 2 * day, provider: 'kavenegar-sandbox' },
    { id: id('sms'), buildingId: building.id, segment: 'all', text: 'قطعی آب پنجشنبه ۹ تا ۱۴ — مدیریت برج آفتاب', recipients: 10, parts: 1, cost: 10 * 180, status: 'sent', at: now - 5 * day, provider: 'kavenegar-sandbox' }
  );

  /* ── audit ── */
  [
    ['login', 'user', manager.id, 1],
    ['invoice.create', 'invoice', invoiceIds[0], 2],
    ['payment.confirm', 'payment', s.payments[0] && s.payments[0].id, 3],
    ['unit.update', 'unit', 'unt_2', 5],
    ['announcement.create', 'announcement', s.announcements[0].id, 6],
  ].forEach(([action, entity, entityId, hoursAgo]) => {
    s.audit.push({ id: id('aud'), at: now - hoursAgo * 3600000, userId: manager.id, buildingId: building.id, action, entity, entityId, meta: {} });
  });

  /* ── feedback ── */
  s.feedback.push({ id: id('fb'), userId: 'usr_res_2', buildingId: building.id, rating: 5, text: 'خیلی راحت‌تر از گروه تلگرامه، ممنون.', at: now - 8 * day });

  s.meta.demo = true;
  s.counters.invoice = 2040;
  return s;
};

/* ------------------------------------------------------------------
   3. store
   ------------------------------------------------------------------ */
M.Store = (function () {
  const KEY = 'db';
  let state = null;
  const subs = new Set();
  let saveTimer = null;

  function load() {
    const saved = M.storage.get(KEY, null);
    if (!saved || !saved.meta) return null;
    return migrate(saved);
  }

  function migrate(saved) {
    try {
      if (!saved.meta.schema) saved.meta.schema = 1;
      let s = saved;
      if (s.meta.schema < SCHEMA_VERSION) {
        // additive migrations: ensure every collection exists
        const base = emptyState();
        for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
        for (const k of Object.keys(base.settings)) if (s.settings[k] === undefined) s.settings[k] = base.settings[k];
        s.meta.schema = SCHEMA_VERSION;
      }
      const base = emptyState();
      for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
      if (!s.sms || typeof s.sms !== 'object') s.sms = base.sms;
      if (!Array.isArray(s.sms.templates) || !s.sms.templates.length) s.sms.templates = defaultSmsTemplates();
      return s;
    } catch (e) {
      console.warn('[store] migration failed', e);
      return null;
    }
  }

  function init({ fresh = false } = {}) {
    if (fresh) {
      state = M.buildDemoState();
      saveNow();
      return state;
    }
    state = load();
    if (!state) {
      state = M.buildDemoState();
      saveNow();
    }
    return state;
  }

  function saveNow() {
    if (!state) return false;
    state.meta.updatedAt = Date.now();
    const ok = M.storage.set(KEY, state);
    if (!ok) M.toast && M.toast('حافظه مرورگر پر شده است. از تنظیمات پشتیبان بگیرید و داده‌های قدیمی را پاک کنید.', 'error', 7000);
    return ok;
  }

  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 120);
  }

  /** transactional mutation: commit(state => { ... }) */
  function commit(mutator, { silent = false } = {}) {
    if (!state) init();
    const ret = mutator(state, { uid: M.uid, now: Date.now() });
    save();
    if (!silent) emit('change');
    return ret;
  }

  function emit(reason) {
    for (const fn of subs) {
      try { fn(state, reason); } catch (e) { console.error('[store] subscriber', e); }
    }
  }

  function subscribe(fn) {
    subs.add(fn);
    return () => subs.delete(fn);
  }

  function reset(demo = true) {
    M.storage.remove(KEY);
    Object.keys(localStorage)
      .filter((k) => k.startsWith('mahsa.v1.file.'))
      .forEach((k) => localStorage.removeItem(k));
    state = demo ? M.buildDemoState() : emptyState();
    saveNow();
    emit('reset');
    return state;
  }

  function exportJson() {
    return JSON.stringify({ exportedAt: new Date().toISOString(), app: 'mahsa', schema: SCHEMA_VERSION, state }, null, 2);
  }

  function importJson(text) {
    const parsed = JSON.parse(text);
    const next = parsed.state || parsed;
    if (!next || !next.meta || !Array.isArray(next.users)) throw new Error('فایل پشتیبان معتبر نیست.');
    state = migrate(next);
    saveNow();
    emit('import');
    return state;
  }

  return {
    init, get state() { return state || init(); },
    save, saveNow, commit, subscribe, reset, exportJson, importJson,
    get snapshot() { return M.clone(state); },
  };
})();

/* ------------------------------------------------------------------
   4. selectors (read helpers)
   ------------------------------------------------------------------ */
M.S = {
  settings: () => M.Store.state.settings,
  users: () => M.Store.state.users,
  user: (id) => M.Store.state.users.find((u) => u.id === id) || null,
  userByMobile: (mobile) => {
    const m = M.toEn(String(mobile || '')).replace(/\D/g, '');
    return M.Store.state.users.find((u) => M.toEn(u.mobile).replace(/\D/g, '') === m) || null;
  },
  buildings: () => M.Store.state.buildings,
  building: (id) => M.Store.state.buildings.find((b) => b.id === id) || null,
  buildingByCode: (code) => M.Store.state.buildings.find((b) => String(b.code) === String(code).trim()) || null,
  buildingsOf: (userId) => {
    const u = M.S.user(userId);
    if (!u) return [];
    if (u.role === 'owner') return M.Store.state.buildings;
    return M.Store.state.buildings.filter((b) => (u.buildingIds || []).includes(b.id));
  },
  units: (buildingId) => M.Store.state.units.filter((u) => u.buildingId === buildingId),
  unit: (id) => M.Store.state.units.find((u) => u.id === id) || null,
  unitByNumber: (buildingId, num) =>
    M.Store.state.units.find((u) => u.buildingId === buildingId && String(u.number) === String(num)) || null,
  unitOfUser: (userId) => {
    const u = M.S.user(userId);
    return u && u.unitId ? M.S.unit(u.unitId) : null;
  },
  invoices: (buildingId, period) =>
    M.Store.state.invoices.filter((i) => i.buildingId === buildingId && (!period || i.period === period) && i.status !== 'void'),
  invoicesOfUnit: (unitId) => M.Store.state.invoices.filter((i) => i.unitId === unitId && i.status !== 'void'),
  invoice: (id) => M.Store.state.invoices.find((i) => i.id === id) || null,
  payments: (buildingId) => M.Store.state.payments.filter((p) => p.buildingId === buildingId),
  paymentsOfUnit: (unitId) => M.Store.state.payments.filter((p) => p.unitId === unitId),
  expenses: (buildingId) => M.Store.state.expenses.filter((e) => e.buildingId === buildingId),
  announcements: (buildingId) =>
    M.Store.state.announcements
      .filter((a) => a.buildingId === buildingId)
      .sort((a, b) => (b.pinned - a.pinned) || b.publishAt - a.publishAt),
  tickets: (buildingId) => M.Store.state.tickets.filter((t) => t.buildingId === buildingId),
  ticket: (id) => M.Store.state.tickets.find((t) => t.id === id) || null,
  threads: (buildingId) => M.Store.state.threads.filter((t) => t.buildingId === buildingId),
  messages: (threadId) =>
    M.Store.state.messages.filter((m) => m.threadId === threadId).sort((a, b) => a.at - b.at),
  meters: (buildingId) => M.Store.state.meters.filter((m) => m.buildingId === buildingId),
  readings: (buildingId, period) =>
    M.Store.state.readings.filter((r) => r.buildingId === buildingId && (!period || r.period === period)),
  amenities: (buildingId) => M.Store.state.amenities.filter((a) => a.buildingId === buildingId && a.active !== false),
  reservations: (buildingId) => M.Store.state.reservations.filter((r) => r.buildingId === buildingId),
  polls: (buildingId) => M.Store.state.polls.filter((p) => p.buildingId === buildingId).sort((a, b) => b.opensAt - a.opensAt),
  documents: (buildingId) => M.Store.state.documents.filter((d) => d.buildingId === buildingId),
  assets: (buildingId) => M.Store.state.assets.filter((a) => a.buildingId === buildingId),
  serviceLogs: (assetId) => M.Store.state.serviceLogs.filter((s) => s.assetId === assetId),
  staff: (buildingId) => M.Store.state.staff.filter((s) => s.buildingId === buildingId),
  charges: (buildingId) => M.Store.state.charges.filter((c) => c.buildingId === buildingId && c.active !== false),
  notifications: (userId) =>
    M.Store.state.notifications.filter((n) => n.userId === userId).sort((a, b) => b.at - a.at),
  unreadCount: (userId) => M.Store.state.notifications.filter((n) => n.userId === userId && !n.read).length,
  fund: (buildingId) => M.Store.state.fund.filter((f) => f.buildingId === buildingId).sort((a, b) => a.date - b.date),
  audit: (buildingId) => M.Store.state.audit.filter((a) => !buildingId || a.buildingId === buildingId).sort((a, b) => b.at - a.at),
  feedback: () => M.Store.state.feedback,
  residentsOf: (buildingId) =>
    M.Store.state.users.filter((u) => u.role === 'resident' && (u.buildingIds || []).includes(buildingId)),
};

/* ---- money aggregates ---- */
M.Money = {
  fundBalance(buildingId) {
    const incomes = M.sum(M.S.payments(buildingId).filter((p) => p.status === 'confirmed'), (p) => p.amount);
    const seed = M.sum(M.S.fund(buildingId).filter((f) => f.source === 'other' && f.direction === 'in'), (f) => f.amount);
    const expenses = M.sum(M.S.expenses(buildingId).filter((e) => e.approved), (e) => e.amount);
    return seed + incomes - expenses;
  },
  totalInvoiced(buildingId, period) {
    return M.sum(M.S.invoices(buildingId, period), (i) => i.total);
  },
  totalPaid(buildingId, period) {
    return M.sum(M.S.invoices(buildingId, period), (i) => i.paidAmount);
  },
  totalDebt(buildingId, period) {
    return M.sum(M.S.invoices(buildingId, period), (i) => Math.max(0, i.total - i.paidAmount));
  },
  unitDebt(unitId) {
    return M.sum(M.S.invoicesOfUnit(unitId).filter((i) => i.status !== 'void'), (i) => Math.max(0, i.total - i.paidAmount));
  },
  unitPaid(unitId) {
    return M.sum(M.S.invoicesOfUnit(unitId), (i) => i.paidAmount);
  },
  collectionRate(buildingId, period) {
    const total = M.Money.totalInvoiced(buildingId, period);
    if (!total) return 0;
    return Math.round((M.Money.totalPaid(buildingId, period) / total) * 100);
  },
  expenseTotal(buildingId, from, to) {
    return M.sum(
      M.S.expenses(buildingId).filter((e) => (!from || e.date >= from) && (!to || e.date <= to)),
      (e) => e.amount
    );
  },
  incomeTotal(buildingId, from, to) {
    return M.sum(
      M.S.payments(buildingId).filter(
        (p) => p.status === 'confirmed' && (!from || p.createdAt >= from) && (!to || p.createdAt <= to)
      ),
      (p) => p.amount
    );
  },
};

/* ------------------------------------------------------------------
   5. files (blobs stored under separate keys to keep state small)
   ------------------------------------------------------------------ */
M.Files = {
  async save(dataUrl, meta = {}) {
    const id = M.uid('file');
    try {
      localStorage.setItem('mahsa.v1.file.' + id, dataUrl);
      return { id, name: meta.name || 'file', mime: meta.mime || 'application/octet-stream', size: meta.size || dataUrl.length };
    } catch (e) {
      M.toast && M.toast('فایل بزرگ‌تر از ظرفیت حافظه است. فایل کوچک‌تری انتخاب کنید.', 'error');
      return null;
    }
  },
  get(id) {
    try { return localStorage.getItem('mahsa.v1.file.' + id); } catch (e) { return null; }
  },
  remove(id) {
    try { localStorage.removeItem('mahsa.v1.file.' + id); } catch (e) {}
  },
  async fromFile(file, maxMB = 4) {
    if (file.size > maxMB * 1024 * 1024) {
      M.toast && M.toast(`حجم فایل نباید بیشتر از ${M.fmtNum(maxMB)} مگابایت باشد.`, 'error');
      return null;
    }
    const dataUrl = await M.readFileAsDataUrl(file);
    return this.save(dataUrl, { name: file.name, mime: file.type, size: file.size });
  },
};

/* ------------------------------------------------------------------
   6. audit log
   ------------------------------------------------------------------ */
M.Audit = {
  log(action, entity, entityId, meta = {}) {
    const session = M.Auth.session();
    M.Store.commit((s) => {
      s.audit.unshift({
        id: M.uid('aud'), at: Date.now(),
        userId: session ? session.userId : null,
        buildingId: (session && session.buildingId) || meta.buildingId || null,
        action, entity, entityId: entityId || null, meta,
      });
      s.audit = s.audit.slice(0, 800);
    }, { silent: true });
  },
  LABELS: {
    login: 'ورود', 'login.otp': 'ورود با کد', 'register.manager': 'ثبت‌نام مدیر',
    'register.resident': 'ثبت‌نام ساکن', logout: 'خروج',
    'invoice.create': 'صدور فاکتور', 'invoice.generate': 'صدور گروهی شارژ',
    'invoice.void': 'ابطال فاکتور', 'invoice.delete': 'حذف فاکتور', 'invoice.latefees': 'اعمال جریمه تأخیر',
    'payment.confirm': 'تأیید پرداخت', 'payment.request': 'درخواست پرداخت',
    'payment.reject': 'رد پرداخت', 'payment.refund': 'برگشت پرداخت',
    'unit.create': 'افزودن واحد', 'unit.update': 'ویرایش واحد', 'unit.delete': 'حذف واحد',
    'unit.access': 'تغییر دسترسی واحد',
    'expense.create': 'ثبت هزینه', 'expense.update': 'ویرایش هزینه',
    'expense.approve': 'تأیید هزینه', 'expense.delete': 'حذف هزینه',
    'announcement.create': 'انتشار اطلاعیه', 'announcement.update': 'ویرایش اطلاعیه',
    'announcement.delete': 'حذف اطلاعیه',
    'ticket.create': 'ثبت درخواست', 'ticket.status': 'تغییر وضعیت درخواست', 'ticket.comment': 'پاسخ به درخواست',
    'poll.create': 'ساخت رأی‌گیری', 'poll.close': 'بستن رأی‌گیری', 'poll.vote': 'ثبت رأی',
    'sms.send': 'ارسال پیامک', 'sms.topup': 'افزایش اعتبار پیامک',
    'plan.upgrade': 'ارتقای پلن', 'plan.downgrade': 'کاهش پلن',
    'password.change': 'تغییر رمز', 'password.reset': 'بازیابی رمز',
    'meter.readings': 'ثبت قرائت کنتور', 'meter.invoice': 'صدور از کنتور',
    'reserve.request': 'درخواست رزرو', 'reserve.decide': 'تصمیم رزرو',
    'building.update': 'ویرایش ساختمان', 'building.create': 'ساخت ساختمان',
    'fund.entry': 'سند صندوق', 'doc.upload': 'بارگذاری سند', 'doc.delete': 'حذف سند',
    'asset.service': 'ثبت سرویس تجهیز', 'staff.add': 'افزودن همکار',
    'settings.update': 'تغییر تنظیمات', 'data.restore': 'بازیابی داده', 'data.wipe': 'پاک‌سازی داده',
  },
  label(action) {
    return M.Audit.LABELS[action] || action;
  },
  color(action) {
    const s = String(action || '');
    if (s.includes('delete') || s.includes('void') || s.includes('reject') || s.includes('wipe')) return 'danger';
    if (s.includes('confirm') || s.includes('approve') || s.includes('upgrade') || s.includes('create')) return 'green';
    if (s.includes('sms') || s.includes('poll') || s.includes('plan')) return 'violet';
    if (s.includes('payment') || s.includes('invoice')) return 'amber';
    return 'blue';
  },
  ENTITIES: {
    user: 'کاربر', building: 'ساختمان', unit: 'واحد', invoice: 'فاکتور', payment: 'پرداخت',
    expense: 'هزینه', announcement: 'اطلاعیه', ticket: 'درخواست', poll: 'رأی‌گیری',
    reservation: 'رزرو', sms: 'پیامک', doc: 'سند', asset: 'تجهیز', staff: 'همکار',
    settings: 'تنظیمات', meter: 'کنتور', fund: 'صندوق', feedback: 'بازخورد',
  },
  entityLabel(entity) {
    return M.Audit.ENTITIES[entity] || entity || '—';
  },
  query({ entityId = null, buildingId = null, action = null, limit = 100 } = {}) {
    const s = M.Store.state;
    return s.audit
      .filter((a) => (!entityId || a.entityId === entityId)
        && (!buildingId || a.buildingId === buildingId)
        && (!action || a.action === action))
      .slice(0, limit)
      .map((a) => Object.assign({}, a, { actorName: (s.users.find((u) => u.id === a.userId) || {}).name || 'سیستم' }));
  },
};

/* ------------------------------------------------------------------
   7. notifications
   ------------------------------------------------------------------ */
M.Notify = {
  push(userId, payload) {
    if (!userId) return;
    M.Store.commit((s) => {
      s.notifications.unshift({
        id: M.uid('ntf'), userId,
        buildingId: payload.buildingId || (M.Auth.session() || {}).buildingId || null,
        type: payload.type || 'system', title: payload.title || '', body: payload.body || '',
        link: payload.link || null, read: false, at: Date.now(),
      });
      s.notifications = s.notifications.slice(0, 400);
    }, { silent: true });
    M.Bus.emit('notifications:changed');
  },
  pushMany(userIds, payload) {
    M.uniq(userIds.filter(Boolean)).forEach((uid) => M.Notify.push(uid, payload));
  },
  markRead(id) {
    M.Store.commit((s) => {
      const n = s.notifications.find((x) => x.id === id);
      if (n) n.read = true;
    });
    M.Bus.emit('notifications:changed');
  },
  markAllRead(userId) {
    M.Store.commit((s) => {
      s.notifications.forEach((n) => { if (n.userId === userId) n.read = true; });
    });
    M.Bus.emit('notifications:changed');
  },
  clear(userId) {
    M.Store.commit((s) => {
      s.notifications = s.notifications.filter((n) => n.userId !== userId);
    });
    M.Bus.emit('notifications:changed');
  },
};

/* ------------------------------------------------------------------
   8. tiny event bus
   ------------------------------------------------------------------ */
M.Bus = (function () {
  const map = new Map();
  return {
    on(evt, fn) {
      if (!map.has(evt)) map.set(evt, new Set());
      map.get(evt).add(fn);
      return () => map.get(evt).delete(fn);
    },
    emit(evt, payload) {
      (map.get(evt) || new Set()).forEach((fn) => {
        try { fn(payload); } catch (e) { console.error('[bus]', evt, e); }
      });
    },
  };
})();

/* ------------------------------------------------------------------
   9. auth & permissions
   ------------------------------------------------------------------ */
M.Auth = (function () {
  const SESSION_KEY = 'session';
  let session = null; // { userId, buildingId, at, remember }

  function load() {
    session = M.storage.get(SESSION_KEY, null);
    if (session && !M.S.user(session.userId)) session = null;
    return session;
  }

  function persist() {
    if (session) M.storage.set(SESSION_KEY, session);
    else M.storage.remove(SESSION_KEY);
  }

  function currentUser() {
    const s = api.session();
    return s ? M.S.user(s.userId) : null;
  }

  function currentBuilding() {
    const s = api.session();
    if (!s) return null;
    return M.S.building(s.buildingId);
  }

  async function verifyPassword(user, password) {
    if (!user) return false;
    if (!user.passwordHash) {
      // demo seeds keep a plain hint so the app is usable out of the box
      return !!user.plainDemo && user.plainDemo === password;
    }
    const hash = await M.hashPassword(password, user.salt, user.iterations || 150000);
    return M.safeEqual(hash, user.passwordHash);
  }

  async function login({ mobile, password, role }) {
    const user = M.S.userByMobile(mobile);
    if (!user) return { ok: false, error: 'کاربری با این شماره موبایل پیدا نشد.' };
    if (role && user.role !== role && !(role === 'manager' && (user.role === 'accountant' || user.role === 'staff')))
      return { ok: false, error: 'این حساب با نقش انتخاب‌شده هم‌خوانی ندارد.' };
    if (user.status === 'blocked') return { ok: false, error: 'این حساب مسدود شده است. با پشتیبانی تماس بگیرید.' };
    const locked = user.lockUntil && user.lockUntil > Date.now();
    if (locked) {
      const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return { ok: false, error: `به دلیل تلاش‌های ناموفق، حساب ${M.fmtNum(mins)} دقیقه قفل است.` };
    }
    const ok = await verifyPassword(user, password);
    if (!ok) {
      M.Store.commit((s) => {
        const u = s.users.find((x) => x.id === user.id);
        if (!u) return;
        u.failedAttempts = (u.failedAttempts || 0) + 1;
        if (u.failedAttempts >= 5) {
          u.lockUntil = Date.now() + 5 * 60000;
          u.failedAttempts = 0;
        }
      }, { silent: true });
      return { ok: false, error: 'رمز عبور نادرست است.' };
    }
    M.Store.commit((s) => {
      const u = s.users.find((x) => x.id === user.id);
      if (!u) return;
      u.failedAttempts = 0;
      u.lockUntil = null;
      u.lastLoginAt = Date.now();
    }, { silent: true });

    const buildings = M.S.buildingsOf(user.id);
    session = {
      userId: user.id,
      buildingId: (buildings[0] || {}).id || null,
      at: Date.now(),
    };
    persist();
    M.Audit.log('login', 'user', user.id);
    return { ok: true, user };
  }

  /** resident login: building code + unit number + phone (+ sandbox OTP) */
  function findResidentUnit({ code, unitNumber }) {
    const building = M.S.buildingByCode(code);
    if (!building) return { error: 'کد ساختمان یافت نشد.' };
    const unit = M.S.unitByNumber(building.id, unitNumber);
    if (!unit) return { error: 'واحدی با این شماره در این ساختمان نیست.' };
    return { building, unit };
  }

  function requestOtp({ mobile, purpose = 'login', buildingId = null, unitId = null }) {
    const err = M.validate.mobile(mobile);
    if (err) return { ok: false, error: err };
    const code = M.settings.smsOtpLength ? M.numericCode(4) : M.numericCode(4);
    const rec = {
      id: M.uid('otp'), mobile: M.toEn(mobile), code, purpose, buildingId, unitId,
      expiresAt: Date.now() + 3 * 60000, used: false, createdAt: Date.now(),
    };
    M.Store.commit((s) => {
      s.otps = s.otps.filter((o) => o.expiresAt > Date.now()).slice(-30);
      s.otps.push(rec);
    }, { silent: true });
    M.Bus.emit('otp:sent', rec);
    return { ok: true, code, expiresAt: rec.expiresAt, id: rec.id };
  }

  function verifyOtp({ mobile, code }) {
    const m = M.toEn(mobile).replace(/\D/g, '');
    const c = M.toEn(code).replace(/\D/g, '');
    const rec = [...M.Store.state.otps].reverse().find((o) => o.mobile === m && !o.used);
    if (!rec) return { ok: false, error: 'کدی برای این شماره درخواست نشده است.' };
    if (rec.expiresAt < Date.now()) return { ok: false, error: 'کد منقضی شده است؛ دوباره درخواست دهید.' };
    if (rec.tries >= 4) return { ok: false, error: 'تعداد تلاش‌ها بیش از حد مجاز است.' };
    if (rec.code !== c) {
      M.Store.commit((s) => {
        const o = s.otps.find((x) => x.id === rec.id);
        if (o) o.tries = (o.tries || 0) + 1;
      }, { silent: true });
      return { ok: false, error: 'کد وارد‌شده درست نیست.' };
    }
    M.Store.commit((s) => {
      const o = s.otps.find((x) => x.id === rec.id);
      if (o) o.used = true;
    }, { silent: true });
    return { ok: true, record: rec };
  }

  /** create resident account if the phone matches a unit, then open session */
  function loginResidentByUnit({ code, unitNumber, mobile, otpCode }) {
    const found = findResidentUnit({ code, unitNumber });
    if (found.error) return { ok: false, error: found.error };
    const { building, unit } = found;
    const phone = M.toEn(mobile).replace(/\D/g, '');
    const knownPhone = [unit.ownerPhone, unit.tenantPhone].filter(Boolean).map((p) => M.toEn(p).replace(/\D/g, ''));
    if (knownPhone.length && !knownPhone.includes(phone))
      return { ok: false, error: 'این شماره برای این واحد ثبت نشده است. با مدیر ساختمان تماس بگیرید.' };
    const otp = verifyOtp({ mobile, code: otpCode });
    if (!otp.ok) return otp;

    let user = M.Store.state.users.find(
      (u) => u.role === 'resident' && u.unitId === unit.id && M.toEn(u.mobile).replace(/\D/g, '') === phone
    );
    if (!user) {
      user = {
        id: M.uid('usr'), role: 'resident',
        name: phone === M.toEn(unit.tenantPhone).replace(/\D/g, '') ? unit.tenantName || 'ساکن' : unit.ownerName || 'ساکن',
        mobile: phone, passwordHash: '', salt: '', iterations: 0,
        buildingIds: [building.id], unitId: unit.id,
        residencyType: phone === M.toEn(unit.tenantPhone).replace(/\D/g, '') ? 'tenant' : 'owner',
        status: 'active', createdAt: Date.now(), avatarColor: M.avatarColor(phone),
      };
      M.Store.commit((s) => {
        s.users.push(user);
        const u = s.units.find((x) => x.id === unit.id);
        if (u) u.userId = user.id;
      }, { silent: true });
    }
    session = { userId: user.id, buildingId: building.id, at: Date.now(), viaOtp: true };
    persist();
    M.Audit.log('login.otp', 'unit', unit.id);
    return { ok: true, user, building, unit };
  }

  /** instant demo access — role shortcuts used by the demo buttons */
  function demoLogin(role) {
    const map = {
      manager: 'usr_manager',
      accountant: 'usr_acc',
      staff: 'usr_staff',
      resident: 'usr_res_1',
      owner: 'usr_owner',
    };
    const user = M.S.user(map[role] || map.manager);
    if (!user) return { ok: false, error: 'حساب دمو پیدا نشد.' };
    const buildings = M.S.buildingsOf(user.id);
    session = { userId: user.id, buildingId: (buildings[0] || {}).id || null, at: Date.now(), demo: true };
    persist();
    return { ok: true, user };
  }

  async function registerManager({ name, mobile, password, buildingName, address, unitCount, city }) {
    const checks = [
      M.validate.required(name, 'نام و نام خانوادگی'),
      M.validate.mobile(mobile),
      M.validate.password(password),
      M.validate.required(buildingName, 'نام ساختمان'),
    ].filter(Boolean);
    if (checks.length) return { ok: false, error: checks[0] };
    if (M.S.userByMobile(mobile)) return { ok: false, error: 'با این شماره قبلاً ثبت‌نام شده است. وارد شوید.' };

    const salt = M.newSalt();
    const passwordHash = await M.hashPassword(password, salt, 120000);
    const now = Date.now();
    const userId = M.uid('usr');
    const buildingId = M.uid('bld');
    const count = Math.max(1, Math.min(200, Number(unitCount) || 1));

    const building = {
      id: buildingId, code: M.numericCode(5), goldCode: M.numericCode(6), managerId: userId,
      name: buildingName.trim(), address: (address || '').trim(), city: city || '', province: '', district: '',
      postalCode: '', floors: Math.max(1, Math.ceil(count / 2)), unitCount: count, totalArea: count * 110,
      builtYear: M.toJalali().jy - 5, plan: 'free', planStartedAt: null, planExpiresAt: null,
      createdAt: now,
      billingConfig: { method: 'equal', dueDay: 10, penaltyRate: 0, graceDays: 5, autoInvoice: false, baseCharge: 700000, currency: 'تومان' },
      settings: { maskPhones: false, allowResidentChat: true, allowResidentTickets: true, allowResidentReservations: true, allowResidentDocs: true, lateFee: false },
      staffIds: [],
    };

    const units = [];
    for (let i = 1; i <= count; i++) {
      units.push({
        id: M.uid('unt'), buildingId, number: String(i), floor: Math.ceil(i / 2), area: 110,
        coefficient: Math.round((1 / count) * 10000) / 100, rooms: 2, parking: 0, storage: 0,
        occupancy: 'empty', residentsCount: 0, ownerName: '', ownerPhone: '', tenantName: '',
        tenantPhone: '', accessCode: M.numericCode(6), intercom: String(100 + i),
        moveInDate: now, note: '', userId: null,
      });
    }

    const user = {
      id: userId, role: 'manager', name: name.trim(), mobile: M.toEn(mobile),
      passwordHash, salt, iterations: 120000, buildingIds: [buildingId],
      status: 'active', createdAt: now, avatarColor: M.avatarColor(name),
    };

    M.Store.commit((s) => {
      s.users.push(user);
      s.buildings.push(building);
      s.units.push(...units);
      M.C.CHARGE_HEADS.slice(0, 5).forEach((h, idx) => {
        s.charges.push({
          id: M.uid('chg'), buildingId, title: h.label, method: h.method,
          defaultAmount: [700000, 90000, 120000, 50000, 90000][idx] || 50000, active: true, order: idx,
        });
      });
      M.C.AMENITIES_DEFAULT.slice(0, 2).forEach((a, idx) => {
        s.amenities.push({
          id: M.uid('amn'), buildingId, name: a.name, fee: a.fee, openFrom: a.from, openTo: a.to,
          slotMinutes: a.slot, rules: '', capacity: 10, active: true,
        });
      });
      s.notifications.unshift({
        id: M.uid('ntf'), userId, buildingId, type: 'system',
        title: 'به مهسا خوش آمدید 🎉', body: 'برای شروع، واحدها را تکمیل کنید و اولین شارژ را صادر کنید.',
        link: 'units', read: false, at: now,
      });
    });

    session = { userId, buildingId, at: now };
    persist();
    M.Audit.log('register.manager', 'building', buildingId);
    return { ok: true, user, building };
  }

  async function changePassword(userId, oldPassword, newPassword) {
    const user = M.S.user(userId);
    if (!user) return { ok: false, error: 'کاربر یافت نشد.' };
    const ok = await verifyPassword(user, oldPassword);
    if (!ok) return { ok: false, error: 'رمز فعلی درست نیست.' };
    const err = M.validate.password(newPassword);
    if (err) return { ok: false, error: err };
    const salt = M.newSalt();
    const hash = await M.hashPassword(newPassword, salt, 120000);
    M.Store.commit((s) => {
      const u = s.users.find((x) => x.id === userId);
      if (u) { u.passwordHash = hash; u.salt = salt; u.iterations = 120000; delete u.plainDemo; }
    });
    M.Audit.log('password.change', 'user', userId);
    return { ok: true };
  }

  function logout() {
    session = null;
    persist();
    M.Bus.emit('auth:changed', null);
  }

  function switchBuilding(buildingId) {
    if (!session) return;
    if (!M.S.buildingsOf(session.userId).some((b) => b.id === buildingId)) return;
    session.buildingId = buildingId;
    persist();
    M.Bus.emit('building:changed', buildingId);
  }

  const api = {
    init: load,
    session() {
      if (session === null) load();
      return session;
    },
    currentUser, currentBuilding, login, logout, registerManager, changePassword,
    requestOtp, verifyOtp, loginResidentByUnit, demoLogin, switchBuilding, findResidentUnit,
    verifyPassword,
    get isAuthed() { return !!api.session(); },
  };
  return api;
})();

/* ------------------------------------------------------------------
   10. permissions + plan gating
   ------------------------------------------------------------------ */
M.Perm = {
  MATRIX: {
    manager: [
      'dashboard:view', 'units:manage', 'billing:manage', 'payments:manage', 'expenses:manage',
      'reports:view', 'announcements:manage', 'tickets:manage', 'chat:use', 'sms:send',
      'meters:manage', 'reservations:manage', 'polls:manage', 'documents:manage', 'assets:manage',
      'staff:manage', 'settings:manage', 'plan:manage', 'audit:view', 'residents:manage',
    ],
    accountant: [
      'dashboard:view', 'billing:manage', 'payments:manage', 'expenses:manage', 'reports:view',
      'documents:manage', 'chat:use', 'tickets:view', 'audit:view',
    ],
    staff: ['dashboard:view', 'tickets:manage', 'chat:use', 'assets:view', 'meters:manage', 'reservations:view'],
    resident: ['resident:view', 'chat:use', 'tickets:create', 'reservations:create', 'polls:vote', 'documents:view'],
    owner: ['*'],
  },
  can(action) {
    const user = M.Auth.currentUser();
    if (!user) return false;
    const perms = this.MATRIX[user.role] || [];
    if (perms.includes('*') || perms.includes(action)) return true;
    if (action.endsWith(':view')) return perms.includes(action.replace(':view', ':manage'));
    if (action.endsWith(':create')) return perms.includes(action.replace(':create', ':manage'));
    return false;
  },
  /** plan feature gate for the active building */
  feature(name) {
    const feature = M.C.FEATURES[name];
    if (!feature) return { allowed: true };
    const b = M.Auth.currentBuilding();
    if (!b) return { allowed: false, reason: 'ساختمانی انتخاب نشده است.' };
    if (feature.minPlan === 'free') return { allowed: true };
    if (b.plan === 'premium' && (!b.planExpiresAt || b.planExpiresAt > Date.now())) return { allowed: true };
    return { allowed: false, reason: `این قابلیت در پلن برتر فعال است.`, feature: name };
  },
  planLabel(building) {
    if (!building) return '—';
    return building.plan === 'premium' && (!building.planExpiresAt || building.planExpiresAt > Date.now())
      ? 'برتر'
      : 'رایگان';
  },
  unitLimitReached(buildingId) {
    const b = M.S.building(buildingId);
    if (!b) return false;
    if (b.plan === 'premium') return false;
    return M.S.units(buildingId).length >= M.C.PLANS.free.unitLimit;
  },
};
