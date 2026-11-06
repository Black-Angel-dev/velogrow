import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const GEMINI_MODEL = "gemini-3.5-flash";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { contractTitle, commodityType, grade, quantity, unit, buyerRequirements } = await req.json();

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Gemini API key not configured." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `You are generating a quality/compliance brief for a VeloGrow contract. This is a specific, actionable checklist for the seller to follow when preparing goods for delivery.

## Contract details
- Title: ${contractTitle}
- Commodity: ${commodityType}
- Grade required: ${grade}
- Quantity: ${quantity} ${unit}
- Buyer requirements: ${buyerRequirements || 'Standard grade requirements'}

Generate a concise, specific checklist covering:
1. Grading standards — what specifically qualifies as Grade ${grade} for ${commodityType}
2. Packaging requirements — appropriate packaging for ${quantity} ${unit} of ${commodityType}
3. Preparation steps — cleaning, drying, sorting specific to ${commodityType}
4. Quality verification — how the seller can self-check before delivery
5. Photo proof tips — what to photograph to satisfy the buyer's inspection

Keep it practical and specific to ${commodityType}. Use short numbered lists. No generic advice — everything should relate to the actual commodity and grade.`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 800, topP: 0.8, thinkingLevel: "low" },
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Gemini API error:", response.status, errorBody);
      return new Response(JSON.stringify({ error: `Gemini API returned ${response.status}` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const brief = data.candidates?.[0]?.content?.parts?.[0]?.text || "Unable to generate brief at this time.";

    return new Response(JSON.stringify({ brief }), {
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
