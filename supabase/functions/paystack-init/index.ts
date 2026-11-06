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
    const { purpose = 'contract_funding', contractId, listingId, amount, email, userId, origin } = await req.json();

    if (!amount || !email || !userId) {
      return new Response(JSON.stringify({ error: "Missing required fields (amount, email, or userId)" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (purpose === 'contract_funding' && !contractId) {
      return new Response(JSON.stringify({ error: "Missing contractId for contract_funding" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (purpose === 'listing_promotion' && !listingId) {
      return new Response(JSON.stringify({ error: "Missing listingId for listing_promotion" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const secretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!secretKey) {
      // No Paystack key configured on this Supabase project yet — let the
      // frontend simulate a successful fund instead of crashing the flow.
      return new Response(JSON.stringify({
        demo: true,
        reference: `demo_${Date.now()}`,
        message: "Paystack key not configured — running in demo mode. Set PAYSTACK_SECRET_KEY as a Supabase secret to take real payments.",
      }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const refPrefix = purpose === 'subscription' ? 'vg_sub' : purpose === 'listing_promotion' ? 'vg_promo' : 'vg_c';
    const refSeed = purpose === 'contract_funding' ? contractId.slice(0, 8) : purpose === 'listing_promotion' ? listingId.slice(0, 8) : userId.slice(0, 8);

    // Initialize transaction with Paystack
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: Math.round(amount * 100), // Paystack expects kobo
        currency: 'NGN',
        reference: `${refPrefix}_${refSeed}_${Date.now()}`,
        callback_url: `${origin || 'https://velogrow.netlify.app'}/${purpose === 'contract_funding' ? 'dashboard/contracts' : purpose === 'listing_promotion' ? 'dashboard/nexus-hub' : 'dashboard/settings'}`,
        metadata: {
          purpose,
          contract_id: contractId,
          listing_id: listingId,
          user_id: userId,
          custom_fields: [
            { display_name: 'Purpose', variable_name: 'purpose', value: purpose },
            { display_name: 'Platform', variable_name: 'platform', value: 'VeloGrow' },
          ],
        },
      }),
    });

    const data = await response.json();

    if (!data.status) {
      console.error("Paystack rejected the request:", JSON.stringify(data));
      throw new Error(data.message || 'Paystack initialization failed');
    }

    return new Response(JSON.stringify({
      authorization_url: data.data.authorization_url,
      reference: data.data.reference,
    }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
