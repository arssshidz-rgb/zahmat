import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message));
p.on('requestfailed', r => { const u = r.url(); if (!u.startsWith('data:')) errs.push('net ' + u); });
await p.goto('http://localhost:8099/', { waitUntil: 'load' });
await p.waitForTimeout(1500);
const info = await p.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  return {
    title: document.title,
    landing: !!document.querySelector('#landingRoot .hero'),
    fontLoaded: document.fonts.check('16px Vazirmatn'),
    sw: !!reg,
    controller: !!navigator.serviceWorker.controller,
  };
});
console.log(info);
await p.evaluate(() => { M.Auth.demoLogin('manager'); location.hash = '#/app/dashboard'; });
await p.waitForTimeout(900);
console.log('dashboard kpis:', await p.evaluate(() => document.querySelectorAll('.kpi').length));
await p.screenshot({ path: 'shots/70-railway-server.png' });
console.log('errors:', errs);
await b.close();
