import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

/*
  Receives Paystack's own messages about transfers and settles the matching withdrawal:
    transfer.success   -> paid
    transfer.failed    -> failed (money returns to the seller's balance)
    transfer.reversed  -> failed (Paystack took it back)
  Every request is checked against Paystack's signature (HMAC-SHA512 of the raw body with your secret key), so only
  Paystack can trigger a settlement. Deploy WITHOUT JWT verification:  supabase functions deploy paystack-webhook --no-verify-jwt
  Then set  https://<your-project>.supabase.co/functions/v1/paystack-webhook  as the webhook URL in Paystack
  (Settings -> API Keys & Webhooks), for both test and live.
*/

async function hmacSha512Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!secret) return new Response("Not configured", { status: 500 });

  const raw = await req.text();
  const signature = req.headers.get("x-paystack-signature") ?? "";
  const expected = await hmacSha512Hex(secret, raw);
  if (!signature || !safeEqual(signature.toLowerCase(), expected)) {
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string; transfer_code?: string; reason?: string; status?: string } };
  try { event = JSON.parse(raw); } catch { return new Response("Bad JSON", { status: 400 }); }

  const name = event.event ?? "";
  const reference = event.data?.reference;
  const outcome = name === "transfer.success" ? "success" : name === "transfer.failed" ? "failed" : name === "transfer.reversed" ? "reversed" : null;
  if (!outcome || !reference) return new Response(JSON.stringify({ ok: true, ignored: name }), { status: 200 }); // other events: acknowledge, ignore

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data, error } = await admin.rpc("settle_payout_transfer", {
    p_reference: reference,
    p_outcome: outcome,
    p_reason: event.data?.reason ?? null,
    p_transfer_code: event.data?.transfer_code ?? null,
  });
  if (error) {
    console.error("settle failed", error);
    return new Response("Could not settle", { status: 500 }); // non-200 => Paystack retries later
  }
  return new Response(JSON.stringify({ ok: true, result: data }), { status: 200 });
});
