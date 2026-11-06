import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { transcript } = await req.json();

    const callerClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: userData, error: userError } = await callerClient.auth.getUser();
    if (userError || !userData.user) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: requester } = await admin
      .from("profiles")
      .select("username, email")
      .eq("id", userData.user.id)
      .maybeSingle();

    const { data: ticket, error: insertError } = await admin
      .from("support_tickets")
      .insert({ user_id: userData.user.id, transcript: transcript || "User requested human support with no prior conversation." })
      .select()
      .single();

    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Notify every platform admin — the actual "team" who can now act on this.
    const { data: admins } = await admin.from("profiles").select("id, email").eq("is_platform_admin", true);

    const notifyEmail = async (to: string, title: string, message: string, actionLink: string) => {
      try {
        await admin.functions.invoke("send-email", {
          body: { template: "general", to, data: { title, message, actionLabel: "View", actionLink } },
        });
      } catch (e) {
        console.error("Notify email failed:", e);
      }
    };

    if (admins && admins.length > 0) {
      for (const a of admins) {
        if (a.email) {
          await notifyEmail(
            a.email,
            "New support ticket",
            `${requester?.username || "A user"} (${requester?.email || "no email on file"}) needs help. Ticket ID: ${ticket.id}.\n\nReply directly to ${requester?.email || "them"} to continue the conversation by email, or open the link below to read the full transcript and mark it resolved.`,
            "/dashboard/admin/support"
          );
        }
        await admin.from("notifications").insert({
          user_id: a.id,
          type: "support",
          title: "New support ticket",
          body: `${requester?.username || "A user"} needs help with something.`,
          link: "/dashboard/admin/support",
        });
      }
    } else {
      console.error("No platform admin configured — ticket created but nobody will be notified. Set is_platform_admin = true on an account.");
    }

    // Confirmation to the user, so "they'll follow up on your registered email" is actually true.
    if (requester?.email) {
      await notifyEmail(
        requester.email,
        "We've got your message",
        "The VeloGrow team has received your support request and will follow up here by email.",
        "/dashboard/ai-support"
      );
    }

    return new Response(JSON.stringify({ ticketId: ticket.id, adminsNotified: admins?.length || 0 }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("create-support-ticket error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
