import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// No CORS needed here — this endpoint is only ever called by Meta's servers, not the browser.

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);

  // --- Meta's one-time webhook verification handshake ---
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    const expected = Deno.env.get("WHATSAPP_VERIFY_TOKEN");

    if (mode === "subscribe" && token && expected && token === expected) {
      return new Response(challenge ?? "", { status: 200 });
    }
    return new Response("Forbidden", { status: 403 });
  }

  // --- Actual inbound message from the admin's WhatsApp ---
  if (req.method === "POST") {
    try {
      const payload = await req.json();
      const message = payload?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
      const text: string | undefined = message?.text?.body;

      if (!text) {
        // Delivery receipts / status updates land here too — nothing to do with those.
        return new Response("ok", { status: 200 });
      }

      // Expect the admin's reply to contain "#<first 8 chars of ticket id>" per the tag
      // whatsapp-send included. Fall back to the most recently active open ticket if untagged.
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
      );

      const tagMatch = /#([a-f0-9]{8})/i.exec(text);
      let ticketId: string | null = null;

      if (tagMatch) {
        const { data } = await supabase
          .from("support_tickets")
          .select("id")
          .eq("status", "open")
          .ilike("id", `${tagMatch[1]}%`)
          .maybeSingle();
        ticketId = data?.id ?? null;
      }

      if (!ticketId) {
        const { data } = await supabase
          .from("support_tickets")
          .select("id")
          .eq("status", "open")
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        ticketId = data?.id ?? null;
      }

      if (ticketId) {
        const cleanText = text.replace(/#[a-f0-9]{8}/i, "").trim();
        await supabase.from("support_ticket_messages").insert({
          ticket_id: ticketId,
          sender_type: "admin",
          body: cleanText || text,
        });
        await supabase.from("support_tickets").update({ updated_at: new Date().toISOString() }).eq("id", ticketId);
      }

      return new Response("ok", { status: 200 });
    } catch {
      // Always 200 to Meta even on internal errors — a non-200 makes Meta retry aggressively.
      return new Response("ok", { status: 200 });
    }
  }

  return new Response("Method not allowed", { status: 405 });
});
