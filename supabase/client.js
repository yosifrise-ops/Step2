import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL)
  && typeof SUPABASE_ANON_KEY === 'string'
  && SUPABASE_ANON_KEY.length > 20
  && !/YOUR_|PLACEHOLDER/i.test(SUPABASE_ANON_KEY);
let supabase = null;
if (configured) {
  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.49.1');
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      global: { headers: { 'X-Client-Info': 'step-store-web/2.0' } }
    });
  } catch (error) {
    // A temporary CDN/network failure must not prevent the public storefront from rendering.
    console.error('بارگذاری کتابخانه اتصال Supabase ناموفق بود؛ فروشگاه در حالت بدون بک‌اند اجرا می‌شود.', error);
  }
}
export { supabase };
export const backendReady = Boolean(supabase);

// Expose the configured public Supabase client to isolated UI widgets.
if (typeof window !== 'undefined') window.stepSupabase = supabase;
