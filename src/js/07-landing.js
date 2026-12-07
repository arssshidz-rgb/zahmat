/* ============================================================
   مهسا · Landing page (marketing site)
   ============================================================ */

M.Landing = (function () {
  let rendered = false;

  const FEATURES = [
    ['receipt', 'شارژ و صورتحساب خودکار', 'هر ماه با یک کلیک برای همه واحدها فاکتور صادر کن؛ تقسیم بر اساس متراژ، ضریب شارژ یا مساوی.', 'blue'],
    ['card', 'پرداخت آنلاین شارژ', 'ساکن با لینک پرداخت، شارژ را همان‌جا تسویه می‌کند. رسید بانکی هم قابل بارگذاری است.', 'green'],
    ['calculator', 'حسابداری و صندوق', 'درآمد، هزینه، دفتر روزانه، ترازنامه و گزارش مجمع؛ همه شفاف و قابل چاپ.', 'teal'],
    ['megaphone', 'اطلاعیه با رسید خواندن', 'می‌دانی چه کسی اطلاعیه را خوانده و چه کسی نه. اطلاعیه فوری را سنجاق کن.', 'violet'],
    ['ticket', 'مدیریت خرابی با SLA', 'ساکن عکس می‌فرستد، تو به سرایدار ارجاع می‌دهی، زمان‌بندی پاسخ خودکار کنترل می‌شود.', 'amber'],
    ['chat', 'گفتگوی داخلی ساختمان', 'به‌جای گروه تلگرام شلوغ، گفتگوی گروهی و خصوصی مدیر و ساکن، با تاریخچه.', 'blue'],
    ['meter', 'کنتور آب، برق و گاز', 'قرائت دوره‌ای، مصرف خودکار و صدور خودکار هزینه روی فاکتور همان ماه.', 'teal'],
    ['calendar', 'رزرو امکانات مشترک', 'سالن اجتماعات، آسانسور حمل بار و پارکینگ مهمان با تقویم و تأیید مدیر.', 'violet'],
    ['vote', 'مجمع و رأی‌گیری آنلاین', 'تصمیم‌های ساختمان با نصاب قانونی و وزن رأی بر اساس ضریب شارژ.', 'blue'],
    ['sms', 'پیامک هدفمند', 'برای بدهکارها، مالک‌ها یا همه؛ با متغیرهای خودکار و محاسبه دقیق هزینه.', 'amber'],
    ['wrench', 'تجهیزات و سرویس دوره‌ای', 'آسانسور، پمپ و ژنراتور؛ یادآوری سرویس، بیمه و گارانتی.', 'teal'],
    ['shield', 'دسترسی و امنیت', 'هر نقش دسترسی خودش را دارد؛ همه عملیات مهم در گزارش فعالیت ثبت می‌شود.', 'violet'],
  ];

  const FAQ = [
    ['آیا استفاده از مهسا رایگان است؟', 'بله. پلن رایگان برای همیشه و تا ۱۰ واحد فعال است و امکانات پایه مثل شارژ، اطلاعیه، خرابی و گفتگو را دارد. پلن برتر واحدهای نامحدود، پیامک، پرداخت آنلاین و گزارش‌های حرفه‌ای را اضافه می‌کند.'],
    ['ساکنین باید چیزی نصب کنند؟', 'نه. مهسا در مرورگر موبایل و دسکتاپ کار می‌کند. هر ساکن با کد ساختمان، شماره واحد و شماره موبایل ثبت‌شده وارد می‌شود.'],
    ['داده‌های ما کجا ذخیره می‌شود؟', 'می‌توانید مهسا را روی سرور خودتان در ایران اجرا کنید تا همه داده‌ها در اختیار خودتان باشد. نسخه‌ای که می‌بینید به‌صورت محلی و آفلاین کار می‌کند و امکان پشتیبان‌گیری کامل دارد.'],
    ['برای ساختمان‌های قدیمی بدون کنتور هم مناسب است؟', 'بله. کنتورها اختیاری هستند؛ اگر متر و قرائت نداشته باشید، فقط شارژ و هزینه‌ها را مدیریت می‌کنید.'],
    ['شرکت مدیریت ساختمان چند ساختمان دارد؛ می‌شود مدیریت کرد؟', 'بله، در پلن برتر می‌توانید چند ساختمان را هم‌زمان مدیریت کنید و بین آن‌ها جابه‌جا شوید.'],
  ];

  const TESTIMONIALS = [
    ['خیلی وقت‌ها یادم می‌رفت کی پرداخت کرده. الان یک نگاه به داشبورد کافیه. اطلاعیه قطعی آب هم دو دقیقه‌ای به همه می‌رسه.', 'رضا محمدی', 'مدیر برج آفتاب — تهران', '#1d4ed8'],
    ['قبض شارژ و رسیدها رو دیگه توی اکسل نگه نمی‌دارم. گزارش مجمع رو مستقیم از سیستم چاپ می‌کنم.', 'الهام کریمی', 'حسابدار مجتمع نگین', '#0d9488'],
    ['از داخل موبایل رسید واریز می‌فرستم و مدیر تأیید می‌کنه. دیگه لازم نیست آپارتمان به آپارتمان برم.', 'سارا احمدی', 'ساکن — برج آفتاب', '#7c3aed'],
  ];

  function header() {
    return `<header class="lp-header" id="lpHeader">
      <div class="wrap">
        <nav class="lp-nav">
          <button class="lp-logo" data-go="">
            <span class="mark">${M.icon('layers', 17).__raw}</span> مهسا
          </button>
          <div class="lp-links">
            <button data-scroll="features">امکانات</button>
            <button data-scroll="tour">نمای پنل</button>
            <button data-scroll="pricing">پلن‌ها</button>
            <button data-scroll="how">چطور کار می‌کند</button>
            <button data-scroll="faq">سوالات</button>
          </div>
          <div class="lp-nav-actions">
            <button class="btn btn-ghost btn-sm" data-go="login">ورود</button>
            <button class="btn btn-primary btn-sm" data-go="register">شروع رایگان</button>
            <button class="icon-btn lp-menu-btn" data-action="mobile-menu" aria-label="منو">${M.icon('menu', 18).__raw}</button>
          </div>
        </nav>
        <div class="lp-mobile" id="lpMobile">
          <button data-scroll="features">امکانات</button>
          <button data-scroll="tour">نمای پنل</button>
          <button data-scroll="pricing">پلن‌ها</button>
          <button data-scroll="how">چطور کار می‌کند</button>
          <button data-scroll="faq">سوالات</button>
          <button data-go="login">ورود مدیر</button>
          <button data-go="resident">ورود ساکنین</button>
        </div>
      </div>
    </header>`;
  }

  function hero() {
    return `<section class="hero">
      <canvas id="fiberCanvas" aria-hidden="true"></canvas>
      <div class="hero-fade"></div>
      <div class="hero-inner wrap">
        <span class="eyebrow"><span class="pulse"></span> نسخه ۳ · مدیریت ساختمان، بدون دردسر</span>
        <h1 class="blur-heading" id="blurHeading" data-text="نگران نباش، مهسا اینجاست"></h1>
        <p class="hero-sub">
          شارژ، رسید، اطلاعیه، خرابی، کنتور و مجمع؛ همه در یک پنل ساده و فارسی.
          دیگر نه اکسل، نه گروه تلگرام شلوغ، نه «رسید رو کجا فرستادم؟»
        </p>
        <div class="hero-actions">
          <button class="pill-btn solid" data-go="register">${M.icon('sparkles', 18).__raw} شروع رایگان</button>
          <button class="pill-btn gold" data-demo="manager">${M.icon('crown', 18).__raw} ورود سریع دمو</button>
        </div>
        <div class="hero-secondary">
          <button class="pill-btn outline small" data-go="login">${M.icon('shield', 15).__raw} ورود مدیر</button>
          <button class="pill-btn outline small" data-go="resident">${M.icon('home', 15).__raw} ورود ساکنین</button>
          <button class="pill-btn outline small" data-demo="owner">${M.icon('server', 15).__raw} پنل سامانه</button>
        </div>
        <div class="hero-meta">
          <span class="hm">${M.icon('checkCircle', 15).__raw} رایگان تا ۱۰ واحد</span>
          <span class="hm">${M.icon('checkCircle', 15).__raw} بدون نیاز به نصب</span>
          <span class="hm">${M.icon('checkCircle', 15).__raw} قابل اجرا روی سرور داخل ایران</span>
          <span class="hm">${M.icon('checkCircle', 15).__raw} پشتیبان‌گیری کامل</span>
        </div>
      </div>
    </section>`;
  }

  function trustStrip() {
    return `<div class="wrap"><div class="trust-strip">
      <span class="ts">${M.icon('shieldCheck', 17).__raw} داده‌های رمزنگاری‌شده</span>
      <span class="ts">${M.icon('wifi', 17).__raw} کار در حالت آفلاین</span>
      <span class="ts">${M.icon('smartphone', 17).__raw} موبایل و دسکتاپ</span>
      <span class="ts">${M.icon('refresh', 17).__raw} همگام‌سازی فوری</span>
      <span class="ts">${M.icon('file', 17).__raw} خروجی PDF و Excel</span>
    </div></div>`;
  }

  function previewMock() {
    const bars = [42, 61, 38, 74, 52, 88, 66, 79, 58, 91, 71, 84];
    return `<div class="wrap"><div class="preview-frame reveal">
      <div class="preview-bar"><i></i><i></i><i></i><span class="url">app.mahsa.ir/dashboard</span></div>
      <div class="preview-body">
        <div class="preview-side">
          <div class="ps-item on"><span class="sq"></span> داشبورد</div>
          <div class="ps-item"><span class="sq"></span> صدور شارژ</div>
          <div class="ps-item"><span class="sq"></span> پرداخت‌ها</div>
          <div class="ps-item"><span class="sq"></span> هزینه‌ها</div>
          <div class="ps-item"><span class="sq"></span> واحدها</div>
          <div class="ps-item"><span class="sq"></span> اطلاعیه‌ها</div>
          <div class="ps-item"><span class="sq"></span> خرابی‌ها</div>
          <div class="ps-item"><span class="sq"></span> کنتورها</div>
        </div>
        <div class="preview-main">
          <div class="preview-kpis">
            <div class="preview-kpi"><div class="pk-label">وصول شارژ</div><div class="pk-value" style="color:var(--green)">۸۷٪</div><div class="pk-bar"><i style="width:87%;background:var(--green)"></i></div></div>
            <div class="preview-kpi"><div class="pk-label">بدهی معوق</div><div class="pk-value" style="color:var(--danger)">۱۲٬۴ م</div><div class="pk-bar"><i style="width:34%;background:var(--danger)"></i></div></div>
            <div class="preview-kpi"><div class="pk-label">موجودی صندوق</div><div class="pk-value">۹۴٬۲ م</div><div class="pk-bar"><i style="width:72%"></i></div></div>
            <div class="preview-kpi"><div class="pk-label">خرابی باز</div><div class="pk-value">۳</div><div class="pk-bar"><i style="width:24%;background:var(--amber)"></i></div></div>
          </div>
          <div class="preview-chart">${bars
            .map((b, i) => `<div class="bar" style="height:${b}%;animation-delay:${i * 40}ms"></div>`)
            .join('')}</div>
        </div>
      </div>
    </div></div>`;
  }

  function featuresSection() {
    return `<section class="lp-section" id="features">
      <div class="wrap">
        <div class="section-head reveal">
          <span class="section-kicker">امکانات</span>
          <h2>هر چیزی که یک ساختمان لازم دارد</h2>
          <p>از صدور شارژ ماهانه تا رأی‌گیری مجمع؛ بدون افزونه، بدون آموزش طولانی.</p>
        </div>
        <div class="feat-grid">
          ${FEATURES.map(
            ([icon, title, desc, tone], i) => `<div class="feat-card ${tone} reveal" style="transition-delay:${(i % 3) * 70}ms">
              <span class="fi">${M.icon(icon, 21).__raw}</span>
              <h3>${M.esc(title)}</h3>
              <p>${M.esc(desc)}</p>
              ${['vote', 'sms', 'meter', 'calendar'].includes(icon) && ['vote', 'sms'].includes(icon) ? `<span class="locked">${M.icon('crown', 12).__raw} پلن برتر</span>` : ''}
            </div>`
          ).join('')}
        </div>
      </div>
    </section>`;
  }

  function tourSection() {
    const screens = [
      ['grid', 'داشبورد مدیر', 'وصول شارژ، بدهی، صندوق و هشدارها در یک نگاه'],
      ['receipt', 'صدور شارژ', 'تقسیم خودکار بین واحدها با روش دلخواه'],
      ['chat', 'گفتگو و اطلاعیه', 'رسید خواندن اطلاعیه و پیام خصوصی'],
      ['chart', 'گزارش مجمع', 'ترازنامه، روند درآمد و خروجی PDF قابل چاپ'],
    ];
    return `<section class="lp-section tint" id="tour">
      <div class="wrap">
        <div class="section-head reveal">
          <span class="section-kicker">نمای پنل</span>
          <h2>همان بار اول، دستت می‌آید</h2>
          <p>طراحی فارسی و راست‌به‌چپ، با اعداد و تاریخ شمسی. کارهای روزمره حداکثر در دو کلیک.</p>
        </div>
        <div class="feat-grid">
          ${screens
            .map(
              ([icon, title, desc], i) => `<div class="feat-card reveal" style="transition-delay:${i * 60}ms">
                <span class="fi">${M.icon(icon, 21).__raw}</span><h3>${M.esc(title)}</h3><p>${M.esc(desc)}</p>
              </div>`
            )
            .join('')}
        </div>
      </div>
    </section>`;
  }

  function pricingSection() {
    const freeFeatures = ['وضعیت واحدها و ساکنین', 'پیگیری پرداخت و بدهی', 'صدور شارژ ماهانه', 'اطلاعیه نامحدود', 'ثبت و پیگیری خرابی', 'گفتگوی داخلی', 'تا ۱۰ واحد', 'تبلیغ کوچک در پنل'];
    const premiumFeatures = ['همه امکانات پلن رایگان', 'بدون هیچ تبلیغی', 'واحد نامحدود', 'پرداخت آنلاین شارژ', 'پیامک انبوه با متن دلخواه', 'کنتور آب، برق و گاز', 'مجمع و رأی‌گیری آنلاین', 'گزارش‌های مالی و PDF مجمع', 'چند ساختمان هم‌زمان', 'پشتیبانی اولویت‌دار'];
    const price = M.C.PLANS.premium.price;
    return `<section class="lp-section" id="pricing">
      <div class="wrap">
        <div class="section-head reveal">
          <span class="section-kicker">پلن‌ها</span>
          <h2>رایگان شروع کن، هر وقت خواستی بیشتر</h2>
          <p>بدون قرارداد، بدون هزینه پنهان. هر زمان خواستی ارتقا بده یا لغو کن.</p>
        </div>
        <div class="compare-grid">
          <div class="compare-col reveal">
            <div class="compare-head"><span>پلن رایگان</span>${M.UI.badge('همیشگی', 'neutral')}</div>
            <div class="cmp-price"><b>۰</b> <span>تومان</span><small>تا ۱۰ واحد</small></div>
            <ul class="compare-list">
              ${freeFeatures.map((f) => `<li>${M.icon('check', 16).__raw}<span>${M.esc(f)}</span></li>`).join('')}
            </ul>
            <button class="btn btn-outline btn-block mt16" data-go="register">شروع رایگان</button>
          </div>
          <div class="compare-col gold reveal">
            <div class="compare-head"><span>پلن برتر</span><span class="gold-tag">پیشنهاد ما</span></div>
            <div class="cmp-price"><b>${M.fmtNum(price)}</b> <span>تومان / سال</span><small>≈ ${M.fmtNum(Math.round(price / 12))} تومان در ماه</small></div>
            <ul class="compare-list">
              ${premiumFeatures.map((f) => `<li>${M.icon('check', 16).__raw}<span>${M.esc(f)}</span></li>`).join('')}
            </ul>
            <button class="btn btn-gold btn-block mt16" data-demo="manager">۱۴ روز امتحان کن</button>
            <div class="tiny muted center mt8">بدون نیاز به کارت بانکی</div>
          </div>
        </div>
        <div class="pricing-note reveal">
          ${M.icon('shield', 15).__raw}
          <span>پرداخت امن از طریق درگاه‌های داخلی (زرین‌پال / آیدی‌پی) · فاکتور رسمی · امکان لغو در هر زمان</span>
        </div>
      </div>
    </section>`;
  }

  function howSection() {
    const steps = [
      ['ثبت‌نام و ساخت ساختمان', 'نام ساختمان و تعداد واحدها را وارد کن؛ کد ساختمان و کد طلایی خودکار ساخته می‌شود.'],
      ['واحدها و ساکنین', 'شماره واحد، متراژ و شماره مالک یا مستأجر را وارد کن. می‌توانی فایل CSV هم بارگذاری کنی.'],
      ['صدور شارژ و اطلاع‌رسانی', 'اقلام شارژ را تعیین کن؛ سیستم فاکتور همه واحدها را می‌سازد و با پیامک یا اطلاعیه خبر می‌دهد.'],
    ];
    return `<section class="lp-section tint" id="how">
      <div class="wrap">
        <div class="section-head reveal">
          <span class="section-kicker">روند کار</span>
          <h2>سه قدم تا آرامش</h2>
          <p>راه‌اندازی مهسا برای ساختمان شما کمتر از ده دقیقه طول می‌کشد.</p>
        </div>
        <div class="steps-grid">
          ${steps
            .map(
              ([title, desc], i) => `<div class="step-card reveal" style="transition-delay:${i * 80}ms">
                <span class="step-n">${M.fmtNum(i + 1)}</span><h3>${M.esc(title)}</h3><p>${M.esc(desc)}</p>
              </div>`
            )
            .join('')}
        </div>
      </div>
    </section>`;
  }

  function testiSection() {
    return `<section class="lp-section">
      <div class="wrap">
        <div class="section-head reveal">
          <span class="section-kicker">تجربه کاربران</span>
          <h2>مدیرها چه می‌گویند</h2>
        </div>
        <div class="testi-grid">
          ${TESTIMONIALS.map(
            ([text, name, role, color]) => `<div class="testi-card reveal">
              <div class="stars">${Array.from({ length: 5 }, () => M.icon('star', 15).__raw).join('')}</div>
              <p>«${M.esc(text)}»</p>
              <div class="testi-who">${M.UI.avatar(name, { color })}<div><div class="who-name">${M.esc(name)}</div><div class="who-role">${M.esc(role)}</div></div></div>
            </div>`
          ).join('')}
        </div>
      </div>
    </section>`;
  }

  function faqSection() {
    return `<section class="lp-section" id="faq" style="background:var(--paper)">
      <div class="wrap">
        <div class="section-head reveal">
          <span class="section-kicker">سوالات متداول</span>
          <h2>چیزی برای پرسیدن داری؟</h2>
        </div>
        <div class="faq-list">
          ${FAQ.map(
            ([q, a]) => `<div class="faq-item reveal"><button class="faq-q">${M.esc(q)}<span class="chev">${M.icon('chevronDown', 17).__raw}</span></button>
              <div class="faq-a"><p>${M.esc(a)}</p></div></div>`
          ).join('')}
        </div>
      </div>
    </section>`;
  }

  function ctaSection() {
    return `<section class="lp-section" style="padding-bottom:0">
      <div class="wrap"><div class="cta-band reveal">
        <h2>امشب دیگه نگران شارژ و رسید نباش</h2>
        <p>ساختمانت را در دو دقیقه بساز، واحدها را وارد کن و اولین شارژ ماه را صادر کن. اگر نپسندیدی، هیچ تعهدی نداری.</p>
        <div class="row g10" style="justify-content:center;flex-wrap:wrap">
          <button class="pill-btn solid" data-go="register">${M.icon('sparkles', 18).__raw} ساخت ساختمان</button>
          <button class="pill-btn outline" style="background:transparent;border-color:rgba(255,255,255,.4);color:#fff" data-demo="manager">ورود به دمو</button>
        </div>
      </div></div>
    </section>`;
  }

  function footer() {
    return `<footer class="lp-footer">
      <div class="wrap">
        <div class="footer-grid">
          <div class="footer-col">
            <button class="lp-logo" data-go=""><span class="mark">${M.icon('layers', 17).__raw}</span> مهسا</button>
            <p class="footer-about">مهسا، همراه روزمره مدیر ساختمان. ساخته‌شده برای ساختمان‌های ایران؛ فارسی، راست‌به‌چپ و با تاریخ شمسی.</p>
            <div class="row g8 mt12">
              <button class="btn btn-sm btn-outline" data-action="feedback">${M.icon('smile', 14).__raw} ثبت بازخورد</button>
            </div>
          </div>
          <div class="footer-col">
            <h4>محصول</h4>
            <ul>
              <li data-scroll="features">امکانات</li>
              <li data-scroll="pricing">پلن‌ها</li>
              <li data-scroll="tour">نماهای پنل</li>
              <li data-go="register">شروع رایگان</li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>پشتیبانی</h4>
            <ul>
              <li data-scroll="faq">سوالات متداول</li>
              <li data-action="help">راهنمای استفاده</li>
              <li data-go="resident">ورود ساکنین</li>
              <li data-go="login">ورود مدیر</li>
            </ul>
          </div>
          <div class="footer-col">
            <h4>تماس</h4>
            <ul>
              <li style="cursor:default">۰۲۱-۹۱۰۰۲۲۳۳</li>
              <li style="cursor:default">hello@mahsa.app</li>
              <li style="cursor:default">تهران، خیابان ولیعصر</li>
            </ul>
            <div class="footer-badges mt12">
              <span class="fb">${M.icon('shieldCheck', 13).__raw} امن</span>
              <span class="fb">${M.icon('server', 13).__raw} قابل استقرار داخلی</span>
            </div>
          </div>
        </div>
        <div class="footer-bottom">
          <span>© ${M.fmtNum(M.toJalali().jy)} مهسا — همه حقوق محفوظ است.</span>
          <span>نسخه ${M.toFa(M.config.version)} · ساخته‌شده با ♥ برای ساختمان‌های ایران</span>
        </div>
      </div>
    </footer>`;
  }

  function bind(root) {
    const goTo = (route) => {
      if (route === '') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      M.Router.go(route);
    };
    M.delegate(root, 'click', '[data-go]', (ev, btn) => goTo(btn.dataset.go));
    M.delegate(root, 'click', '[data-demo]', (ev, btn) => {
      const res = M.Auth.demoLogin(btn.dataset.demo);
      if (!res.ok) return M.toast(res.error, 'error');
      M.toast(`خوش آمدید ${res.user.name} 👋`, 'success', 2500);
      M.Shell.unmount();
      M.Router.go(M.Shell.homeRoute());
    });
    M.delegate(root, 'click', '[data-scroll]', (ev, btn) => {
      const el = document.getElementById(btn.dataset.scroll);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const mobile = document.getElementById('lpMobile');
      if (mobile) mobile.classList.remove('open');
    });
    M.delegate(root, 'click', '[data-action="mobile-menu"]', () => {
      document.getElementById('lpMobile').classList.toggle('open');
    });
    M.delegate(root, 'click', '[data-action="feedback"]', () => feedbackFlow());
    M.delegate(root, 'click', '[data-action="help"]', () => M.Shell.helpCenter());
    M.$$('.faq-q', root).forEach((q) => {
      q.addEventListener('click', () => q.parentElement.classList.toggle('open'));
    });

    // header shadow on scroll
    const header = root.querySelector('#lpHeader');
    const onScroll = M.throttle(() => {
      if (header) header.classList.toggle('scrolled', window.scrollY > 12);
    }, 100);
    window.addEventListener('scroll', onScroll, { passive: true });

    // reveal animations
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => entries.forEach((en) => en.isIntersecting && en.target.classList.add('in')),
        { threshold: 0.12 }
      );
      M.$$('.reveal', root).forEach((el) => io.observe(el));
    } else {
      M.$$('.reveal', root).forEach((el) => el.classList.add('in'));
    }

    initFiber();
    initBlurHeading();
  }

  function feedbackFlow() {
    let rating = 0;
    M.UI.modal({
      title: 'نظر شما برای ما ارزشمند است',
      subtitle: 'هر بازخورد به بهتر شدن مهسا کمک می‌کند',
      body: `<div class="center mb16">
          <div class="row g6" style="justify-content:center" id="rateRow">
            ${[1, 2, 3, 4, 5]
              .map(
                (n) =>
                  `<button data-rate="${n}" style="color:var(--line-strong);font-size:26px;line-height:1;padding:2px">${M.icon('star', 26).__raw}</button>`
              )
              .join('')}
          </div>
        </div>
        ${M.UI.field({ label: 'توضیح (اختیاری)', name: 'text', type: 'textarea', placeholder: 'چه چیزی خوب بود؟ چه چیزی را بهتر کنیم؟' })}`,
      footer: `<button class="btn btn-primary grow" data-send>ارسال بازخورد</button>`,
      onMount(el, api) {
        const stars = M.$$('[data-rate]', el);
        stars.forEach((s) => {
          s.onclick = () => {
            rating = Number(s.dataset.rate);
            stars.forEach((x, i) => (x.style.color = i < rating ? '#f59e0b' : 'var(--line-strong)'));
          };
        });
        el.querySelector('[data-send]').onclick = () => {
          const text = el.querySelector('[name="text"]').value.trim();
          if (!rating && !text) return M.toast('یک امتیاز یا توضیح بدهید.', 'warn');
          M.Store.commit((s) => {
            s.feedback.unshift({ id: M.uid('fb'), userId: (M.Auth.session() || {}).userId || null, rating, text, at: Date.now() });
          });
          api.close();
          M.toast('ممنون! بازخورد شما ثبت شد 🌱', 'success');
        };
      },
    });
  }

  /* ---------- hero: WebGL fiber canvas (vanilla, no deps) ---------- */
  function initFiber() {
    const canvas = document.getElementById('fiberCanvas');
    if (!canvas) return;
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      canvas.style.display = 'none';
      return;
    }
    const isGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    const vsSrc = isGL2
      ? `#version 300 es
         in vec2 position;
         void main(){ gl_Position = vec4(position, 0.0, 1.0); }`
      : `attribute vec2 position;
         void main(){ gl_Position = vec4(position, 0.0, 1.0); }`;

    const fsBody = `
      precision highp float;
      uniform vec2 uResolution;
      uniform float uTime;
      uniform float uSpeed;
      uniform float uScale;
      uniform float uRotation;
      uniform float uLayers;
      uniform float uWaveAmplitude;
      uniform float uWaveFrequency;
      uniform float uWaveSpeed;
      uniform float uLayerSpeed;
      uniform float uTwist;
      uniform float uTwistFrequency;
      uniform float uTwistSpeed;
      uniform float uLineFrequency;
      uniform float uLineSpacing;
      uniform float uLineSharpness;
      uniform float uGlowFalloff;
      uniform float uGlowIntensity;
      uniform float uBrightness;
      uniform float uBlueBoost;
      uniform float uVignette;
      uniform float uGrain;
      uniform float uRotationSpeed;
      uniform float uLightMode;
      uniform vec3 uLineColor;
      uniform vec3 uGlowColor;
      #define MAX_LAYERS 10
      mat2 rotate2d(float angle){ float s=sin(angle), c=cos(angle); return mat2(c,-s,s,c); }
      float grainHash(vec2 p){ p=floor(p); float h=52.9829189*fract(dot(p, vec2(0.065,0.005))); return fract(h); }
      float layeredGrain(vec2 fp){
        vec2 p = mod(fp + vec2(uTime*30.0, -uTime*21.0), 1024.0);
        vec2 r = mat2(0.8,-0.5,0.5,0.8) * p;
        float g = 0.0;
        g += 0.40*grainHash(r);
        g += 0.25*grainHash(r*2.0+17.0);
        g += 0.20*grainHash(r*4.0+47.0);
        g += 0.10*grainHash(r*8.0+113.0);
        g += 0.05*grainHash(r*16.0+191.0);
        return g;
      }
      void main(){
        vec2 resolution = max(uResolution, vec2(1.0));
        vec2 uv = (2.0*gl_FragCoord.xy - resolution) / resolution.y;
        float time = uTime * uSpeed;
        vec3 backdrop = mix(vec3(0.070588,0.058824,0.090196), vec3(1.0), step(0.5,uLightMode));
        vec3 centerTone = max(uLineColor*0.85567 - uGlowColor*0.06186, vec3(0.0));
        vec3 cloudTone = uLineColor*0.19588 + uGlowColor*0.2268;
        vec2 p = uv;
        p /= max(uScale, 0.05);
        p = rotate2d(radians(uRotation) + time*uRotationSpeed) * p;
        vec3 color = vec3(0.0);
        float fiberField = 0.0;
        for(int index=0; index<MAX_LAYERS; index++){
          float fi = float(index) + 1.0;
          if(fi > uLayers) break;
          p += uWaveAmplitude * sin(p.yx*fi*uWaveFrequency + time*(uWaveSpeed + fi*uLayerSpeed));
          float radius = length(p);
          float polarAngle = atan(p.y, p.x);
          polarAngle += sin(radius*uTwistFrequency - time*uTwistSpeed + fi) * uTwist;
          p = vec2(cos(polarAngle), sin(polarAngle)) * radius;
          float lines = abs(sin(p.x*(uLineFrequency + fi*uLineSpacing) + sin(p.y*3.0 + time)));
          lines = pow(max(0.0, 1.0-lines), uLineSharpness);
          fiberField += lines / fi;
          color += uLineColor * lines / fi;
          float glow = exp(-uGlowFalloff * abs(sin(p.x*3.0 + time + fi)));
          color += uGlowColor * glow * uGlowIntensity / (fi*2.0);
        }
        float center = exp(-2.2*dot(uv,uv));
        color += centerTone * center;
        float cloud = exp(-1.5*length(uv + vec2(sin(time*0.3)*0.25, cos(time*0.25)*0.18)));
        color += cloudTone * cloud;
        float vig = 1.0 - smoothstep(0.35, 1.45, length(uv));
        color *= mix(1.0-uVignette, 1.0, vig);
        color = 1.0 - exp(-color*uBrightness);
        color.b *= uBlueBoost;
        vec3 outputColor;
        if(uLightMode > 0.5){
          float edgeFade = mix(1.0-uVignette, 1.0, vig);
          float fibers = pow(smoothstep(0.12, 1.05, fiberField) * edgeFade, 1.5);
          float atmosphere = (center*0.025 + cloud*0.015) * edgeFade;
          vec3 fiberInk = mix(backdrop, uLineColor, 0.52);
          vec3 airColor = mix(backdrop, uGlowColor, 0.16);
          outputColor = mix(backdrop, airColor, atmosphere);
          outputColor = mix(outputColor, fiberInk, fibers*0.3);
        } else {
          outputColor = backdrop + color;
        }
        float noise = (layeredGrain(gl_FragCoord.xy) - 0.5) * uGrain;
        outputColor = clamp(outputColor + noise, 0.0, 1.0);
        gl_FragColor = vec4(outputColor, 1.0);
      }`;
    const fsSrc = isGL2
      ? `#version 300 es
         precision highp float;
         out vec4 fragColor;
         ${fsBody.replace('gl_FragColor', 'fragColor')}`
      : fsBody;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('[fiber] shader', gl.getShaderInfoLog(sh));
        return null;
      }
      return sh;
    }
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, isGL2 ? fsSrc.replace(/^\s+/gm, ' ') : fsSrc);
    if (!vs || !fs) { canvas.style.display = 'none'; return; }
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('[fiber] link', gl.getProgramInfoLog(program));
      canvas.style.display = 'none';
      return;
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const hexToRgb = (hex) => {
      const v = hex.replace('#', '');
      return [parseInt(v.slice(0, 2), 16) / 255, parseInt(v.slice(2, 4), 16) / 255, parseInt(v.slice(4, 6), 16) / 255];
    };
    const U = {};
    ['uResolution', 'uTime', 'uSpeed', 'uScale', 'uRotation', 'uRotationSpeed', 'uLayers', 'uWaveAmplitude',
      'uWaveFrequency', 'uWaveSpeed', 'uLayerSpeed', 'uTwist', 'uTwistFrequency', 'uTwistSpeed', 'uLineFrequency',
      'uLineSpacing', 'uLineSharpness', 'uGlowFalloff', 'uGlowIntensity', 'uBrightness', 'uBlueBoost', 'uVignette',
      'uGrain', 'uLightMode', 'uLineColor', 'uGlowColor'].forEach((n) => (U[n] = gl.getUniformLocation(program, n)));

    const dark = document.documentElement.dataset.theme === 'dark';
    const cfg = {
      lineColor: hexToRgb(dark ? '#6F9BFF' : '#1D4ED8'),
      glowColor: hexToRgb(dark ? '#9FC0FF' : '#7CA9FF'),
      speed: 0.18, scale: 1.7, rotation: 0, rotationSpeed: 0.12,
      layers: 4, waveAmplitude: 0.015, waveFrequency: 3, waveSpeed: 0.15, layerSpeed: 0.08,
      twist: 0.1, twistFrequency: 5, twistSpeed: 1.2,
      lineFrequency: 5, lineSpacing: 2, lineSharpness: 16,
      glowFalloff: 10, glowIntensity: 1.5, brightness: 1.7, blueBoost: 1.15,
      vignette: 0.5, grain: 0.035, lightMode: dark ? 0 : 1,
    };
    Object.entries(cfg).forEach(([k, v]) => {
      const loc = U['u' + k.charAt(0).toUpperCase() + k.slice(1)];
      if (!loc) return;
      if (Array.isArray(v)) gl.uniform3fv(loc, v);
      else if (k === 'lightMode' || typeof v === 'number') gl.uniform1f(loc, v);
    });

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        gl.uniform2f(U.uResolution, w, h);
      }
    }
    window.addEventListener('resize', resize);
    resize();

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => (visible = entries[0].isIntersecting), { threshold: 0 }).observe(canvas);
    }
    const start = performance.now();
    let last = 0;
    function frame(now) {
      if (!reduce) requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (now - last < 1000 / 30) return;
      last = now;
      gl.uniform1f(U.uTime, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
  }

  function initBlurHeading() {
    const el = document.getElementById('blurHeading');
    if (!el) return;
    const text = el.getAttribute('data-text') || '';
    el.innerHTML = '';
    text.split(' ').forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'bw';
      span.textContent = word;
      span.style.filter = 'blur(10px)';
      span.style.opacity = '0';
      span.style.transform = 'translateY(-24px)';
      span.style.transition = 'filter .7s var(--ease), opacity .7s var(--ease), transform .7s var(--ease)';
      span.style.transitionDelay = i * 90 + 'ms';
      el.appendChild(span);
      el.appendChild(document.createTextNode(' '));
    });
    const reveal = () =>
      M.$$('.bw', el).forEach((s) => {
        s.style.filter = 'blur(0)';
        s.style.opacity = '1';
        s.style.transform = 'none';
      });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && (reveal(), io.disconnect())), { threshold: 0.2 });
      io.observe(el);
    } else reveal();
  }

  function show() {
    const root = document.getElementById('landingRoot');
    const app = document.getElementById('appRoot');
    if (!root) return;
    app.hidden = true;
    root.hidden = false;
    root.innerHTML = `${header()}${hero()}${trustStrip()}${previewMock()}${featuresSection()}${tourSection()}${pricingSection()}${howSection()}${testiSection()}${faqSection()}${ctaSection()}${footer()}`;
    bind(root);
    rendered = true;
  }

  return { show, get rendered() { return rendered; }, FEATURES };
})();
