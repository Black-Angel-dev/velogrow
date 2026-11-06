import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// The ONLY legitimate way a contract can reach 'funded' without a real
// Paystack payment: this function, and only while this project has no
// PAYSTACK_SECRET_KEY configured (real demo mode). It re-checks that on the
// server before doing anything — a client can no longer set status='funded'
// by calling the database directly (see migration 0009).
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { contractId } = await req.json();
    if (!contractId) {
      return new Response(JSON.stringify({ error: "Missing contractId" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (Deno.env.get("PAYSTACK_SECRET_KEY")) {
      return new Response(JSON.stringify({ error: "A real Paystack key is configured — pay through the real checkout, not demo mode" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const callerClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: userData, error: userError } = await callerClient.auth.getUser();
    if (userError || !userData.user) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: contract, error: contractError } = await admin
      .from("contracts").select("id, buyer_id, status").eq("id", contractId).maybeSingle();
    if (contractError || !contract) {
      return new Response(JSON.stringify({ error: "Contract not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (contract.buyer_id !== userData.user.id) {
      return new Response(JSON.stringify({ error: "Only the buyer on this contract can fund it" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (contract.status !== "negotiating") {
      return new Response(JSON.stringify({ error: `Contract is '${contract.status}', not 'negotiating' — nothing to fund` }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const reference = `demo_${Date.now()}`;
    const { error: updateError } = await admin.from("contracts").update({
      status: "funded",
      funded_at: new Date().toISOString(),
      payment_reference: reference,
    }).eq("id", contractId);
    if (updateError) throw updateError;

    await admin.from("contract_events").insert({
      contract_id: contractId, actor_id: userData.user.id,
      event_type: "escrow_funded", from_status: "negotiating", to_status: "funded",
      note: "Escrow funded (demo mode — no live Paystack key configured)",
    });

    return new Response(JSON.stringify({ funded: true, reference }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
