import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// The email template renders `message` as HTML, so anything a user typed must be escaped first.
const esc = (v: unknown) =>
  String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Sends one text message to the admin's WhatsApp via the Meta Cloud API,
// tagged with which ticket/user it's from so a human can tell threads apart
// even though every message lands in one WhatsApp conversation on their phone.
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { ticketId, username, body } = await req.json();
    if (!ticketId || !body) {
      return new Response(JSON.stringify({ error: "Missing ticketId or body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1) ALWAYS email every platform admin first, so a message can never be lost
    //    even if the WhatsApp relay below fails (24-hour window, expired token, etc).
    let emailed = 0;
    try {
      const admin = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );
      const { data: admins } = await admin.from("profiles").select("id, email").eq("is_platform_admin", true);
      const preview = String(body).length > 400 ? String(body).slice(0, 400) + "…" : String(body);
      for (const a of admins || []) {
        if (a.email) {
          try {
            await admin.functions.invoke("send-email", {
              body: {
                template: "general",
                to: a.email,
                data: {
                  title: `New message from ${String(username || "a user").replace(/[<>&"]/g, "")}`,
                  message: `${esc(username || "A user")} wrote in live support (ticket ${esc(String(ticketId).slice(0, 8))}):<br><br><em>${esc(preview).replace(/\n/g, "<br>")}</em><br><br>Open the Support Inbox to read the full thread and reply.`,
                  actionLabel: "Open Support Inbox",
                  actionLink: "/dashboard/admin/support",
                },
              },
            });
            emailed++;
          } catch (e) {
            console.error("Admin email failed:", e);
          }
        }
        await admin.from("notifications").insert({
          user_id: a.id,
          type: "support",
          title: `New message from ${username || "a user"}`,
          body: String(body).slice(0, 140),
          link: "/dashboard/admin/support",
        });
      }
    } catch (e) {
      console.error("Admin notify failed:", e);
    }

    const accessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
    const phoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
    const adminNumber = Deno.env.get("WHATSAPP_ADMIN_NUMBER");

    if (!accessToken || !phoneNumberId || !adminNumber) {
      // Not configured yet — don't fail the user's chat over it, just skip the relay.
      return new Response(JSON.stringify({ relayed: false, emailed, reason: "WhatsApp not configured on the backend yet" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const shortId = ticketId.slice(0, 8);
    const text = `[VeloGrow #${shortId} — ${username || "user"}]\n${body}\n\n(Reply starting with #${shortId} so it routes back to them)`;
    const templateName = Deno.env.get("WHATSAPP_ADMIN_TEMPLATE_NAME");

    // Prefer an approved template — it bypasses the 24-hour customer-service
    // window entirely (see BATCH9-README), so it always lands even if you
    // haven't messaged the business number yourself recently. Falls back to
    // a plain-text message (window-dependent) if no template is set up yet,
    // or if the template send is rejected for any reason.
    let metaRes: Response | undefined;
    let metaData: Record<string, unknown> = {};
    let usedTemplate = false;

    if (templateName) {
      metaRes = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: adminNumber,
          type: "template",
          template: {
            name: templateName,
            language: { code: "en_US" },
            components: [{
              type: "body",
              parameters: [
                { type: "text", text: String(username || "a user").slice(0, 60) },
                { type: "text", text: shortId },
                { type: "text", text: String(body).slice(0, 300) },
              ],
            }],
          },
        }),
      });
      metaData = await metaRes.json();
      usedTemplate = metaRes.ok;
    }

    if (!usedTemplate) {
      metaRes = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}/messages`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${accessToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: adminNumber,
          type: "text",
          text: { body: text },
        }),
      });
      metaData = await metaRes.json();
    }

    if (!metaRes!.ok) {
      return new Response(JSON.stringify({ relayed: false, emailed, usedTemplate, error: metaData }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ relayed: true, emailed, usedTemplate }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
