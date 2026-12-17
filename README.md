# STEP — فروشگاه کفش

نسخه فعلی شامل فروشگاه واکنش‌گرا، اتصال قابل پیکربندی به Supabase، ورود/ثبت‌نام، دریافت کاتالوگ از دیتابیس، ثبت سفارش سروری، پنل مدیریت و کنترل موجودی سایز/رنگ است.

## اجرای محلی
- Windows: روی `start-windows.bat` دوبار کلیک کنید (Python 3 لازم است).
- macOS/Linux: در پوشه پروژه `sh start-linux-mac.sh` را اجرا کنید.
- فروشگاه: `http://localhost:8000`
- پنل مدیریت: `http://localhost:8000/admin.html`

## اتصال بک‌اند
مراحل کامل در `README-BACKEND-FA.md` است. به‌طور خلاصه:
1. `supabase/schema.sql` را در SQL Editor پروژه Supabase اجرا کنید.
2. در صورت نیاز `supabase/seed.sql` را برای محصولات نمونه اجرا کنید؛ موجودی‌های seed نمایشی‌اند و قبل از فروش باید اصلاح شوند.
3. `supabase/config.example.js` را به `supabase/config.js` کپی و Project URL و کلید عمومی publishable/anon را جایگزین کنید.
4. حساب مدیر را طبق دستور انتهای `schema.sql` با UUID واقعی ارتقا دهید.

## وضعیت فعلی
- اگر Supabase هنوز پیکربندی نشده باشد، کاتالوگ نمایشی محلی نمایش داده می‌شود و ورود/ثبت سفارش واقعی غیرفعال است.
- پس از پیکربندی و اجرای SQL، کاتالوگ از دیتابیس خوانده می‌شود و ورود، خبرنامه و ثبت سفارش از API استفاده می‌کنند.
- پرداخت اینترنتی، پیامک، سرویس ارسال و انتشار عمومی هنوز متصل نشده‌اند. برای راه‌اندازی فروش واقعی باید درگاه ایرانی و سرویس‌های موردنیاز مالک حساب شوند و تأیید سمت سرور پیاده‌سازی شود.


## ارتقای فنی و اتصال Brevo

### قابلیت‌های تکمیل‌شده در سورس
- رندر امن‌تر محتوای کاتالوگ با escape کردن متن‌های دریافتی از دیتابیس و اعتبارسنجی آدرس تصویر.
- بهبود تجربه موبایل، حالت فوکوس قابل مشاهده، رعایت `prefers-reduced-motion` و متادیتای اشتراک‌گذاری.
- حذف رفتار گمراه‌کننده خبرنامه در حالت بدون بک‌اند؛ ذخیره محلی ایمیل به‌عنوان عضویت واقعی گزارش نمی‌شود.
- افزودن Edge Function سمت سرور برای ایمیل تأیید ثبت سفارش از طریق Brevo.
- جلوگیری از ارسال تکراری ایمیل تأیید سفارش با جدول `email_delivery_events`.
- افزودن workflow انتشار فرانت‌اند در GitHub Pages؛ فایل‌های SQL و سورس Edge Function در خروجی سایت عمومی کپی نمی‌شوند.
- افزودن فرمان‌های استاندارد بررسی و تست با Node.js.

### اجرای بررسی‌ها
نیازمند Node.js نسخه ۲۰ یا جدیدتر:
```bash
npm test
npm run check
```

### راه‌اندازی Brevo
این پروژه برای ارسال ایمیل سفارش از Edge Function زیر استفاده می‌کند:
`supabase/functions/brevo-order-confirmation/index.ts`

ابتدا migration زیر را فقط پس از بررسی دیتابیس STEP و تأیید وجود جدول `orders` اجرا کنید:
`supabase/migrations/202612170001_email_delivery_events.sql`

این migration فقط جدول دفتر ثبت ارسال ایمیل را اضافه می‌کند و به جدول‌ها یا سفارش‌های قبلی دست نمی‌زند. آن را در محیط تست بررسی و سپس در محیط موردنظر اعمال کنید.

سپس مقادیر زیر را به‌عنوان **Supabase Edge Function Secrets** تنظیم کنید؛ مقدار واقعی هیچ‌کدام نباید در GitHub یا کد مرورگر قرار گیرد:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — فقط در محیط امن سمت سرور
- `BREVO_API_KEY`
- `BREVO_SENDER_EMAIL` — باید در Brevo تأیید شده باشد
- `BREVO_SENDER_NAME`
- `SITE_URL`
- `ALLOWED_ORIGINS` — دامنه دقیق فروشگاه و در توسعه `http://localhost:8000`

فایل `.env.example` فقط نام متغیرها و placeholder دارد و برای نگهداری secret واقعی نیست. پس از تنظیم secrets، تابع `brevo-order-confirmation` را با Supabase CLI یا روش استقرار مورداعتماد خود deploy کنید. تنظیم `verify_jwt = true` در `supabase/config.toml` فعال است. ایمیل تأیید فقط پس از ثبت موفق سفارش و با JWT کاربر همان سفارش درخواست می‌شود. در صورت شکست ایمیل، سفارش حذف یا ناموفق اعلام نمی‌شود؛ وضعیت ایمیل در جدول ثبت می‌شود و می‌توان ارسال ناموفق را با فراخوانی مجدد تابع retry کرد.

### انتشار در GitHub Pages
Workflow در `.github/workflows/pages.yml` فقط فایل‌های لازم برای اجرای فرانت‌اند را منتشر می‌کند. در تنظیمات Repository → Pages، منبع انتشار را روی GitHub Actions قرار دهید. برای redirectهای Supabase Auth، دامنه نهایی و مسیرهای بازگشت را در Authentication → URL Configuration اضافه کنید. GitHub Pages فقط میزبان فایل‌های استاتیک است؛ اجرای Edge Function، نگهداری secretها، دیتابیس و احراز هویت امن همچنان در Supabase انجام می‌شود.

### محدودیت‌هایی که نباید پنهان شوند
- درگاه پرداخت آنلاین هنوز متصل نیست؛ وضعیت سفارش ثبت‌شده به‌معنای پرداخت موفق نیست.
- ایمیل Brevo تا زمانی که migration، secrets، فرستنده تأییدشده و Edge Function در پروژه Supabase deploy نشوند، فعال نخواهد شد.
- این بسته شامل اطلاعات محرمانه نیست. فایل `supabase/config.js` فقط URL و کلید عمومی publishable پروژه را دارد؛ هرگز service role یا secret key را در آن قرار ندهید.
- قبل از فروش واقعی، موجودی، قیمت‌ها، محصولات و تنظیمات ارسال باید توسط مالک فروشگاه بازبینی شوند.


برای بارگذاری در مخزن جدید GitHub، ابتدا یک مخزن خالی با شاخه پیش‌فرض `main` بسازید و سپس در پوشه پروژه اجرا کنید:
```bash
git init -b main
git add .
git commit -m "Upgrade STEP Persian footwear storefront"
git remote add origin https://github.com/OWNER/REPOSITORY.git
git push -u origin main
```
پس از push، در GitHub → Settings → Pages گزینه GitHub Actions را انتخاب کنید. اگر از مخزن پروژه‌ای (نه دامنه ریشه `OWNER.github.io`) استفاده می‌کنید، آدرس کامل سایت شامل مسیر مخزن را در Supabase Auth Redirect URLs مجاز کنید.
