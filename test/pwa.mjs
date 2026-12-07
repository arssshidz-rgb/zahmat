import { chromium } from 'playwright';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8080/index.html', { waitUntil: 'load' });
await p.waitForTimeout(1500);
const sw = await p.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  return { registered: !!reg, scope: reg && reg.scope, controller: !!navigator.serviceWorker.controller, manifest: document.querySelector('link[rel=manifest]')?.getAttribute('href') };
});
console.log('service worker:', sw);
const manifest = await p.evaluate(async () => (await fetch('manifest.webmanifest')).json());
console.log('manifest name:', manifest.name, '| display:', manifest.display, '| dir:', manifest.dir);
// second load should be served by the SW cache
await p.reload({ waitUntil: 'load' });
await p.waitForTimeout(1200);
console.log('after reload controller:', await p.evaluate(() => !!navigator.serviceWorker.controller));
console.log('title:', await p.title());
// offline check — the SW must serve the shell without the network
await ctx.setOffline(true);
await p.reload({ waitUntil: 'domcontentloaded' }).catch((e) => console.log('offline reload error:', e.message));
await p.waitForTimeout(1200);
const offlineOk = await p.evaluate(() => !!window.M && !!document.getElementById('landingRoot'));
console.log('offline shell loads:', offlineOk);
await ctx.setOffline(false);
console.log('errors:', errs);
await b.close();
