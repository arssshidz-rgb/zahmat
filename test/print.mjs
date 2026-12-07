import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1100, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('file:///home/user/mahsa/dist/index.html');
await p.waitForTimeout(500);
await p.evaluate(() => {
  M.Auth.demoLogin('manager');
  const b = M.Auth.currentBuilding();
  const inv = M.S.invoices(b.id)[0];
  M.Print.show({ title: 'فاکتور', html: M.Print.invoiceDoc(inv, { building: b, unit: M.S.unit(inv.unitId) }) });
});
await p.waitForTimeout(700);
await p.screenshot({ path: 'shots/40-print-invoice.png', fullPage: false });
await p.evaluate(() => { const r = document.getElementById('printRoot'); r.classList.remove('active'); r.innerHTML=''; });
await p.evaluate(() => {
  const b = M.Auth.currentBuilding();
  const unit = M.S.units(b.id)[0];
  M.Print.show({ title: 'صورتحساب', html: M.Print.statementDoc({ building: b, unit, statement: M.Accounting.unitStatement(unit.id) }) });
});
await p.waitForTimeout(600);
await p.screenshot({ path: 'shots/41-print-statement.png' });
await p.evaluate(() => { const r = document.getElementById('printRoot'); r.classList.remove('active'); r.innerHTML=''; });
await p.evaluate(() => {
  const b = M.Auth.currentBuilding();
  const s = M.Reports.overview(b.id, M.periodOf());
  M.Print.show({ title: 'گزارش مالی', html: M.Print.reportDoc({
    building: b, title: 'گزارش مالی', subtitle: 'دوره جاری',
    sections: [
      { type: 'totals', title: 'کل شارژ صادرشده', value: M.fmtToman(s.invoiced) },
      { type: 'totals', title: 'وصول‌شده', value: M.fmtToman(s.collected) },
      { type: 'table', title: 'واحدها', columns: ['واحد', 'بدهی'], rows: M.S.units(b.id).slice(0, 6).map(u => [u.number, M.fmtMoney(M.Money.unitDebt(u.id))]) },
    ],
  }) });
});
await p.waitForTimeout(600);
await p.screenshot({ path: 'shots/42-print-report.png' });
console.log('errors', errs);
await b.close();
