import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// Verifies a Paystack transaction with Paystack's own servers (never trusts
// the browser's word for it) and, only on a genuine 'success', marks the
// matching contract as funded. Safe to call more than once for the same
// reference — funding only happens if the contract is still 'negotiating'.
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { reference } = await req.json();
    if (!reference) {
      return new Response(JSON.stringify({ error: "Missing reference" }), {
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

    const verifyResponse = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const verifyData = await verifyResponse.json();

    if (!verifyData.status || verifyData.data?.status !== "success") {
      return new Response(JSON.stringify({
        verified: false,
        status: verifyData.data?.status || "unknown",
        message: verifyData.data?.gateway_response || verifyData.message || "Payment was not successful",
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const purpose = verifyData.data.metadata?.purpose || 'contract_funding';

    // Service-role client — this is a trusted server-to-server confirmation,
    // not something that should depend on the caller's own RLS permissions.
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    if (purpose === 'subscription') {
      const userId = verifyData.data.metadata?.user_id;
      if (!userId) {
        return new Response(JSON.stringify({ error: "Transaction has no linked user" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      await supabase.rpc("grant_pro_subscription", { p_user_id: userId });
      await supabase.from("notifications").insert({
        user_id: userId,
        type: "system",
        title: "Welcome to VeloGrow Pro",
        body: "Your subscription is active. Priority placement and advanced analytics are now on.",
        link: "/dashboard/settings",
      });
      return new Response(JSON.stringify({ verified: true, purpose, status: "pro" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (purpose === 'listing_promotion') {
      const listingId = verifyData.data.metadata?.listing_id;
      if (!listingId) {
        return new Response(JSON.stringify({ error: "Transaction has no linked listing" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const promotedUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      await supabase.rpc("promote_listing", { p_listing_id: listingId, p_days: 7 });
      const { data: listing } = await supabase
        .from("listings")
        .select("seller_id, title")
        .eq("id", listingId)
        .maybeSingle();
      if (listing) {
        await supabase.from("notifications").insert({
          user_id: listing.seller_id,
          type: "system",
          title: "Listing promoted",
          body: `"${listing.title}" is now promoted for 7 days.`,
          link: "/dashboard/nexus-hub",
        });
      }
      return new Response(JSON.stringify({ verified: true, purpose, status: "promoted", promotedUntil }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ---- default: contract_funding (unchanged behaviour) ----
    const contractId = verifyData.data.metadata?.contract_id;
    if (!contractId) {
      return new Response(JSON.stringify({ error: "Transaction has no linked contract" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: contract, error: fetchError } = await supabase
      .from("contracts")
      .select("id, status, buyer_id, seller_id, title")
      .eq("id", contractId)
      .maybeSingle();

    if (fetchError || !contract) {
      return new Response(JSON.stringify({ error: "Contract not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Idempotent — if it's already funded (or further along), don't redo anything.
    if (contract.status !== "negotiating") {
      return new Response(JSON.stringify({ verified: true, alreadyProcessed: true, status: contract.status }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error: updateError } = await supabase
      .from("contracts")
      .update({ status: "funded", funded_at: new Date().toISOString(), payment_reference: reference })
      .eq("id", contractId)
      .eq("status", "negotiating");

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    await supabase.from("contract_events").insert({
      contract_id: contractId,
      actor_id: contract.buyer_id,
      event_type: "escrow_funded",
      from_status: "negotiating",
      to_status: "funded",
      note: `Payment verified via Paystack (ref: ${reference})`,
    });

    await supabase.from("notifications").insert({
      user_id: contract.seller_id,
      type: "contract",
      title: "Escrow funded!",
      body: `The buyer has funded escrow for "${contract.title}". You can proceed with dispatch.`,
      link: "/dashboard/contracts",
    });

    return new Response(JSON.stringify({ verified: true, status: "funded" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("paystack-verify error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
