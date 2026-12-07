/* ============================================================
   مهسا · Auth screens: manager login, signup wizard, resident OTP
   ============================================================ */

M.AuthPages = (function () {
  function shell({ title, subtitle, body, footer = '', side = {} }) {
    const root = document.getElementById('appRoot');
    const landing = document.getElementById('landingRoot');
    if (landing) landing.hidden = true;
    root.hidden = false;
    root.classList.add('auth-mode');
    root.innerHTML = `<div class="auth-wrap">
      <aside class="auth-art">
        <div class="aa-logo"><span class="mark">${M.icon('layers', 18).__raw}</span> مهسا</div>
        <div>
          <h2>${M.esc(side.title || 'مدیریت ساختمان، ساده و شفاف')}</h2>
          <p>${M.esc(side.text || 'شارژ، هزینه، اطلاعیه و خرابی‌ها را یک‌جا مدیریت کن و به ساکنین شفافیت بده.')}</p>
          <div class="aa-points">
            ${(side.points || ['شارژ و فاکتور خودکار', 'پرداخت آنلاین و رسید', 'اطلاعیه با رسید خواندن', 'حسابداری و گزارش مجمع'])
              .map((p) => `<div>${M.icon('checkCircle', 17).__raw} ${M.esc(p)}</div>`)
              .join('')}
          </div>
        </div>
        <div class="aa-foot"><span>نسخه ${M.toFa(M.config.version)}</span><span>قابل استقرار روی سرور ایران</span><span>mahsa.app</span></div>
      </aside>
      <main class="auth-panel">
        <div class="auth-form">
          <div class="af-head">
            <h1>${M.esc(title)}</h1>
            ${subtitle ? `<p>${M.esc(subtitle)}</p>` : ''}
          </div>
          ${body}
          ${footer}
        </div>
      </main>
    </div>`;
    M.UI.bindMoneyInputs(root);
    return root;
  }

  /* ---------------- manager login ---------------- */
  function login(prefill = '') {
    const root = shell({
      title: 'ورود به پنل مدیریت',
      subtitle: 'با شماره موبایل و رمز عبور وارد شوید',
      body: `<div class="auth-tabs" id="loginTabs">
          <button class="on" data-tab="manager">مدیر و همکاران</button>
          <button data-tab="resident">ساکنین</button>
        </div>
        <form id="loginForm" autocomplete="on">
          ${M.UI.field({ label: 'شماره موبایل', name: 'mobile', type: 'tel', placeholder: '۰۹۱۲۳۴۵۶۷۸۹', value: prefill, required: true, attrs: 'autocomplete="username" maxlength="11"' })}
          ${M.UI.field({
            label: 'رمز عبور', name: 'password', type: 'password', placeholder: '••••••••', required: true,
            attrs: 'autocomplete="current-password"',
          })}
          <div class="row-b mb16">
            <label class="check"><input type="checkbox" name="remember" checked><span>مرا به خاطر بسپار</span></label>
            <button type="button" class="link-btn" data-action="forgot">رمز را فراموش کردم</button>
          </div>
          <div class="err-msg mb12" id="loginErr" style="display:none"></div>
          <button class="btn btn-primary btn-lg btn-block" type="submit" id="loginBtn">ورود</button>
        </form>
        <div class="auth-divider">یا</div>
        <div class="grid grid-2" style="gap:8px">
          <button class="btn btn-outline btn-sm" data-demo="manager">${M.icon('crown', 14).__raw} دموی مدیر</button>
          <button class="btn btn-outline btn-sm" data-demo="resident">${M.icon('home', 14).__raw} دموی ساکن</button>
        </div>
        <div class="auth-note mt16">
          حساب‌های نمایشی: مدیر <b class="ltr">09121234567</b> / <b class="ltr">Mahsa@1234</b> —
          سامانه <b class="ltr">09120000000</b> / <b class="ltr">Admin@1234</b>
        </div>`,
      footer: `<p class="small muted mt16 center">حساب ندارید؟ <button class="link-btn" data-go="register">ساخت ساختمان جدید</button></p>`,
      side: { title: 'خوش برگشتی 👋', text: 'همه‌چیز همان‌جاست که گذاشتی: شارژها، پرداخت‌ها، پیام‌ها و گزارش‌ها.' },
    });

    M.delegate(root, 'click', '[data-tab]', (ev, btn) => {
      if (btn.dataset.tab === 'resident') M.Router.go('resident');
    });
    M.delegate(root, 'click', '[data-go]', (ev, btn) => M.Router.go(btn.dataset.go));
    M.delegate(root, 'click', '[data-demo]', (ev, btn) => demo(btn.dataset.demo));
    root.querySelector('[data-action="forgot"]').onclick = forgotFlow;

    const form = root.querySelector('#loginForm');
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const errEl = root.querySelector('#loginErr');
      const btn = root.querySelector('#loginBtn');
      const mobile = form.querySelector('[name="mobile"]').value;
      const password = form.querySelector('[name="password"]').value;
      const mErr = M.validate.mobile(mobile);
      if (mErr) { errEl.textContent = mErr; errEl.style.display = 'block'; return; }
      if (!password) { errEl.textContent = 'رمز عبور را وارد کنید.'; errEl.style.display = 'block'; return; }
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> در حال ورود…';
      const res = await M.Auth.login({ mobile, password });
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'ورود';
        return;
      }
      errEl.style.display = 'none';
      M.toast(`خوش آمدید ${res.user.name} 👋`, 'success', 2600);
      M.Shell.unmount();
      const user = res.user;
      if (user.role === 'resident') M.Router.go('me/home');
      else if (user.role === 'owner') M.Router.go('admin/overview');
      else M.Router.go('app/dashboard');
    });
  }

  function demo(role) {
    const res = M.Auth.demoLogin(role);
    if (!res.ok) return M.toast(res.error, 'error');
    M.toast(`ورود نمایشی با نقش ${M.label('ROLES', res.user.role)}`, 'success', 2500);
    M.Shell.unmount();
    M.Router.go(role === 'owner' ? 'admin/overview' : role === 'resident' ? 'me/home' : 'app/dashboard');
  }

  /* ---------------- register wizard ---------------- */
  function register() {
    let step = 1;
    const data = { name: '', mobile: '', password: '', buildingName: '', city: 'تهران', unitCount: 12, address: '' };

    const root = shell({
      title: 'ساخت ساختمان در مهسا',
      subtitle: 'در سه قدم کوتاه، پنل مدیریت ساختمان خودت را بساز',
      body: `<div id="regBody"></div>`,
      side: {
        title: 'امروز شروع کن، فردا راحت باش',
        text: 'ثبت‌نام رایگان است و تا ۱۰ واحد بدون هزینه کار می‌کند. کد ساختمان و کد طلایی به‌صورت خودکار ساخته می‌شود.',
        points: ['بدون نیاز به کارت بانکی', 'واحدها را بعداً هم می‌توانی اضافه کنی', 'پشتیبان‌گیری کامل از داده‌ها', 'قابل اجرا روی سرور خودت'],
      },
    });
    const bodyEl = root.querySelector('#regBody');

    function stepsBar() {
      const items = ['حساب مدیر', 'اطلاعات ساختمان', 'پایان'];
      return `<div class="onb-steps">${items
        .map(
          (label, i) => `<div class="onb-step ${step === i + 1 ? 'on' : step > i + 1 ? 'done' : ''}">
            <span class="os-n">${step > i + 1 ? M.icon('check', 12).__raw : M.fmtNum(i + 1)}</span>
            <span>${M.esc(label)}</span>
            ${i < items.length - 1 ? '<span class="os-line"></span>' : ''}
          </div>`
        )
        .join('')}</div>`;
    }

    function renderStep() {
      if (step === 1) {
        bodyEl.innerHTML = `${stepsBar()}
          <form id="step1">
            ${M.UI.field({ label: 'نام و نام خانوادگی', name: 'name', value: data.name, placeholder: 'مثلاً رضا محمدی', required: true })}
            ${M.UI.field({ label: 'شماره موبایل', name: 'mobile', type: 'tel', value: data.mobile, placeholder: '۰۹۱۲۳۴۵۶۷۸۹', required: true, attrs: 'maxlength="11"', hint: 'با همین شماره وارد می‌شوید و کد ساختمان به آن پیامک می‌شود.' })}
            <div class="grid grid-2" style="gap:0 12px">
              ${M.UI.field({ label: 'رمز عبور', name: 'password', type: 'password', required: true, attrs: 'autocomplete="new-password"' })}
              ${M.UI.field({ label: 'تکرار رمز', name: 'password2', type: 'password', required: true, attrs: 'autocomplete="new-password"' })}
            </div>
            <div id="pwdMeter" class="mb12"></div>
            <div class="err-msg mb12" id="e1" style="display:none"></div>
            <button class="btn btn-primary btn-lg btn-block" type="submit">ادامه ${M.icon('arrowLeft', 16).__raw}</button>
          </form>
          <p class="small muted mt16 center">حساب دارید؟ <button class="link-btn" data-go="login">وارد شوید</button></p>`;
        const form = bodyEl.querySelector('#step1');
        const pwd = form.querySelector('[name="password"]');
        pwd.addEventListener('input', () => {
          const st = M.strength(pwd.value);
          bodyEl.querySelector('#pwdMeter').innerHTML = `<div class="row g8">
            <div class="grow">${M.UI.progress(st.percent, st.score >= 4 ? 'green' : st.score >= 3 ? 'amber' : 'red')}</div>
            <span class="tiny muted">${M.esc(st.label)}</span></div>`;
        });
        form.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const v = M.UI.formValues(form);
          const errs = [
            M.validate.required(v.name, 'نام'),
            M.validate.mobile(v.mobile),
            M.validate.password(v.password),
            v.password !== v.password2 ? 'تکرار رمز مطابقت ندارد.' : null,
            M.S.userByMobile(v.mobile) ? 'با این شماره قبلاً حساب ساخته شده است. وارد شوید.' : null,
          ].filter(Boolean);
          if (errs.length) {
            const e = bodyEl.querySelector('#e1');
            e.textContent = errs[0];
            e.style.display = 'block';
            return;
          }
          Object.assign(data, v);
          step = 2;
          renderStep();
        });
      } else if (step === 2) {
        bodyEl.innerHTML = `${stepsBar()}
          <form id="step2">
            ${M.UI.field({ label: 'نام ساختمان', name: 'buildingName', value: data.buildingName, placeholder: 'مثلاً برج آفتاب', required: true })}
            <div class="grid grid-2" style="gap:0 12px">
              ${M.UI.field({ label: 'شهر', name: 'city', value: data.city, placeholder: 'تهران' })}
              ${M.UI.field({ label: 'تعداد واحد', name: 'unitCount', type: 'number', value: data.unitCount, required: true, hint: 'پلن رایگان حداکثر ۱۰ واحد' })}
            </div>
            ${M.UI.field({ label: 'نشانی ساختمان', name: 'address', type: 'textarea', rows: 2, value: data.address, placeholder: 'خیابان، کوچه، پلاک' })}
            <div class="panel-soft mb16 small" style="line-height:1.9">
              ${M.icon('info', 14).__raw} بعد از ساخت، می‌توانید واحدها، ساکنین، شارژ و اطلاعیه‌ها را کامل کنید.
            </div>
            <div class="err-msg mb12" id="e2" style="display:none"></div>
            <div class="row g8">
              <button class="btn btn-ghost" type="button" data-back>${M.icon('arrowRight', 16).__raw} بازگشت</button>
              <button class="btn btn-primary btn-lg grow" type="submit" id="createBtn">ساخت ساختمان</button>
            </div>
          </form>`;
        const form = bodyEl.querySelector('#step2');
        bodyEl.querySelector('[data-back]').onclick = () => { step = 1; renderStep(); };
        form.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const v = M.UI.formValues(form);
          if (!v.buildingName) {
            const e = bodyEl.querySelector('#e2');
            e.textContent = 'نام ساختمان را وارد کنید.';
            e.style.display = 'block';
            return;
          }
          Object.assign(data, v);
          const btn = bodyEl.querySelector('#createBtn');
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner"></span> در حال ساخت…';
          const res = await M.Auth.registerManager({
            name: data.name, mobile: data.mobile, password: data.password,
            buildingName: data.buildingName, address: data.address, city: data.city, unitCount: data.unitCount,
          });
          if (!res.ok) {
            btn.disabled = false;
            btn.textContent = 'ساخت ساختمان';
            const e = bodyEl.querySelector('#e2');
            e.textContent = res.error;
            e.style.display = 'block';
            return;
          }
          step = 3;
          renderStep(res.building);
        });
      } else {
        const b = M.S.buildingsOf((M.Auth.currentUser() || {}).id)[0];
        bodyEl.innerHTML = `${stepsBar()}
          <div class="center mb16">
            <div style="width:54px;height:54px;border-radius:16px;background:var(--green-soft);color:var(--green-deep);display:grid;place-items:center;margin:0 auto 12px">${M.icon('checkCircle', 28).__raw}</div>
            <h3 style="font-size:17px">ساختمان ساخته شد 🎉</h3>
            <p class="small muted mt4">این کدها را برای ساکنین و ورود مجدد نگه دارید.</p>
          </div>
          <div class="mb12">
            <label class="label">کد ساختمان (برای ورود ساکنین)</label>
            <div class="code-block mt4">${M.toFa(b.code)} ${M.UI.copyBtn(b.code)}</div>
          </div>
          <div class="mb16">
            <label class="label">کد طلایی (ورود مدیر در دستگاه دیگر)</label>
            <div class="code-block gold mt4">${M.toFa(b.goldCode)} ${M.UI.copyBtn(b.goldCode)}</div>
          </div>
          <div class="auth-note mb16">
            ${M.icon('alert', 14).__raw} کد طلایی مثل کلید اصلی است؛ آن را در اختیار دیگران نگذارید.
          </div>
          <button class="btn btn-primary btn-lg btn-block" data-finish>ورود به پنل مدیریت</button>`;
        M.UI.bindCopy(bodyEl);
        bodyEl.querySelector('[data-finish]').onclick = () => {
          M.Shell.unmount();
          M.Router.go('app/dashboard');
        };
      }
    }
    M.delegate(root, 'click', '[data-go]', (ev, btn) => M.Router.go(btn.dataset.go));
    renderStep();
  }

  /* ---------------- resident login (building code + unit + OTP) ---------------- */
  function resident() {
    const state = { building: null, unit: null, mobile: '', otp: null };

    const root = shell({
      title: 'ورود ساکنین',
      subtitle: 'با کد ساختمان و شماره واحد وارد شوید',
      body: `<div id="resBody"></div>
        <div class="auth-divider">یا</div>
        <div class="grid grid-2" style="gap:8px">
          <button class="btn btn-outline btn-sm" data-demo="resident">${M.icon('home', 14).__raw} دموی ساکن</button>
          <button class="btn btn-ghost btn-sm" data-go="login">${M.icon('shield', 14).__raw} ورود مدیر</button>
        </div>`,
      side: {
        title: 'واحدت را مدیریت کن',
        text: 'شارژ ماه را ببین و همان‌جا پرداخت کن، خرابی را با عکس گزارش بده و در تصمیم‌های ساختمان رأی بده.',
        points: ['پرداخت آنلاین شارژ', 'پیگیری درخواست‌ها', 'اطلاعیه و مجمع', 'رزرو امکانات مشترک'],
      },
    });
    const bodyEl = root.querySelector('#resBody');

    M.delegate(root, 'click', '[data-go]', (ev, btn) => M.Router.go(btn.dataset.go));
    M.delegate(root, 'click', '[data-demo]', () => demo('resident'));

    function step1() {
      bodyEl.innerHTML = `<form id="r1">
          ${M.UI.field({ label: 'کد ساختمان', name: 'code', type: 'tel', placeholder: '۴۸۲۱۳', required: true, attrs: 'maxlength="8"', hint: 'این کد را از مدیر ساختمان بگیرید.' })}
          <div class="err-msg mb12" id="er1" style="display:none"></div>
          <button class="btn btn-primary btn-lg btn-block" type="submit">ادامه ${M.icon('arrowLeft', 16).__raw}</button>
        </form>
        <div class="auth-note mt16">${M.icon('info', 14).__raw} کد نمونه در این دمو: <b class="ltr">48213</b></div>`;
      const form = bodyEl.querySelector('#r1');
      const codeInput = form.querySelector('[name="code"]');
      codeInput.addEventListener('input', () => (codeInput.value = M.toEn(codeInput.value).replace(/\D/g, '')));
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const code = M.toEn(codeInput.value).trim();
        const building = M.S.buildingByCode(code);
        const e = form.parentElement.querySelector('#er1');
        if (!building) { e.textContent = 'ساختمانی با این کد پیدا نشد.'; e.style.display = 'block'; return; }
        state.building = building;
        step2();
      });
    }

    function step2() {
      const units = M.S.units(state.building.id);
      bodyEl.innerHTML = `<div class="panel-soft mb16 row g10">
          <span class="bs-ico" style="width:30px;height:30px;border-radius:9px;background:var(--blue-soft);color:var(--blue-deep);display:grid;place-items:center">${M.icon('building', 15).__raw}</span>
          <div><div style="font-size:13px;font-weight:800">${M.esc(state.building.name)}</div>
          <div class="tiny muted">${M.fmtNum(units.length)} واحد</div></div>
        </div>
        <form id="r2">
          ${M.UI.field({ label: 'شماره واحد', name: 'unit', type: 'tel', required: true, placeholder: 'مثلاً ۳', hint: 'شماره واحد و شماره موبایل باید با اطلاعات ثبت‌شده مدیر یکی باشد.' })}
          ${M.UI.field({ label: 'شماره موبایل', name: 'mobile', type: 'tel', required: true, placeholder: '۰۹۱۲۳۴۵۶۷۸۹', attrs: 'maxlength="11"' })}
          <div class="err-msg mb12" id="er2" style="display:none"></div>
          <div class="row g8">
            <button class="btn btn-ghost" type="button" data-back>${M.icon('arrowRight', 16).__raw}</button>
            <button class="btn btn-primary btn-lg grow" type="submit">دریافت کد ورود</button>
          </div>
        </form>
        <div class="auth-note mt12">واحدهای نمونه: ${units.slice(0, 4).map((u) => `<b>${M.fmtNum(u.number)}</b>`).join(' · ')}</div>`;
      bodyEl.querySelector('[data-back]').onclick = step1;
      const form = bodyEl.querySelector('#r2');
      const unitInput = form.querySelector('[name="unit"]');
      unitInput.addEventListener('input', () => (unitInput.value = M.toEn(unitInput.value).replace(/\D/g, '')));
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const v = M.UI.formValues(form);
        const found = M.Auth.findResidentUnit({ code: state.building.code, unitNumber: v.unit });
        const e = bodyEl.querySelector('#er2');
        if (found.error) { e.textContent = found.error; e.style.display = 'block'; return; }
        const phone = M.toEn(v.mobile).replace(/\D/g, '');
        const known = [found.unit.ownerPhone, found.unit.tenantPhone].filter(Boolean).map((p) => M.toEn(p).replace(/\D/g, ''));
        if (known.length && !known.includes(phone)) {
          e.textContent = 'این شماره برای این واحد ثبت نشده است. با مدیر ساختمان هماهنگ کنید.';
          e.style.display = 'block';
          return;
        }
        state.unit = found.unit;
        state.mobile = phone;
        const otp = M.Auth.requestOtp({ mobile: phone, purpose: 'resident-login', buildingId: state.building.id, unitId: found.unit.id });
        if (!otp.ok) { e.textContent = otp.error; e.style.display = 'block'; return; }
        state.otp = otp;
        step3();
      });
    }

    function step3() {
      bodyEl.innerHTML = `<div class="center mb16">
          <div style="font-size:13px;color:var(--muted)">کد ۴ رقمی به شماره <b class="ltr">${M.toFa(state.mobile)}</b> ارسال شد</div>
        </div>
        <div class="pin-inputs mb16" id="pinWrap">
          ${[0, 1, 2, 3].map((i) => `<input type="tel" inputmode="numeric" maxlength="1" data-pin="${i}" aria-label="رقم ${i + 1}"/>`).join('')}
        </div>
        <div class="err-msg center mb12" id="er3" style="display:none"></div>
        <button class="btn btn-primary btn-lg btn-block" id="verifyBtn">تأیید و ورود</button>
        <div class="row-b mt12">
          <button class="link-btn" id="resendBtn">ارسال مجدد کد</button>
          <span class="tiny muted" id="otpTimer">۳:۰۰</span>
        </div>
        <div class="auth-note mt16">
          ${M.icon('info', 14).__raw} حالت سندباکس: کد ارسال‌شده <b class="ltr">${M.toFa(state.otp.code)}</b> است (در محیط واقعی پیامک می‌شود).
        </div>`;
      const inputs = M.$$('[data-pin]', bodyEl);
      inputs.forEach((inp, i) => {
        inp.addEventListener('input', () => {
          inp.value = M.toEn(inp.value).replace(/\D/g, '').slice(0, 1);
          if (inp.value && i < 3) inputs[i + 1].focus();
          if (inputs.every((x) => x.value)) verify();
        });
        inp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Backspace' && !inp.value && i > 0) inputs[i - 1].focus();
        });
      });
      inputs[0].focus();

      let remain = 180;
      const timerEl = bodyEl.querySelector('#otpTimer');
      const iv = setInterval(() => {
        remain--;
        if (remain <= 0) {
          clearInterval(iv);
          timerEl.textContent = 'منقضی شد';
          return;
        }
        timerEl.textContent = `${M.fmtNum(Math.floor(remain / 60))}:${M.fmtNum(String(remain % 60).padStart(2, '0'))}`;
      }, 1000);

      function verify() {
        const code = inputs.map((i) => i.value).join('');
        const res = M.Auth.loginResidentByUnit({
          code: state.building.code, unitNumber: state.unit.number, mobile: state.mobile, otpCode: code,
        });
        const e = bodyEl.querySelector('#er3');
        if (!res.ok) {
          e.textContent = res.error;
          e.style.display = 'block';
          inputs.forEach((i) => (i.value = ''));
          inputs[0].focus();
          return;
        }
        clearInterval(iv);
        M.toast(`خوش آمدید ${res.user.name} 👋`, 'success');
        M.Shell.unmount();
        M.Router.go('me/home');
      }
      bodyEl.querySelector('#verifyBtn').onclick = verify;
      bodyEl.querySelector('#resendBtn').onclick = () => {
        const otp = M.Auth.requestOtp({ mobile: state.mobile, purpose: 'resident-login', buildingId: state.building.id, unitId: state.unit.id });
        if (otp.ok) {
          state.otp = otp;
          M.toast('کد جدید ارسال شد (سندباکس: ' + M.toFa(otp.code) + ')', 'info', 5000);
        }
      };
    }

    step1();
  }

  /* ---------------- forgot password ---------------- */
  function forgotFlow() {
    M.UI.modal({
      title: 'بازیابی رمز عبور',
      subtitle: 'با کد طلایی ساختمان، رمز جدید تعیین کنید',
      body: `${M.UI.field({ label: 'شماره موبایل حساب', name: 'mobile', type: 'tel', placeholder: '۰۹۱۲۳۴۵۶۷۸۹', required: true })}
        ${M.UI.field({ label: 'کد طلایی ساختمان', name: 'gold', type: 'password', placeholder: '۶ رقمی', required: true, hint: 'کد طلایی هنگام ساخت ساختمان نمایش داده شد.' })}
        ${M.UI.field({ label: 'رمز جدید', name: 'password', type: 'password', required: true })}
        <div class="err-msg" id="fErr" style="display:none"></div>`,
      footer: `<button class="btn btn-primary grow" data-reset>تعیین رمز جدید</button>`,
      onMount(el, api) {
        el.querySelector('[data-reset]').onclick = async () => {
          const v = M.UI.formValues(el);
          const errEl = el.querySelector('#fErr');
          const user = M.S.userByMobile(v.mobile);
          const errs = [
            M.validate.mobile(v.mobile),
            user ? null : 'حسابی با این شماره نیست.',
            M.validate.password(v.password),
          ].filter(Boolean);
          if (errs.length) { errEl.textContent = errs[0]; errEl.style.display = 'block'; return; }
          const buildings = M.S.buildingsOf(user.id);
          const match = buildings.find((b) => String(b.goldCode) === M.toEn(v.gold).trim());
          if (!match) { errEl.textContent = 'کد طلایی نادرست است.'; errEl.style.display = 'block'; return; }
          const salt = M.newSalt();
          const hash = await M.hashPassword(v.password, salt, 120000);
          M.Store.commit((s) => {
            const u = s.users.find((x) => x.id === user.id);
            u.passwordHash = hash;
            u.salt = salt;
            u.iterations = 120000;
            delete u.plainDemo;
          });
          M.Audit.log('password.reset', 'user', user.id);
          api.close();
          M.toast('رمز عبور جدید تنظیم شد. اکنون وارد شوید.', 'success', 4000);
        };
      },
    });
  }

  return { login, register, resident, forgotFlow, shell };
})();
