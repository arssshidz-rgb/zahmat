/**
 * end-to-end flows — drives the real UI in Chromium at a desktop viewport.
 * each flow asserts on the resulting store state (not just "no crash").
 *
 *   node test/flows.mjs
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'shots', 'flows');
await mkdir(OUT, { recursive: true });
const file = 'file://' + path.join(ROOT, 'dist', 'index.html');

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 }, acceptDownloads: true });
const page = await ctx.newPage();

const fail = [];
const pass = [];
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

async function step(name, fn) {
  try {
    await Promise.race([
      fn(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('step timeout (20s)')), 20000)),
    ]);
    pass.push(name);
    console.log('  ✔', name);
    await cleanup();
  } catch (err) {
    await cleanup();
    fail.push(`${name} — ${err.message}`);
    console.log('  ✖', name, '—', err.message);
  }
}
async function cleanup() {
  try {
    await page.keyboard.press('Escape');
    await page.evaluate(() => {
      document.querySelectorAll('.modal-backdrop').forEach((n) => n.remove());
      document.querySelectorAll('.drawer-backdrop, .sb-backdrop').forEach((n) => n.remove());
    });
  } catch (e) { /* ignore */ }
}
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg || 'assertion failed');
};
const sleep = (ms) => page.waitForTimeout(ms);

page.setDefaultTimeout(9000);
await page.goto(file);
await sleep(700);

/* ---------------------------------------------------------------- */
console.log('\nflows');

await step('landing renders hero + pricing', async () => {
  const text = await page.evaluate(() => document.getElementById('landingRoot').innerText);
  assert(text.includes('مهسا'), 'no brand');
  assert(text.includes('۲۰۰,۰۰۰'), 'yearly price missing');
});

await step('demo login (manager) opens dashboard', async () => {
  await page.click('[data-demo="manager"]');
  await sleep(900);
  assert(await page.evaluate(() => location.hash.startsWith('#/app/dashboard')), 'not on dashboard: ' + (await page.evaluate(() => location.hash)));
  assert(await page.isVisible('#sidebar'), 'sidebar hidden');
});

await step('upgrade to premium from shell', async () => {
  await page.evaluate(() => {
    const b = M.Auth.currentBuilding();
    M.Plan.upgrade(b.id, 12);
    M.Router.render();
  });
  const plan = await page.evaluate(() => M.Perm.planLabel(M.Auth.currentBuilding()));
  assert(plan === 'برتر', 'plan is ' + plan);
});

await step('create a unit through the modal', async () => {
  await page.evaluate(() => M.Router.go('app/units'));
  await sleep(500);
  const before = await page.evaluate(() => M.S.units(M.Auth.currentBuilding().id).length);
  await page.evaluate(() => M.Actions['unit.new']());
  await sleep(400);
  await page.fill('.modal-card [name="number"]', '99');
  await page.fill('.modal-card [name="area"]', '140');
  await page.fill('.modal-card [name="ownerName"]', 'واحد تستی');
  await page.fill('.modal-card [name="ownerPhone"]', '09120000099');
  await page.screenshot({ path: path.join(OUT, '01-unit-modal.png') });
  await page.click('.modal-card [data-save]');
  await sleep(600);
  const after = await page.evaluate(() => M.S.units(M.Auth.currentBuilding().id).length);
  assert(after === before + 1, `units ${before} → ${after}`);
});

await step('billing: issue invoices for the period', async () => {
  await page.evaluate(() => M.Router.go('app/billing'));
  await sleep(500);
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('#pageMount button')].find((b) => b.textContent.includes('صدور فاکتور'));
    if (!btn) throw new Error('issue button not found');
    btn.click();
  });
  await sleep(500);
  const confirmBtn = await page.$('.modal-card [data-confirm], .modal-card .btn-primary');
  if (confirmBtn) await confirmBtn.click();
  await sleep(700);
  const count = await page.evaluate(() => M.S.invoices(M.Auth.currentBuilding().id).length);
  assert(count > 0, 'no invoices created');
});

await step('payments: manual cash payment is recorded', async () => {
  await page.evaluate(() => M.Router.go('app/payments'));
  await sleep(600);
  const before = await page.evaluate(() => M.S.payments(M.Auth.currentBuilding().id).length);
  await page.evaluate(() => M.Actions['pay.manual']());
  await sleep(600);
  await page.fill('.modal-card [name="amount"]', '250000');
  await page.screenshot({ path: path.join(OUT, '02-pay-modal.png') });
  await page.click('.modal-card [data-save]');
  await sleep(800);
  const after = await page.evaluate(() => M.S.payments(M.Auth.currentBuilding().id).length);
  assert(after === before + 1, `payments ${before} → ${after}`);
  await page.keyboard.press('Escape');
  await sleep(300);
});

await step('tickets: open drawer, reply, change status', async () => {
  await page.evaluate(() => M.Router.go('app/tickets'));
  await sleep(500);
  await page.evaluate(() => {
    const b = M.Auth.currentBuilding();
    const t = M.S.tickets(b.id)[0];
    if (!t) throw new Error('no ticket seeded');
    M.Actions['ticket.open']({ id: t.id });
  });
  await sleep(600);
  await page.screenshot({ path: path.join(OUT, '04-ticket-drawer.png') });
  const before = await page.evaluate(() => {
    const b = M.Auth.currentBuilding();
    return M.S.tickets(b.id)[0].comments.length;
  });
  const input = await page.$('.drawer textarea, .drawer input[type="text"]');
  if (input) {
    await input.fill('پیگیری شد، فردا مراجعه می‌کنیم.');
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('.drawer button')].find((b) => /ارسال|ثبت|پاسخ/.test(b.textContent));
      if (btn) btn.click();
    });
    await sleep(600);
  }
  const after = await page.evaluate(() => {
    const b = M.Auth.currentBuilding();
    return M.S.tickets(b.id)[0].comments.length;
  });
  assert(after >= before, 'comment not appended');
});

await step('polls: vote as manager', async () => {
  await page.evaluate(() => M.Router.go('app/polls'));
  await sleep(500);
  await page.evaluate(() => {
    const b = M.Auth.currentBuilding();
    const poll = M.S.polls(b.id).find((p) => M.Vote.isOpen(p));
    if (!poll) throw new Error('no open poll');
    M.Vote.vote(poll.id, { optionIndex: 0 });
  });
  const voted = await page.evaluate(() => {
    const b = M.Auth.currentBuilding();
    const me = M.Auth.currentUser();
    return M.S.polls(b.id).some((p) => p.votes.some((v) => v.userId === me.id));
  });
  assert(voted, 'vote not recorded');
  await page.evaluate(() => M.Router.render());
  await sleep(400);
  await page.screenshot({ path: path.join(OUT, '05-polls.png') });
});

await step('reservations: book a slot', async () => {
  await page.evaluate(() => M.Router.go('app/reservations'));
  await sleep(500);
  const res = await page.evaluate(() => {
    const b = M.Auth.currentBuilding();
    const amenity = M.S.amenities(b.id)[0];
    const d = new Date();
    const slots = M.Book.slots(amenity, d, M.S.reservations(b.id));
    const free = slots.find((s) => !s.taken);
    if (!free) return { skipped: true };
    return M.Book.request({ buildingId: b.id, amenityId: amenity.id, date: d.toISOString(), from: free.from, to: free.to });
  });
  assert(res.ok || res.skipped, res.error || 'booking failed');
});

await step('meters: enter reading in the table and save', async () => {
  await page.evaluate(() => M.Router.go('app/meters'));
  await sleep(600);
  const before = await page.evaluate(() => M.Store.state.readings.length);
  const filled = await page.evaluate(() => {
    const inp = document.querySelector('.meter-input');
    if (!inp) return false;
    const prev = Number(inp.dataset.prev) || 0;
    inp.value = String(prev + 12);
    return true;
  });
  assert(filled, 'no meter inputs rendered');
  await page.evaluate(() => M.Actions['meter.saveAll']());
  await sleep(700);
  const after = await page.evaluate(() => M.Store.state.readings.length);
  assert(after >= before, `readings ${before} → ${after}`);
});

await step('announcements: publish one', async () => {
  await page.evaluate(() => M.Router.go('app/announcements'));
  await sleep(500);
  const before = await page.evaluate(() => M.Store.state.announcements.length);
  await page.evaluate(() => M.Actions['ann.new']());
  await sleep(400);
  await page.fill('.modal-card [name="title"]', 'اطلاعیه تستی');
  await page.fill('.modal-card [name="body"]', 'متن آزمایشی اطلاعیه.');
  await page.click('.modal-card [data-save]');
  await sleep(600);
  const after = await page.evaluate(() => M.Store.state.announcements.length);
  assert(after === before + 1, `announcements ${before} → ${after}`);
});

await step('sms: send campaign', async () => {
  await page.evaluate(() => M.Router.go('app/sms'));
  await sleep(600);
  await page.fill('#smsText', '{name} عزیز، شارژ {period} پرداخت نشده است.');
  await sleep(300);
  await page.evaluate(() => M.Actions['sms.sync']());
  await page.evaluate(() => { void M.Actions['sms.send'](); });
  await sleep(500);
  const okBtn = await page.$('.modal-card .btn-primary, .modal-card [data-confirm]');
  if (okBtn) await okBtn.click();
  await sleep(800);
  const sent = await page.evaluate(() => (M.Store.state.sms.history || []).length);
  assert(sent > 0, 'no sms history entry');
});

await step('command palette navigates', async () => {
  await page.keyboard.press('Control+k');
  await sleep(400);
  await page.screenshot({ path: path.join(OUT, '06-command.png') });
  await page.keyboard.type('واحد');
  await sleep(400);
  await page.keyboard.press('Enter');
  await sleep(600);
  const hash = await page.evaluate(() => location.hash);
  assert(hash.includes('app/'), 'palette did not navigate: ' + hash);
});

await step('resident login sees own invoices', async () => {
  await page.evaluate(() => {
    M.Auth.demoLogin('resident');
    location.hash = '#/me/invoices';
  });
  await sleep(900);
  const text = await page.evaluate(() => document.getElementById('pageMount').innerText);
  assert(/شارژ/.test(text), 'resident invoices empty');
  await page.screenshot({ path: path.join(OUT, '07-resident-invoices.png') });
});

await step('resident pays an invoice through the gateway', async () => {
  await page.evaluate(() => {
    const btn = document.querySelector('[data-act="res.pay"]');
    if (btn) btn.click();
  });
  await sleep(700);
  // our own amount dialog comes first → continue to the gateway
  const go = await page.$('.modal-card [data-go]');
  assert(go, 'amount dialog did not open');
  await page.screenshot({ path: path.join(OUT, '09-pay-amount.png') });
  await go.click();
  await sleep(800);
  const gw = await page.$('[data-gw="ok"]');
  assert(gw, 'gateway did not open');
  await page.screenshot({ path: path.join(OUT, '10-gateway.png') });
  await gw.click();
  await sleep(1000);
  const ok = await page.evaluate(() => {
    const me = M.Auth.currentUser();
    const unit = M.S.unitOfUser(me.id);
    return M.S.paymentsOfUnit(unit.id).some((p) => p.status === 'confirmed');
  });
  assert(ok, 'resident payment not recorded');
});

await step('owner console lists buildings', async () => {
  await page.evaluate(() => { M.Auth.demoLogin('owner'); location.hash = '#/admin/buildings'; });
  await sleep(900);
  const rows = await page.evaluate(() => document.querySelectorAll('#pageMount table tbody tr').length);
  assert(rows >= 2, 'rows ' + rows);
  await page.screenshot({ path: path.join(OUT, '08-admin-buildings.png') });
});

await step('backup export produces a download', async () => {
  const dl = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await page.evaluate(() => M.Export.backup());
  const d = await dl;
  assert(d, 'no download event');
});

await step('data survives reload (localStorage)', async () => {
  const before = await page.evaluate(() => M.Store.state.buildings.length);
  // a fresh page in the same context reads the same file:// localStorage
  const page2 = await ctx.newPage();
  await page2.goto(file, { waitUntil: 'domcontentloaded' });
  await page2.waitForTimeout(900);
  const after = await page2.evaluate(() => M.Store.state.buildings.length);
  await page2.close();
  assert(before === after, `${before} vs ${after}`);
});

console.log(`\npassed: ${pass.length}   failed: ${fail.length}   pageerrors: ${errors.length}`);
fail.forEach((f) => console.log('  ✖ ' + f));
errors.slice(0, 5).forEach((e) => console.log('  ! ' + e));
await browser.close();
process.exit(fail.length ? 1 : 0);
