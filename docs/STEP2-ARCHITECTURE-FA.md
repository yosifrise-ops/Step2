# نقشه معماری STEP2

\`\`\`mermaid
flowchart LR
  Customer[مشتری / مرورگر] --> Pages[GitHub Pages<br/>HTML · CSS · JavaScript]
  Admin[مدیر / مرورگر] --> Pages
  Pages --> PublicConfig[Supabase URL + publishable/anon key]
  PublicConfig --> Auth[Supabase Auth]
  PublicConfig --> API[Supabase Data API / RPC]
  API --> RLS[PostgreSQL + RLS + SQL functions]
  RLS --> Catalog[(Products / Variants)]
  RLS --> Commerce[(Addresses / Orders / Payments)]
  RLS --> Consent[(Newsletter / Feedback)]
  RLS --> Storage[Supabase Storage<br/>step-products bucket]
  RLS -.-> Edge[Edge Function: order confirmation<br/>در حال حاضر deploy نشده]
  Edge -.-> Brevo[Brevo API<br/>sender فعال، بدون دامنه احرازشده]
  Pages -.-> Payment[درگاه پرداخت<br/>متصل نیست]
  Edge -.-> Events[(Email delivery events)]
\`\`\`

## وضعیت اتصال‌ها
- GitHub Pages: میزبان فرانت‌اند استاتیک؛ CI در Pull Request تست می‌کند و deploy در PR عمداً اجرا نمی‌شود.
- Supabase Auth / Data API / PostgreSQL: متصل و فعال؛ RLS برای جداول اصلی فعال است.
- Supabase Storage: bucket عمومی تصاویر محصولات با محدودیت ۵ MiB و MIMEهای JPEG/PNG/WebP؛ نوشتن/ویرایش با نقش staff.
- Supabase Edge Functions: در پروژه فعلی هیچ تابعی deploy نشده است.
- Brevo: اتصال حساب و یک sender فعال است؛ دامنه، قالب transactional و automation پیکربندی نشده‌اند.
- Payment provider: هیچ اتصال یا webhook تأییدشده‌ای وجود ندارد.

## مرز اعتماد
مرورگر فقط کلید عمومی Supabase را دریافت می‌کند. قیمت، موجودی، نقش کاربر و وضعیت پرداخت باید از سمت Postgres/Edge Function معتبر شوند. کلید service-role و کلید Brevo فقط باید در secret manager سمت سرور باشند و هرگز در bundle فرانت‌اند یا Git قرار نگیرند.
