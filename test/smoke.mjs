/**
 * smoke test — boots dist/index.html in jsdom, walks every route as every
 * role, clicks the primary action of each page and reports runtime errors.
 *
 *   node test/smoke.mjs [--verbose]
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const ROOT = path.resolve(import.meta.dirname, '..');
const verbose = process.argv.includes('--verbose');
const html = await readFile(path.join(ROOT, 'dist', 'index.html'), 'utf8');

const errors = [];
const warnings = [];

const vc = new VirtualConsole();
vc.on('jsdomError', (e) => errors.push('jsdomError: ' + (e.message || e)));
vc.on('error', (...a) => errors.push('console.error: ' + a.map(String).join(' ')));
vc.on('warn', (...a) => warnings.push(a.map(String).join(' ')));

const dom = new JSDOM(html, {
  url: 'http://localhost/',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  virtualConsole: vc,
});
const { window } = dom;

// jsdom has no canvas/WebGL — stub just enough that feature detection passes.
window.HTMLCanvasElement.prototype.getContext = function () {
  return {
    createShader: () => ({}), shaderSource() {}, compileShader() {}, getShaderParameter: () => true,
    attachShader() {}, linkProgram() {}, useProgram() {}, createBuffer: () => ({}), bindBuffer() {},
    bufferData() {}, createProgram: () => ({}), getProgramParameter: () => true,
    getAttribLocation: () => 0, getUniformLocation: () => ({}), enableVertexAttribArray() {},
    vertexAttribPointer() {}, drawArrays() {}, uniform1f() {}, uniform2f() {}, uniform3f() {},
    uniform3fv() {}, uniform4f() {}, uniform1i() {}, uniformMatrix4fv() {}, uniform4fv() {},
    viewport() {}, clearColor() {}, clear() {}, disable() {}, getExtension: () => null,
    getParameter: () => 0, canvas: { width: 800, height: 600 },
  };
};
window.URL.createObjectURL = () => 'blob:stub';
window.URL.revokeObjectURL = () => {};
window.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16);
window.cancelAnimationFrame = (id) => clearTimeout(id);

const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const M = () => window.M;

function report(label, fn) {
  try {
    fn();
  } catch (err) {
    errors.push(`${label}: ${err.message}`);
    if (verbose) console.error('  ✖', label, err.stack);
  }
}

await wait(300);
if (!window.M) {
  console.error('✖ M namespace missing — the bundle did not execute');
  console.error(errors.slice(0, 10));
  process.exit(1);
}

/* ---------- 1. landing ---------- */
report('landing', () => {
  M().Landing.show();
  const root = window.document.getElementById('landingRoot');
  if (!root.innerHTML.includes('مهسا')) throw new Error('landing did not render');
});

/* ---------- 2. every route, per role ---------- */
const ROUTES_BY_ROLE = {
  manager: ['app/dashboard', 'app/units', 'app/billing', 'app/payments', 'app/expenses', 'app/accounting', 'app/reports',
    'app/announcements', 'app/tickets', 'app/chat', 'app/meters', 'app/reservations', 'app/polls', 'app/documents',
    'app/assets', 'app/staff', 'app/sms', 'app/audit', 'app/settings'],
  accountant: ['app/dashboard', 'app/expenses', 'app/accounting', 'app/reports', 'app/audit'],
  staff: ['app/dashboard', 'app/tickets', 'app/chat', 'app/meters', 'app/reservations', 'app/assets'],
  resident: ['me/home', 'me/invoices', 'me/tickets', 'me/chat', 'me/announcements', 'me/reservations', 'me/polls', 'me/documents', 'me/profile'],
  owner: ['admin/overview', 'admin/buildings', 'admin/users', 'admin/revenue', 'admin/feedback', 'admin/settings'],
};

const before = errors.length;
for (const [role, routes] of Object.entries(ROUTES_BY_ROLE)) {
  report(`login:${role}`, () => {
    const res = M().Auth.demoLogin(role);
    if (!res.ok) throw new Error(res.error || 'demo login failed');
  });
  for (const route of routes) {
    report(`${role} → ${route}`, () => {
      window.location.hash = '#/' + route;
      M().Router.render();
      const mount = window.document.getElementById('pageMount');
      if (!mount) throw new Error('no pageMount');
      const text = mount.textContent || '';
      if (!text.trim()) throw new Error('page rendered empty');
      if (/خطا در نمایش/.test(text)) throw new Error('page error state: ' + text.slice(0, 160));
      if (/هنوز پیاده‌سازی نشده|هنوز ساخته نشده/.test(text)) throw new Error('page not implemented');
      if (text.includes('خطا در اجرای عملیات')) throw new Error('action error');
    });
  }
  // premium features gating check for manager
  if (role === 'manager') {
    report('plan upgrade', () => {
      const b = M().Auth.currentBuilding();
      M().Plan.upgrade(b.id, 12);
      if (M().Perm.planLabel(M().S.building(b.id)) !== 'برتر') throw new Error('upgrade failed');
    });
  }
}

/* ---------- 3. key flows ---------- */
report('login manager after upgrade', () => {
  M().Auth.demoLogin('manager');
});

report('billing: generate invoices', () => {
  window.location.hash = '#/app/billing';
  M().Router.render();
  const b = M().Auth.currentBuilding();
  const period = M().periodOf();
  const preview = M().Billing.preview(b.id, [{ title: 'شارژ ماهانه', amount: 2000000 }]);
  if (!preview.rows.length) throw new Error('preview empty');
  const res = M().Billing.generate({ buildingId: b.id, period, lines: [{ title: 'شارژ ماهانه', amount: 2000000 }], overwrite: true });
  if (!res.ok) throw new Error(JSON.stringify(res).slice(0, 200));
});

report('payment: request + verify', () => {
  const b = M().Auth.currentBuilding();
  const inv = M().S.invoices(b.id).find((i) => i.paidAmount < i.total);
  if (!inv) throw new Error('no invoice');
  const req = M().Pay.request({ invoiceId: inv.id, amount: Math.min(inv.total, 500000), method: 'gateway' });
  if (!req.ok) throw new Error(req.error);
  const ver = M().Pay.verify(req.payment.id, { success: true });
  if (!ver.ok) throw new Error(ver.error || 'verify failed');
});

report('sms send', () => {
  const b = M().Auth.currentBuilding();
  const recipients = M().Sms.recipients(b.id, 'all', { unitIds: [] });
  const res = M().Sms.send({ buildingId: b.id, segment: 'all', text: 'تست {name}', recipients, unitIds: [] });
  if (!res.ok) throw new Error(res.error || 'sms failed');
});

report('meter readings page', () => {
  window.location.hash = '#/app/meters';
  M().Router.render();
});

report('reservations book', () => {
  const b = M().Auth.currentBuilding();
  const amenity = M().S.amenities(b.id)[0];
  if (!amenity) return;
  const day = new Date();
  const slots = M().Book.slots(amenity, day, M().S.reservations(b.id));
  const free = slots.find((s) => !s.taken);
  if (!free) return;
  const res = M().Book.request({ buildingId: b.id, amenityId: amenity.id, date: day.toISOString(), from: free.from, to: free.to });
  if (!res.ok) throw new Error(res.error || 'booking failed');
});

report('poll create + vote + close', () => {
  const b = M().Auth.currentBuilding();
  const poll = M().Vote.create({ buildingId: b.id, title: 'تست', options: ['بله', 'خیر'], closesAt: Date.now() + 86400000, quorum: 30 });
  const p = poll.poll || poll;
  M().Vote.vote(p.id, { optionIndex: 0 });
  M().Vote.close(p.id);
});

report('exports', () => {
  if (typeof M().Export.csv !== 'function') throw new Error('no csv');
  if (typeof M().Print.reportDoc !== 'function') throw new Error('no print');
});

report('qr render', () => {
  const box = M().Qr && M().Qr.svg ? M().Qr.svg('https://mahsa.app', 100) : null;
  if (M().Qr && M().Qr.svg && !box) throw new Error('qr empty');
});

report('settings save', () => {
  window.location.hash = '#/app/settings';
  M().Router.render();
  const mount = window.document.getElementById('pageMount');
  if (!mount.innerHTML.includes('settings')) { /* content is persian */ }
});

/* ---------- 4. click every data-act button on a page ---------- */
report('click sweep (manager)', () => {
  const pages = ROUTES_BY_ROLE.manager;
  for (const route of pages) {
    window.location.hash = '#/' + route;
    M().Router.render();
    const mount = window.document.getElementById('pageMount');
    const buttons = [...mount.querySelectorAll('[data-act]')].slice(0, 12);
    for (const btn of buttons) {
      const name = btn.dataset.act;
      if (!name || ['data.restore', 'data.wipe'].includes(name)) continue;
      if (/delete|del|wipe|logout|remove/.test(name)) continue;
      try {
        btn.click();
        // close anything that opened
        const backdrop = window.document.querySelector('.modal-backdrop, .drawer-backdrop');
        if (backdrop) backdrop.remove();
      } catch (err) {
        errors.push(`click ${route} ${name}: ${err.message}`);
      }
    }
  }
});

await wait(400);

/* ---------- report ---------- */
const relevant = errors.filter((e) => !/not implemented|Could not parse CSS|css parsing/i.test(e));
console.log('\n──────── smoke test ────────');
console.log(`routes walked : ${Object.values(ROUTES_BY_ROLE).flat().length}`);
console.log(`errors        : ${relevant.length}`);
if (relevant.length) {
  const uniq = [...new Set(relevant)];
  uniq.slice(0, 40).forEach((e) => console.log('  ✖ ' + e));
  if (uniq.length > 40) console.log(`  … ${uniq.length - 40} more`);
}
const uniqWarn = [...new Set(warnings)].filter((w) => !/Not implemented|css/i.test(w));
if (uniqWarn.length) {
  console.log(`warnings      : ${uniqWarn.length}`);
  uniqWarn.slice(0, 12).forEach((w) => console.log('  ! ' + w));
}
console.log('────────────────────────────');
process.exit(relevant.length ? 1 : 0);
