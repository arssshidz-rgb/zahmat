/**
 * visual test — loads dist/index.html in real Chromium, walks the app and
 * writes screenshots to ./shots plus a console-error report.
 *
 *   node test/visual.mjs [--headed]
 */
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'shots');
await mkdir(OUT, { recursive: true });
const file = 'file://' + path.join(ROOT, 'dist', 'index.html');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 1 });

const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('requestfailed', (req) => {
  const u = req.url();
  if (!u.startsWith('data:') && !u.startsWith('file:') && !u.includes('fonts.googleapis')) errors.push('net: ' + u);
});

await page.goto(file);
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(OUT, '01-landing.png'), fullPage: false });

// landing full page — scroll first so IntersectionObserver reveals sections
await page.evaluate(async () => {
  const step = window.innerHeight * 0.6;
  const h = document.documentElement.scrollHeight;
  for (let y = 0; y < h; y += step) {
    window.scrollTo({ top: y, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 170));
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  await new Promise((r) => setTimeout(r, 400));
});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT, '02-landing-full.png'), fullPage: true });

async function login(role) {
  await page.evaluate((r) => {
    M.Auth.demoLogin(r);
    M.Shell.unmount();
    M.Router.go(r === 'owner' ? 'admin/overview' : r === 'resident' ? 'me/home' : 'app/dashboard');
  }, role);
  await page.waitForTimeout(500);
}

async function shot(route, name, opts = {}) {
  await page.evaluate((r) => { location.hash = '#/' + r; }, route);
  await page.waitForTimeout(420);
  await page.screenshot({ path: path.join(OUT, name), fullPage: opts.full || false });
}

// ensure premium so gated pages show content
await login('manager');
await page.evaluate(() => {
  const b = M.Auth.currentBuilding();
  if (M.Perm.planLabel(b) !== 'برتر') M.Plan.upgrade(b.id, 12);
  M.Router.render();
});
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT, '03-dashboard.png') });

const managerShots = [
  ['app/units', '04-units.png'],
  ['app/units', '05-units-grid.png'],
  ['app/billing', '06-billing.png'],
  ['app/payments', '07-payments.png'],
  ['app/expenses', '08-expenses.png'],
  ['app/accounting', '09-accounting.png'],
  ['app/reports', '10-reports.png'],
  ['app/announcements', '11-announcements.png'],
  ['app/tickets', '12-tickets.png'],
  ['app/chat', '13-chat.png'],
  ['app/meters', '14-meters.png'],
  ['app/reservations', '15-reservations.png'],
  ['app/polls', '16-polls.png'],
  ['app/documents', '17-documents.png'],
  ['app/assets', '18-assets.png'],
  ['app/staff', '19-staff.png'],
  ['app/sms', '20-sms.png'],
  ['app/settings', '21-settings.png'],
  ['app/audit', '22-audit.png'],
];
for (const [route, name] of managerShots) await shot(route, name);

// dialogs
await page.evaluate(() => { location.hash = '#/app/units'; });
await page.waitForTimeout(400);
await page.evaluate(() => {
  const btn = document.querySelector('[data-act="unit.new"]') || document.querySelector('[data-act="units.new"]');
  if (btn) btn.click();
});
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT, '23-unit-modal.png') });
await page.keyboard.press('Escape');

await page.evaluate(() => { location.hash = '#/app/payments'; });
await page.waitForTimeout(300);
await page.evaluate(() => {
  const btn = document.querySelector('[data-act="pay.manual"]');
  if (btn) btn.click();
});
await page.waitForTimeout(400);
await page.screenshot({ path: path.join(OUT, '24-payment-modal.png') });
await page.keyboard.press('Escape');

// command palette
await page.keyboard.press('Control+k');
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(OUT, '25-command.png') });
await page.keyboard.press('Escape');

// resident
await login('resident');
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT, '26-resident-home.png') });
await shot('me/invoices', '27-resident-invoices.png');
await shot('me/tickets', '28-resident-tickets.png');

// owner
await login('owner');
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT, '29-admin-overview.png') });
await shot('admin/buildings', '30-admin-buildings.png');
await shot('admin/revenue', '31-admin-revenue.png');

// mobile
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await mobile.goto(file);
await mobile.waitForTimeout(800);
await mobile.screenshot({ path: path.join(OUT, '32-mobile-landing.png') });
await mobile.evaluate(() => { M.Auth.demoLogin('manager'); M.Router.go('app/dashboard'); });
await mobile.waitForTimeout(700);
await mobile.screenshot({ path: path.join(OUT, '33-mobile-dashboard.png') });
await mobile.evaluate(() => { document.getElementById('sidebar')?.classList.add('open'); });
await mobile.waitForTimeout(300);
await mobile.screenshot({ path: path.join(OUT, '34-mobile-sidebar.png') });

// dark theme
await page.evaluate(() => {
  M.Auth.demoLogin('manager');
  location.hash = '#/app/dashboard';
  M.Theme.set('dark');
});
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(OUT, '35-dark-dashboard.png') });

// print document
await page.evaluate(() => {
  location.hash = '#/app/billing';
});
await page.waitForTimeout(500);
await page.evaluate(() => {
  const btn = document.querySelector('[data-act="invoice.print"]');
  if (btn) btn.click();
});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT, '36-print.png') });

console.log('screenshots written to shots/');
const uniq = [...new Set(errors)];
console.log('console errors:', uniq.length);
uniq.slice(0, 25).forEach((e) => console.log('  ✖', e));

await browser.close();
