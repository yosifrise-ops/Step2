# چک‌لیست انتشار و بازگشت STEP2

## پیش از انتشار
- [ ] PR از Draft خارج نشود تا همه CIهای آخرین commit سبز شوند.
- [ ] بازبینی مستقل diff، فایل‌های SQL و تست‌ها انجام شود.
- [ ] تاریخچه migrationهای Supabase با Git تطبیق داده شود؛ schema.sql را روی دیتابیس موجود دوباره اجرا نکنید.
- [ ] migrationها ابتدا در staging مستقل اجرا و تست شوند؛ شاخه آزمایشی فعلاً طبق تصمیم مالک ساخته نمی‌شود.
- [ ] تست RLS دو کاربره برای profile/address/order/payment و تست نقش‌های staff اجرا شود.
- [ ] تست checkout، موجودی هم‌زمان، idempotency و state transition با داده آزمایشی انجام شود.
- [ ] پرداخت فقط با provider و sandbox تأییدشده آزمایش شود.
- [ ] Brevo sender/domain و SPF/DKIM/DMARC تأیید شوند؛ templateها preview و به آدرس test تحت کنترل مالک ارسال شوند.
- [ ] تست responsive، keyboard، reduced motion، WCAG و مسیرهای اصلی مرورگر انجام شود.
- [ ] backup/restore و rollback دیتابیس مستند و قابل اجرا باشد.
- [ ] تأیید صریح مالک برای هر تغییر Production، ارسال واقعی یا انتشار گرفته شود.

## انتشار
- [ ] فقط merge به main پس از review و CI سبز.
- [ ] GitHub Pages deployment از main را تأیید کنید.
- [ ] commit منتشرشده، artifact و URL سایت را ثبت کنید.
- [ ] لاگ‌های فرانت‌اند، Postgres، Auth، Storage و Edge Functions را پایش کنید.
- [ ] مسیرهای checkout، ورود و سفارش را با حساب‌های آزمایشی بررسی کنید.

## بازگشت
- [ ] اگر فقط فرانت‌اند مشکل داشت، به commit سالم قبلی main برگردید و deploy مجدد کنید.
- [ ] اگر schema تغییر کرده، rollback فقط طبق migration اختصاصی و پس از بررسی وابستگی داده‌ها انجام شود؛ از reset، DROP یا بازنویسی migration history استفاده نکنید.
- [ ] اگر Edge Function مشکل داشت، نسخه قبلی function را از نسخه کنترل‌شده دوباره deploy کنید؛ secrets را چاپ یا در Git ثبت نکنید.
- [ ] اگر ایمیل transactional مشکل داشت، ارسال رویداد را متوقف و ledger را بررسی کنید؛ پیام‌های تبلیغاتی را فعال نکنید.
- [ ] پس از rollback، سفارش‌ها، پرداخت‌ها، موجودی و دسترسی‌های کاربران را با گزارش فقط‌خواندنی تطبیق دهید.

## محدودیت فعلی
این پروژه هنوز Release Candidate تأییدشده نیست: درگاه پرداخت و Edge Function مستقر نشده‌اند، migration drift حل نشده، تست E2E/مرورگر و تست RLS واقعی انجام نشده و تغییرات این PR هنوز به main ادغام نشده‌اند.
