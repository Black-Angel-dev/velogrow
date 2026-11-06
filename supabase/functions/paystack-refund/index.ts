import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// Resolves a disputed contract one of two ways:
//  - 'refund_buyer': calls Paystack's real refund API against the original
//    payment reference, then marks the contract 'refunded'.
//  - 'release_seller': releases escrow to the seller like a normal
//    clearance (the existing on_contract_cleared DB trigger handles the
//    credit score / seller tier side effects for this path automatically).
// Only an account with is_platform_admin = true can call this.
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

    const { contractId, action, note } = await req.json();
    if (!contractId || !["refund_buyer", "release_seller"].includes(action)) {
      return new Response(JSON.stringify({ error: "Missing contractId or invalid action" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Identify the caller from their own token (anon-key-scoped client).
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

    // Service-role client for everything past this point — the admin check
    // below is the actual gate, not RLS.
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: callerProfile } = await admin
      .from("profiles")
      .select("is_platform_admin")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (!callerProfile?.is_platform_admin) {
      return new Response(JSON.stringify({ error: "Only a platform admin can resolve disputes" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: contract, error: contractError } = await admin
      .from("contracts")
      .select("*")
      .eq("id", contractId)
      .maybeSingle();

    if (contractError || !contract) {
      return new Response(JSON.stringify({ error: "Contract not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (contract.status !== "disputed") {
      return new Response(JSON.stringify({ error: `Contract is '${contract.status}', not 'disputed' — nothing to resolve` }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "release_seller") {
      await admin
        .from("contracts")
        .update({ status: "cleared", cleared_at: new Date().toISOString(), cleared_by: "dispute_resolution", dispute_status: "resolved_seller" })
        .eq("id", contractId);

      await admin.from("contract_events").insert({
        contract_id: contractId,
        actor_id: userData.user.id,
        event_type: "dispute_resolved",
        from_status: "disputed",
        to_status: "cleared",
        note: note || "Dispute resolved in favor of the seller — funds released.",
      });

      await admin.from("notifications").insert([
        { user_id: contract.seller_id, type: "contract", title: "Dispute resolved in your favor", body: `Funds for "${contract.title}" have been released to you.`, link: "/dashboard/contracts" },
        { user_id: contract.buyer_id, type: "contract", title: "Dispute resolved", body: `The dispute for "${contract.title}" was resolved in the seller's favor.`, link: "/dashboard/contracts" },
      ]);

      return new Response(JSON.stringify({ resolved: true, outcome: "released_to_seller" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // refund_buyer
    if (!contract.payment_reference) {
      return new Response(JSON.stringify({ error: "No payment reference on this contract — was it ever actually funded via Paystack?" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const secretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!secretKey) {
      return new Response(JSON.stringify({ error: "Paystack key not configured on this project" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const refundResponse = await fetch("https://api.paystack.co/refund", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        transaction: contract.payment_reference,
        merchant_note: note || `VeloGrow dispute resolution — refund to buyer for contract ${contractId}`,
      }),
    });
    const refundData = await refundResponse.json();

    if (!refundData.status) {
      console.error("Paystack refund rejected:", JSON.stringify(refundData));
      return new Response(JSON.stringify({ error: refundData.message || "Paystack refund failed" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await admin
      .from("contracts")
      .update({
        status: "refunded",
        refunded_at: new Date().toISOString(),
        refund_reference: String(refundData.data?.id ?? refundData.data?.reference ?? "unknown"),
        dispute_status: "resolved_buyer",
      })
      .eq("id", contractId);

    await admin.from("credit_score_events").insert({
      user_id: contract.seller_id,
      contract_id: contractId,
      event_type: "dispute_loss",
      delta: -3,
      note: "Dispute resolved against seller — buyer refunded",
    });
    const { data: sellerProfile } = await admin.from("profiles").select("credit_score").eq("id", contract.seller_id).maybeSingle();
    if (sellerProfile) {
      await admin.from("profiles").update({ credit_score: Math.max(0, sellerProfile.credit_score - 3) }).eq("id", contract.seller_id);
    }

    await admin.from("contract_events").insert({
      contract_id: contractId,
      actor_id: userData.user.id,
      event_type: "dispute_resolved",
      from_status: "disputed",
      to_status: "refunded",
      note: note || "Dispute resolved in favor of the buyer — refunded via Paystack.",
    });

    await admin.from("notifications").insert([
      { user_id: contract.buyer_id, type: "contract", title: "Refund issued", body: `Your payment for "${contract.title}" has been refunded.`, link: "/dashboard/contracts" },
      { user_id: contract.seller_id, type: "contract", title: "Dispute resolved", body: `The dispute for "${contract.title}" was resolved in the buyer's favor and refunded.`, link: "/dashboard/contracts" },
    ]);

    return new Response(JSON.stringify({ resolved: true, outcome: "refunded" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("paystack-refund error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
