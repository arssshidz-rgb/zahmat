import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
await p.goto('file:///home/user/mahsa/dist/index.html');
await p.waitForTimeout(500);
await p.evaluate(() => { M.Auth.demoLogin('manager'); const bd = M.Auth.currentBuilding(); if (M.Perm.planLabel(bd) !== 'برتر') M.Plan.upgrade(bd.id, 12); });
const routes = ['app/dashboard','app/units','app/billing','app/payments','app/expenses','app/accounting','app/reports','app/announcements','app/tickets','app/chat','app/meters','app/reservations','app/polls','app/documents','app/assets','app/staff','app/sms','app/settings','app/audit'];
const allow = new Set(['CSV','PDF','Excel','mahsa','app','IRANSansX','zarinpal','Zarinpal','kavenegar','Kavenegar','sms','SMS','url','http','https','demo','Demo','otp','OTP','owner','resident','manager','staff','accountant','webp','png','jpg']);
const found = {};
for (const r of routes) {
  await p.evaluate((x) => { location.hash = '#/' + x; }, r);
  await p.waitForTimeout(320);
  const words = await p.evaluate(() => {
    const m = document.getElementById('pageMount');
    const t = m ? m.innerText : '';
    return [...new Set((t.match(/[A-Za-z][A-Za-z0-9_.@-]{2,}/g) || []))];
  });
  const bad = words.filter(w => !allow.has(w));
  if (bad.length) found[r] = bad;
}
console.log(JSON.stringify(found, null, 2));
await b.close();
