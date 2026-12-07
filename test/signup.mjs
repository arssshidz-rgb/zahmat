/** registration wizard end-to-end */
import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('file:///home/user/mahsa/dist/index.html');
await p.waitForTimeout(700);
await p.evaluate(() => M.Router.go('register'));
await p.waitForTimeout(500);

await p.fill('#step1 [name="name"]', 'مدیر آزمایشی');
await p.fill('#step1 [name="mobile"]', '09121112233');
await p.fill('#step1 [name="password"]', 'Test@12345');
await p.fill('#step1 [name="password2"]', 'Test@12345');
await p.click('#step1 button[type="submit"]');
await p.waitForTimeout(600);

await p.fill('#step2 [name="buildingName"]', 'ساختمان آزمایشی');
await p.fill('#step2 [name="unitCount"]', '4');
await p.waitForTimeout(200);
await p.screenshot({ path: 'shots/63-register-step2.png' });
await p.click('#step2 button[type="submit"]');
await p.waitForTimeout(900);
await p.screenshot({ path: 'shots/64-register-done.png' });

const state = await p.evaluate(() => ({
  hash: location.hash,
  authed: !!M.Auth.session(),
  user: (M.Auth.currentUser() || {}).name,
  buildings: M.Store.state.buildings.filter(b => b.name === 'ساختمان آزمایشی').length,
  units: M.Store.state.units.filter(u => u.buildingId === ((M.Auth.currentBuilding() || {}).id)).length,
}));
console.log(state, 'errors:', errs);

// logout → login with the new credentials
await p.evaluate(() => { M.Auth.logout(); M.Router.go('login'); });
await p.waitForTimeout(600);
await p.fill('#loginForm [name="mobile"]', '09121112233');
await p.fill('#loginForm [name="password"]', 'Test@12345');
await p.click('#loginBtn');
await p.waitForTimeout(1200);
console.log('after login hash:', await p.evaluate(() => location.hash), '| user:', await p.evaluate(() => (M.Auth.currentUser()||{}).name));
await b.close();
