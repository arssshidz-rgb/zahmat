import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
await p.goto('file:///home/user/mahsa/dist/index.html');
await p.waitForTimeout(600);
await p.evaluate(() => {
  M.Auth.demoLogin('manager');
  const bd = M.Auth.currentBuilding();
  M.Plan.downgrade(bd.id);
  location.hash = '#/app/sms';
});
await p.waitForTimeout(900);
await p.screenshot({ path: 'shots/50-plan-gate.png' });
await p.evaluate(() => { M.Actions['shell.upgrade'] ? M.Actions['shell.upgrade']() : null; });
await p.waitForTimeout(500);
await p.screenshot({ path: 'shots/51-upgrade.png' });
await p.keyboard.press('Escape');
await p.waitForTimeout(300);
// free-plan units limit banner
await p.evaluate(() => { location.hash = '#/app/units'; });
await p.waitForTimeout(600);
await p.screenshot({ path: 'shots/52-units-free.png' });
await b.close();
