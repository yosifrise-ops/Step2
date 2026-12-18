import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function json(body: unknown, status = 200, origin = "") {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Access-Control-Allow-Origin": origin || "*", "Content-Type": "application/json; charset=utf-8" },
  });
}
function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char] ?? char);
}
function formatToman(irr: number): string {
  return new Intl.NumberFormat("fa-IR").format(Math.round(irr / 10)) + " تومان";
}

Deno.serve(async (req) => {
  const requestOrigin = req.headers.get("Origin") ?? "";
  const configuredSiteUrl = Deno.env.get("SITE_URL") ?? "";
  const allowedOrigins = (Deno.env.get("ALLOWED_ORIGINS") ?? configuredSiteUrl)
    .split(",").map((value) => {
      try { return new URL(value.trim()).origin; } catch { return ""; }
    }).filter(Boolean);
  const originAllowed = !requestOrigin || allowedOrigins.includes(requestOrigin);
  const responseCors = {
    ...corsHeaders,
    ...(requestOrigin && originAllowed ? { "Access-Control-Allow-Origin": requestOrigin } : {}),
  };
  if (!originAllowed) return new Response("Forbidden", { status: 403 });
  if (req.method === "OPTIONS") return new Response("ok", { headers: responseCors });
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405, requestOrigin);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const brevoApiKey = Deno.env.get("BREVO_API_KEY") ?? "";
  const senderEmail = Deno.env.get("BREVO_SENDER_EMAIL") ?? "";
  const senderName = Deno.env.get("BREVO_SENDER_NAME") ?? "STEP";
  const siteUrl = Deno.env.get("SITE_URL") ?? "";
  const origin = requestOrigin;

  if (!supabaseUrl || !anonKey || !serviceRoleKey || !brevoApiKey || !senderEmail || !siteUrl) {
    return json({ error: "SERVER_CONFIGURATION_INCOMPLETE" }, 503, origin);
  }
  const authorization = req.headers.get("Authorization") ?? "";
  if (!/^Bearer\s+\S+$/i.test(authorization)) return json({ error: "AUTH_REQUIRED" }, 401, origin);

  let payload: { orderId?: string };
  try { payload = await req.json(); } catch { return json({ error: "INVALID_JSON" }, 400, origin); }
  const orderId = String(payload.orderId ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(orderId)) {
    return json({ error: "INVALID_ORDER_ID" }, 400, origin);
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const user = userData?.user;
  if (userError || !user?.id || !user.email) return json({ error: "AUTH_REQUIRED" }, 401, origin);

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Authorization is checked with the caller's JWT and RLS before privileged reads.
  const { data: order, error: orderError } = await userClient
    .from("orders")
    .select("id,order_number,user_id,total_irr,created_at")
    .eq("id", orderId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (orderError || !order) return json({ error: "ORDER_NOT_FOUND" }, 404, origin);

  const { data: existingEvent, error: eventReadError } = await serviceClient
    .from("email_delivery_events")
    .select("id,status,attempts,updated_at")
    .eq("order_id", orderId)
    .eq("event_type", "order_confirmation")
    .maybeSingle();
  if (eventReadError) return json({ error: "EMAIL_EVENT_LOOKUP_FAILED" }, 500, origin);
  if (existingEvent?.status === "sent") return json({ ok: true, duplicate: true }, 200, origin);

  const staleSendingBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  let claimedEvent = !existingEvent;
  if (existingEvent?.status === "sending") {
    if (!existingEvent.updated_at || existingEvent.updated_at >= staleSendingBefore) {
      return json({ ok: true, pending: true }, 202, origin);
    }
    const { data: claimed, error } = await serviceClient.from("email_delivery_events")
      .update({ attempts: existingEvent.attempts + 1, last_error: "PREVIOUS_ATTEMPT_STALE" })
      .eq("id", existingEvent.id).eq("status", "sending").lt("updated_at", staleSendingBefore)
      .select("id").maybeSingle();
    if (error) return json({ error: "EMAIL_EVENT_CLAIM_FAILED" }, 500, origin);
    claimedEvent = Boolean(claimed);
  } else if (existingEvent?.status === "failed") {
    const { data: claimed, error } = await serviceClient.from("email_delivery_events")
      .update({ status: "sending", attempts: existingEvent.attempts + 1, last_error: null })
      .eq("id", existingEvent.id).eq("status", "failed")
      .select("id").maybeSingle();
    if (error) return json({ error: "EMAIL_EVENT_CLAIM_FAILED" }, 500, origin);
    claimedEvent = Boolean(claimed);
  } else if (!existingEvent) {
    const { error } = await serviceClient.from("email_delivery_events").insert({
      order_id: orderId, event_type: "order_confirmation", status: "sending", attempts: 1,
    });
    if (error) {
      if (error.code !== "23505") return json({ error: "EMAIL_EVENT_CLAIM_FAILED" }, 500, origin);
      claimedEvent = false;
    }
  } else {
    return json({ error: "EMAIL_EVENT_STATE_INVALID" }, 409, origin);
  }

  if (!claimedEvent) {
    const { data: current, error } = await serviceClient.from("email_delivery_events")
      .select("status").eq("order_id", orderId).eq("event_type", "order_confirmation").maybeSingle();
    if (error) return json({ error: "EMAIL_EVENT_LOOKUP_FAILED" }, 500, origin);
    if (current?.status === "sent") return json({ ok: true, duplicate: true }, 200, origin);
    return json({ ok: true, pending: true }, 202, origin);
  }

  const { data: items, error: itemsError } = await serviceClient
    .from("order_items")
    .select("product_name,size_eu,color,quantity,unit_price_irr,line_total_irr")
    .eq("order_id", orderId);
  if (itemsError || !items?.length) {
    await serviceClient.from("email_delivery_events")
      .update({ status: "failed", last_error: "ORDER_ITEMS_UNAVAILABLE" })
      .eq("order_id", orderId).eq("event_type", "order_confirmation");
    return json({ error: "ORDER_ITEMS_UNAVAILABLE" }, 500, origin);
  }

  const rows = items.map((item) => `
    <tr>
      <td style="padding:12px;border-bottom:1px solid #e8ebe3;text-align:right">${escapeHtml(item.product_name)}<br><small>سایز ${escapeHtml(item.size_eu)} · ${escapeHtml(item.color)}</small></td>
      <td style="padding:12px;border-bottom:1px solid #e8ebe3;text-align:center">${escapeHtml(item.quantity)}</td>
      <td style="padding:12px;border-bottom:1px solid #e8ebe3;text-align:left;white-space:nowrap">${formatToman(Number(item.line_total_irr))}</td>
    </tr>`).join("");
  const orderNumber = new Intl.NumberFormat("fa-IR").format(Number(order.order_number));
  const htmlContent = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"></head>
  <body style="margin:0;background:#f5f6f1;font-family:Tahoma,Arial,sans-serif;color:#172019;direction:rtl">
    <div style="max-width:620px;margin:32px auto;padding:28px;background:#fff;border:1px solid #e6e9e1">
      <div style="font-size:28px;font-weight:900;letter-spacing:2px;direction:ltr;text-align:right">STEP<span style="color:#8ba33d">.</span></div>
      <h1 style="font-size:22px;margin:28px 0 8px">سفارش شما ثبت شد</h1>
      <p style="line-height:2;color:#697166">از خرید شما سپاسگزاریم. سفارش شماره <strong>${orderNumber}</strong> با موفقیت در فروشگاه ثبت شده است.</p>
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:24px 0">
        <thead><tr><th style="padding:10px;text-align:right;border-bottom:2px solid #172019">محصول</th><th style="padding:10px">تعداد</th><th style="padding:10px;text-align:left">مبلغ</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="font-size:18px;font-weight:bold">مبلغ کل: ${formatToman(Number(order.total_irr))}</p>
      <p style="font-size:12px;color:#7a8176;line-height:2">این ایمیل تأیید ثبت سفارش است و به‌معنای پرداخت آنلاین نیست. وضعیت پرداخت از حساب کاربری قابل پیگیری است.</p>
      <a href="${escapeHtml(new URL(siteUrl).origin)}" style="display:inline-block;background:#172019;color:#fff;text-decoration:none;padding:13px 20px;margin-top:12px">بازگشت به فروشگاه</a>
      <p style="font-size:11px;color:#92988e;margin-top:28px">STEP · انتخابی دقیق برای هر قدم</p>
    </div>
  </body></html>`;
  const textContent = `سفارش شما ثبت شد.\nشماره سفارش: ${orderNumber}\nمبلغ کل: ${formatToman(Number(order.total_irr))}\nاین ایمیل به‌معنای پرداخت آنلاین نیست.`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "accept": "application/json", "api-key": brevoApiKey, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: user.email }],
        subject: `تأیید سفارش STEP · ${orderNumber}`,
        htmlContent,
        textContent,
        tags: ["step", "transactional", "order-confirmation"],
      }),
      signal: controller.signal,
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      await serviceClient.from("email_delivery_events").update({
        status: "failed", last_error: `BREVO_HTTP_${response.status}`,
      }).eq("order_id", orderId).eq("event_type", "order_confirmation");
      return json({ error: "EMAIL_PROVIDER_REJECTED", status: response.status }, 502, origin);
    }
    const { data: completed, error: completionError } = await serviceClient.from("email_delivery_events").update({
      status: "sent", provider_message_id: result.messageId ?? null, last_error: null,
    }).eq("order_id", orderId).eq("event_type", "order_confirmation").eq("status", "sending")
      .select("id").maybeSingle();
    if (completionError || !completed) {
      // Brevo accepted the message, but the ledger update was not confirmed.
      // Report pending instead of falsely claiming that the ledger is complete.
      return json({ ok: false, pending: true, error: "EMAIL_STATUS_PENDING" }, 202, origin);
    }
    return json({ ok: true }, 200, origin);
  } catch {
    await serviceClient.from("email_delivery_events").update({
      status: "failed", last_error: "BREVO_REQUEST_FAILED",
    }).eq("order_id", orderId).eq("event_type", "order_confirmation");
    return json({ error: "EMAIL_PROVIDER_UNAVAILABLE" }, 502, origin);
  } finally {
    clearTimeout(timeout);
  }
});
