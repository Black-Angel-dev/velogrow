import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// Thin, cached proxy for Paystack's Nigerian bank list — the withdrawal form
// needs a real bank_code (not just a typed name) to ever pay a seller out.
let cache: { at: number; banks: unknown[] } | null = null;
const TEN_MINUTES = 10 * 60 * 1000;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    if (cache && Date.now() - cache.at < TEN_MINUTES) {
      return new Response(JSON.stringify({ banks: cache.banks }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const secretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!secretKey) {
      return new Response(JSON.stringify({ error: "Paystack key not configured on this project", banks: [] }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch("https://api.paystack.co/bank?country=nigeria&currency=NGN&type=nuban", {
      headers: { Authorization: `Bearer ${secretKey}` },
    });
    const data = await response.json();
    if (!data.status) {
      return new Response(JSON.stringify({ error: data.message || "Could not load bank list", banks: [] }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const banks = (data.data as { name: string; code: string }[])
      .map((b) => ({ name: b.name, code: b.code }))
      .sort((a, b) => a.name.localeCompare(b.name));
    cache = { at: Date.now(), banks };

    return new Response(JSON.stringify({ banks }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "Could not load bank list", banks: [] }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
