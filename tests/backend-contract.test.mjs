import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const sql=readFileSync(new URL('../supabase/schema.sql',import.meta.url),'utf8');
const api=readFileSync(new URL('../supabase/step-api.js',import.meta.url),'utf8');
test('schema contains all core commerce tables',()=>{
  for(const name of ['profiles','categories','products','product_variants','addresses','orders','order_items','payments','newsletter_subscribers'])
    assert.match(sql,new RegExp(`create table if not exists public\\.${name}\\b`));
});
test('checkout is server priced, stock locked and idempotent',()=>{
  assert.match(sql,/for update/i); assert.match(sql,/pg_advisory_xact_lock/i);
  assert.match(sql,/v_product\.price_irr\s*\*\s*v_qty/i);
  assert.match(sql,/INSUFFICIENT_STOCK/); assert.match(sql,/p_shipping_method/);
});
test('sensitive tables use RLS and client cannot write orders',()=>{
  for(const table of ['profiles','addresses','orders','order_items','payments']) assert.match(sql,new RegExp(`alter table public\\.${table} enable row level security`));
  assert.doesNotMatch(sql,/grant\s+(insert|all)[^;]*\bon\s+public\.orders\b/i);
});
test('browser API exposes auth, catalog, checkout and customer order reads',()=>{
  for(const method of ['signUp','signIn','catalog','saveAddress','createOrder','myOrders','subscribe']) assert.match(api,new RegExp(`\\b${method}\\s*\\(`));
});
test('legacy checkout overload is removed and old permissive policies are cleared',()=>{
  assert.match(sql,/drop function if exists public\.create_order\(uuid,jsonb,uuid\)/i);
  assert.match(sql,/drop policy if exists "addresses own all" on public\.addresses/i);
  assert.match(sql,/drop policy if exists "orders own read or staff" on public\.orders/i);
});
test('privileged RPCs reject missing roles',()=>{
  assert.match(sql,/v_role is null or v_role not in \('admin','manager','support'\)/i);
  assert.match(sql,/v_role is null or v_role not in \('admin','manager','product_manager'\)/i);
});
test('storefront reads live catalog and submits checkout through RPC',()=>{
  const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
  assert.match(app,/products\s*=\s*await stepApi\.catalog\(\)/);
  assert.match(app,/stepApi\.createOrder\(/);
  assert.match(app,/stepApi\.saveAddress\(/);
});

test('order pricing locks product rows against concurrent price edits',()=>{ assert.match(sql,/from public\.products where id=v_variant\.product_id and active=true for share/i); });

test('signup defaults to registration and includes OTP verification and resend UI',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(app,/let authMode='signup'/);
 assert.match(app,/verifyEmailOtp/);
 assert.match(app,/resendSignupOtp/);
 assert.match(html,/id="otpWrap"/);
 assert.match(html,/id="footerAccountLink"/);
});
test('auth API verifies signup email OTP and supports resend',()=>{
 assert.match(api,/verifyOtp\(\{email:email\.trim\(\)\.toLowerCase\(\),token:token\.trim\(\),type:'email'\}\)/);
 assert.match(api,/auth\.resend\(\{type:'signup'/);
});


test('frontend escapes database-controlled content before HTML rendering',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/const escapeHtml\s*=/);
 assert.match(app,/escapeHtml\(p\.name\)/);
 assert.match(app,/escapeHtml\(p\.description\)/);
 assert.match(app,/escapeHtml\(color\)/);
 assert.match(app,/safeImageUrl/);
});
test('club CTA navigates to the real feedback form while newsletter stays disabled',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/id="feedback"/);
 assert.match(app, /feedback\?\.scrollIntoView/);
 assert.match(app, /feedback-react-root input/);
 assert.doesNotMatch(app,/step_newsletter/);
 assert.match(app,/Newsletter signup is intentionally omitted/);
});
test('Brevo order confirmation is authenticated, server-side and idempotent',()=>{
 const fn=readFileSync(new URL('../supabase/functions/brevo-order-confirmation/index.ts',import.meta.url),'utf8');
 const migration=readFileSync(new URL('../supabase/migrations/202612170001_email_delivery_events.sql',import.meta.url),'utf8');
 assert.match(fn,/auth\.getUser/);
 assert.match(fn,/eq\("user_id", user\.id\)/);
 assert.match(fn,/BREVO_API_KEY/);
 assert.match(fn,/api\.brevo\.com\/v3\/smtp\/email/);
 assert.match(fn,/email_delivery_events/);
 assert.match(migration,/unique \(order_id, event_type\)/i);
 assert.match(migration,/enable row level security/i);
 assert.match(migration,/revoke all on table public\.email_delivery_events from public, anon, authenticated/i);
});
test('Brevo Edge Function requires JWT verification and secrets are examples only',()=>{
 const config=readFileSync(new URL('../supabase/config.toml',import.meta.url),'utf8');
 const env=readFileSync(new URL('../.env.example',import.meta.url),'utf8');
 assert.match(config,/verify_jwt\s*=\s*true/);
 assert.match(env,/YOUR_BREVO_API_KEY/);
 assert.doesNotMatch(env,/xkeysib-[A-Za-z0-9]+/);
});
test('admin and private routes are excluded from indexing',()=>{
 const html=readFileSync(new URL('../admin.html',import.meta.url),'utf8');
 assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
});

test('checkout reuses a stable idempotency key for retries within the checkout flow',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/let checkoutIdempotencyKey = null/);
 assert.match(app,/idempotencyKey:checkoutIdempotencyKey/);
 assert.match(app,/checkoutIdempotencyKey=null/);
});
test('auth redirects preserve the deployed project path',()=>{
 const api=readFileSync(new URL('../supabase/step-api.js',import.meta.url),'utf8');
 assert.match(api,/new URL\('\.\/',window\.location\.href\)\.toString\(\)/);
});


test('theme supports persisted light, dark and system preferences without initial flash',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const enhancements=readFileSync(new URL('../react-enhancements.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
 assert.match(html,/localStorage\.getItem\('arsal_theme'\)/);
 assert.match(html,/prefers-color-scheme: dark/);
 assert.match(enhancements,/\['system','light','dark'\]/);
 assert.match(enhancements,/media\.addEventListener\('change',apply\)/);
 assert.match(css,/color-scheme:dark/);
});


test('live catalog hides rating filters and sorting when no verified review data exists',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/products\.some\(product => Number\(product\.rating\) > 0 && Number\(product\.reviews\) > 0\)/);
 assert.match(app,/ratingGroup\.hidden = !hasRatings/);
 assert.match(app,/ratingOption\.disabled = !hasRatings/);
});

test('storefront avoids unsupported catalog, returns and payment claims',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/۲۵۰\+/);
 assert.doesNotMatch(html,/۷ روز فرصت بازگشت/);
 assert.match(html,/پرداخت آنلاین/);
 assert.match(html,/درگاه هنوز متصل نیست/);
});


test('admin route shares persistent light dark and system theme settings',()=>{
 const html=readFileSync(new URL('../admin.html',import.meta.url),'utf8');
 assert.match(html,/id="adminThemeToggle"/);
 assert.match(html,/localStorage\.getItem\('arsal_theme'\)/);
 assert.match(html,/html\.theme-dark \.admin-panel/);
 assert.match(html,/media\.addEventListener\('change', apply\)/);
});


test('fulfillment RPC requires verified payment and enforces forward transitions',()=>{
 const migration=readFileSync(new URL('../supabase/migrations/202612180001_require_paid_order_before_fulfillment.sql',import.meta.url),'utf8');
 assert.match(migration,/p_status in \('processing','shipped','delivered'\)[\s\S]*?v_current\.payment_status <> 'paid'/i);
 assert.match(migration,/raise exception 'PAYMENT_NOT_CONFIRMED'/);
 assert.match(migration,/v_current\.status <> 'processing'/);
 assert.match(migration,/v_current\.status <> 'shipped'/);
 assert.match(migration,/revoke all on function public\.set_order_status\(uuid,text\) from public,anon/i);
});


test('database privilege hardening remains a non-destructive draft with rollback guidance',()=>{
 const draft=readFileSync(new URL('../supabase/drafts/20261218_least_privilege_review.sql',import.meta.url),'utf8');
 assert.match(draft,/revoke truncate, references, trigger, maintain[\s\S]*?from anon, authenticated/i);
 assert.match(draft,/alter default privileges for role supabase_admin in schema public[\s\S]*?revoke all on tables from anon, authenticated/i);
 assert.match(draft,/Do not revoke public\.subscribe_newsletter\(text\)/i);
 assert.match(draft,/public\.is_staff\(\)[\s\S]*?current public catalog RLS policies/i);
 assert.match(draft,/ROLLBACK NOTES/);
 assert.doesNotMatch(draft,/\b(drop table|truncate table|delete from)\b/i);
});


test('Brevo order email retries atomically claim failed or stale events',()=>{
 const fn=readFileSync(new URL('../supabase/functions/brevo-order-confirmation/index.ts',import.meta.url),'utf8');
 assert.match(fn,/select\("id,status,attempts,updated_at"\)/);
 assert.match(fn,/lt\("updated_at", staleSendingBefore\)/);
 assert.match(fn,/eq\("status", "failed"\)[\s\S]*?select\("id"\)\.maybeSingle\(\)/);
 assert.match(fn,/error\.code !== "23505"/);
 assert.match(fn,/EMAIL_STATUS_PENDING/);
});


test('admin product prices cannot overflow safe integer conversion to IRR',()=>{
 const admin=readFileSync(new URL('../admin.js',import.meta.url),'utf8');
 assert.match(admin,/maxToman=Math\.floor\(Number\.MAX_SAFE_INTEGER\/10\)/);
 assert.match(admin,/priceToman>maxToman/);
 assert.match(admin,/compareToman>maxToman/);
});
