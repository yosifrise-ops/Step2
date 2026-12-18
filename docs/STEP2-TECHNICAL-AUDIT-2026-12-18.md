# STEP2 — گزارش ممیزی فنی و امنیتی پایه
تاریخ بررسی: ۱۸ دسامبر ۲۰۲۶

## خلاصه اجرایی
مخزن GitHub، پروژه Supabase با وضعیت ACTIVE_HEALTHY و حساب Brevo از طریق اتصال‌های موجود بررسی شدند. فروشگاه فعلی HTML/CSS/JavaScript است و GitHub Actions تست‌های Node را اجرا می‌کند. Supabase PostgreSQL 17.12 و جداول کاتالوگ، کاربران، آدرس‌ها، سفارش‌ها، پرداخت‌ها، خبرنامه و بازخورد را دارد. هیچ Edge Function در پروژه Supabase مستقر نیست. Brevo یک فرستنده فعال دارد، اما دامنه‌ای ثبت نشده، قالب transactional و automation پیدا نشد و SMTP relay غیرفعال است.

این سامانه در وضعیت فعلی برای فروش واقعی و پرداخت آنلاین آماده تأیید نیست: درگاه پرداخت و webhook وجود ندارد، ایمیل تراکنشی عملیاتی نیست و سفارش‌های unpaid می‌توانند موجودی را رزرو کنند.

## معماری فعلی
- Storefront: صفحات استاتیک HTML، CSS و JavaScript، با ماژول‌های جاوااسکریپت.
- Hosting/CI: GitHub Pages از طریق GitHub Actions؛ deploy فقط از main انجام می‌شود.
- Data/Auth/Storage: Supabase Postgres + Auth + Storage + RLS.
- Email: Brevo؛ اتصال حساب برقرار است ولی جریان transactional در محیط Supabase deploy نشده.
- Payment: هیچ provider یا webhook تأییدشده‌ای متصل نیست.

## یافته‌های تأییدشده

### High — تابع تغییر وضعیت سفارش پرداخت را الزام نمی‌کند
- شواهد: تعریف live تابع public.set_order_status در دیتابیس، برای وضعیت processing شرطی روی وضعیت سفارش دارد ولی payment_status='paid' را الزام نمی‌کند.
- اثر: اپراتور مجاز می‌تواند سفارش پرداخت‌نشده را وارد پردازش کند.
- اقدام: پیش‌نویس supabase/migrations/202612180001_require_paid_order_before_fulfillment.sql در شاخه توسعه؛ هنوز اجرا نشده.
- تأیید: تعریف تابع live مستقیماً با pg_get_functiondef خوانده شد؛ تغییر production انجام نشد.

### High — ACLهای پیش‌فرض بیش از حد باز هستند
- شواهد: default ACL در schema public برای supabase_admin به anon و authenticated دسترسی کامل به TABLES و دسترسی به SEQUENCES و FUNCTIONS می‌دهد؛ default ACL نقش postgres نیز برای جدول‌ها مجوزهای D/R/T/M دارد.
- اثر: اشیای جدید ممکن است ناخواسته با مجوزهای گسترده در معرض API قرار گیرند.
- اقدام: فایل پیشنهادی supabase/drafts/20261218_least_privilege_review.sql تهیه شد؛ فقط draft، بدون اجرا.
- نکته: قبل از اجرا باید مالکیت اشیا و ACL دقیق هر شیء تطبیق داده شود.

### High — مجوزهای اضافی روی جدول‌های موجود
- شواهد: anon و authenticated روی چندین جدول public دارای TRUNCATE، REFERENCES و TRIGGER هستند؛ PostgreSQL 17 همچنین MAINTAIN را گزارش می‌کند.
- اثر: اصل حداقل دسترسی رعایت نشده است؛ برخی از این مجوزها از مسیرهای عادی PostgREST معمول نیستند، اما باید حذف شوند.
- اقدام: در پیش‌نویس امنیتی، فقط مجوزهای غیرضروری حذف می‌شوند و DML لازم برای RLS حفظ می‌شود.

### Medium/High — توابع SECURITY DEFINER قابل اجرا
- شواهد: advisorها دو تابع anon-accessible و شش تابع authenticated-accessible را گزارش می‌کنند. تعریف توابع و ACL آنها خوانده شد.
- تحلیل: همه توابع الزاماً آسیب‌پذیر نیستند؛ بیشترشان auth.uid() و نقش سمت سرور را بررسی می‌کنند. is_staff() عمداً برای RLS کاتالوگ به anon نیاز دارد و null بودن auth.uid() به false منتهی می‌شود. اما subscribe_newsletter(text) بدون ثبت رضایت، ایمیل را فعال می‌کند و فرانت‌اند فعلی آن را فراخوانی نمی‌کند.
- اقدام: تابع خبرنامه در پیش‌نویس ACL لغو نمی‌شود، چون helper موجود در supabase/step-api.js هنوز آن را فراخوانی می‌کند. باید قرارداد RPC و helper هم‌زمان به ثبت رضایت صریح ارتقا یابند؛ is_staff() برای RLS حفظ می‌شود.

### Medium — اختلاف تاریخچه migration
- شواهد: چهار migration در Supabase ثبت شده‌اند: initial schema، email delivery events، harden function permissions و product feedback. در Git فقط migration ایمیل در مسیر migrations دیده می‌شود؛ schema.sql به‌تنهایی جایگزین تاریخچه نسخه‌بندی‌شده نیست.
- اثر: اعمال مجدد یا ترتیب اشتباه migration ممکن است باعث drift یا خطا شود.
- اقدام: migration جدید روی Production اجرا نمی‌شود تا تاریخچه کامل و تعریف اشیاء تطبیق داده شود.

### Medium — رزرو موجودی سفارش‌های پرداخت‌نشده
- شواهد: create_order موجودی variant را در همان لحظه ثبت سفارش کم می‌کند؛ پرداخت آنلاین/انقضای reservation مشاهده نشده.
- اثر: سفارش unpaid می‌تواند موجودی را بلوکه کند.
- اقدام: طراحی reservation expiry و آزادسازی اتمیک باید پیش از پرداخت واقعی تکمیل شود.

### Medium — Brevo عملیاتی نیست
- شواهد: sender فعال است، اما دامنه ثبت‌شده صفر، قالب transactional صفر، automation صفر و SMTP relay غیرفعال است؛ هیچ Edge Function در Supabase deploy نشده.
- اثر: نباید ارسال سفارش/بازاریابی را عملیاتی معرفی کرد.
- اقدام: ساخت draft template مجاز است، اما فعال‌سازی یا ارسال واقعی تا تأیید فرستنده/دامنه/متن و مسیر رویداد متوقف می‌ماند.

### Low/Medium — بهینه‌سازی RLS و ایندکس‌ها
- شواهد: شش policy فراخوانی auth را برای هر ردیف دوباره ارزیابی می‌کنند؛ سه foreign key فاقد ایندکس پوششی هستند؛ سه مجموعه policy permissive تکراری گزارش شده‌اند.
- اقدام: اصلاحات باید با تست RLS و بررسی query plan انجام شوند؛ حذف ایندکس‌های «استفاده‌نشده» بدون دوره مشاهده طولانی توصیه نمی‌شود.

### Informational — email_delivery_events بدون policy
- شواهد: RLS فعال و policy ندارد؛ ACL جدول برای anon/authenticated بسته است و service_role دسترسی دارد.
- تحلیل: این وضعیت برای ledger داخلی server-side قابل‌قبول است، مشروط به اینکه فقط service_role از مسیر امن استفاده کند.

## Brevo و عملیات
- یک sender فعال موجود است؛ دامنه ثبت نشده.
- هیچ transactional template یا automation workflow پیدا نشد.
- هیچ ارسال واقعی انجام نشد.
- در حساب Brevo اطلاعات شخصی/شناسه‌ها در این گزارش ذخیره نشده است.

## وضعیت GitHub
- PR #1: Draft، باز و ادغام‌نشده.
- Commit اصلاح تست: b05fc9e0f05da29aee43e6ec0c423a95baed171d
- اجرای CI برای این commit موفق شد؛ تست و syntax check پاس شدند و deploy عمداً skip شد.
- هیچ استقرار Production انجام نشده.

## محدودیت‌های بررسی
- تست مرورگر/visual regression، E2E خرید، تست دو کاربر واقعی RLS و تست پرداخت انجام نشده‌اند.
- تنظیمات کامل Auth/redirect/rate limit و DNS خارجی از این بررسی تأیید نشده‌اند.
- داده مشتری/سفارش برای این گزارش خوانده یا صادر نشده است؛ بررسی دیتابیس به metadata و تعریف توابع محدود بود.

## اولویت‌های اجرایی
1. (S) تطبیق migrationها و snapshot دقیق ACLها.
2. (M) اجرای تست‌شده کنترل پرداخت و state machine سفارش در staging.
3. (M) اصلاح default ACL و مجوزهای اضافه، پس از تست قراردادهای API.
4. (M) طراحی رزرو موجودی با expiry و idempotency.
5. (M) تکمیل Brevo transactional با دامنه احرازشده و secrets امن.
6. (L) اتصال پرداخت پس از انتخاب provider و دریافت sandbox.
7. (M) تست E2E، accessibility، responsive و release checklist.

## ایمنی
هیچ تغییری در داده‌های Production، RLS، ACL، Edge Functions، Brevo campaign، DNS، پرداخت یا deployment اعمال نشده است. فایل‌های SQL در این شاخه صرفاً پیش‌نویس‌اند و نباید روی Production اجرا شوند.


### Medium — idempotency در تلاش مجدد ایمیل
- شواهد: Edge Function موجود در مخزن، برای رویداد failed وضعیت را به sending تغییر می‌داد ولی تعداد ردیف claim‌شده را بررسی نمی‌کرد؛ دو retry هم‌زمان می‌توانستند هر دو ارسال را ادامه دهند. رویداد sending قدیمی نیز بدون recovery برای همیشه pending می‌ماند.
- وضعیت عملیاتی: این Edge Function در Supabase مستقر نیست؛ بنابراین این نقص در حال حاضر یک ریسک کدِ آماده‌نشده است، نه یک سرویس live.
- اقدام: در شاخه توسعه claim اتمیک با بررسی ردیف برگشتی، recovery برای sending قدیمی‌تر از ۱۰ دقیقه و پاسخ pending در صورت نامشخص‌بودن ثبت ledger اضافه شد. تست قراردادی جدید اضافه شده است.
- محدودیت: اگر Brevo ایمیل را بپذیرد ولی ثبت وضعیت در دیتابیس شکست بخورد، exactly-once بدون پشتیبانی idempotency سمت provider تضمین نمی‌شود؛ رویداد pending می‌ماند تا reconciliation انجام شود.


### Low — کنترل محدوده مبلغ در پنل مدیریت
- شواهد: مبلغ ورودی به تومان در پنل مدیریت در ۱۰ ضرب می‌شود تا به ریال تبدیل شود؛ اعتبارسنجی قبلی امن‌بودن مقدار اولیه را بررسی می‌کرد، نه نتیجه ضرب را.
- اقدام: حداکثر مقدار ورودی به‌گونه‌ای محدود شد که حاصل تبدیل از Number.MAX_SAFE_INTEGER عبور نکند؛ تست رگرسیون اضافه شد.


### Medium — هزینه ارسال در تابع سفارش ثابت است
- شواهد: تابع create_order هزینه روش‌های post و express را به‌صورت ثابت در کد SQL تعیین می‌کند و pickup را صفر در نظر می‌گیرد.
- اثر: هزینه/محدوده ارسال از جدول سیاست تجاری یا منطقه جغرافیایی محاسبه نمی‌شود؛ ممکن است مبلغ checkout با سیاست واقعی فروشگاه منطبق نباشد.
- اقدام: تا زمان تأیید روش‌ها، مناطق، هزینه‌ها و شرایط تحویل، این مقادیر نباید به‌عنوان قیمت نهایی فروش واقعی تلقی شوند.

## شمارش‌های تجمیعی در زمان ممیزی
- محصولات: ۹؛ تنوع‌ها: ۱۰۳.
- سفارش‌ها: ۰؛ پرداخت‌ها: ۰؛ feedback: ۰؛ newsletter subscribers: ۰؛ email delivery events: ۰.
- این شمارش‌ها صرفاً aggregate هستند؛ هیچ رکورد شخصی یا محتوای سفارش برای گزارش خوانده نشده است.


### Medium — CI شاخه اصلی در baseline شکست می‌خورد
- شواهد: آخرین اجرای push روی main در زمان ممیزی، اجرای test را به‌علت assertion قدیمی خبرنامه شکست داده و deploy job اجرا نشده است.
- اقدام: در شاخه PR، assertion متنی قدیمی با تست رفتاری جایگزین شده است؛ آخرین اجرای موفق PR تا commit `a320ce2` شامل ۲۵ تست موفق بوده و deploy در PR عمداً skip شده است.
- اثر: تا ادغام PR و اجرای موفق workflow روی main، انتشار جدید از main تأیید نشده است.
