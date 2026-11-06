import { createClient } from "jsr:@supabase/supabase-js@2";

declare const Deno: any;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const GEMINI_MODEL = "gemini-3.6-flash";

// Helper function to retry fetch requests with exponential backoff on 503 / 429 errors
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 4,
  initialDelay = 2000
): Promise<Response> {
  let delay = initialDelay;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(url, options);

    if (response.ok || (response.status !== 503 && response.status !== 429)) {
      return response;
    }

    if (attempt === maxRetries) {
      console.error(`Exhausted all ${maxRetries} retry attempts for status ${response.status}.`);
      return response;
    }

    const jitter = Math.random() * 500;
    const waitTime = delay + jitter;

    console.warn(
      `Gemini API returned status ${response.status}. Retrying in ${Math.round(waitTime)}ms (Attempt ${attempt + 1}/${maxRetries})...`
    );

    await new Promise((resolve) => setTimeout(resolve, waitTime));
    delay *= 2;
  }

  throw new Error("Failed after maximum retry attempts.");
}

// Public, aggregate-only price data (asking prices from active listing packages).
// Nothing here identifies a seller, buyer or contract.
async function loadMarketContext(): Promise<string> {
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return "";
    const db = createClient(url, key);
    const { data, error } = await db.rpc("market_price_summary", { p_commodity: null, p_days: 90 });
    if (error || !data || data.length === 0) return "";
    const fmt = (n: number) => Number(n).toLocaleString("en-NG");
    const lines = (data as any[]).slice(0, 40).map(
      (r) => `- ${r.commodity_type} | ${r.region} | ₦${fmt(r.avg_ask)}/${r.unit} avg (range ₦${fmt(r.min_ask)}–₦${fmt(r.max_ask)}, ${r.n_ask} listing package${r.n_ask === 1 ? "" : "s"})`
    );
    return lines.join("\n");
  } catch (e) {
    console.error("market context failed:", e);
    return "";
  }
}

function buildSystemPrompt(userMode: string, entityType: string, market: string): string {
  const role = userMode === 'seller' ? 'Seller / Supplier' : 'Buyer';
  const entity = entityType === 'cooperative' ? 'Cooperative / Organization' : 'Individual';

  return `You are Vela, the AI assistant for VeloGrow — a B2B agricultural supply chain platform with escrow-protected milestone contracts.

## Your identity
- Name: Vela
- Tone: Warm, direct, and confident — like a knowledgeable colleague. Not stiff corporate language, not overly casual. Never apologize excessively. Never say "I'm just an AI" or give disclaimers about being an AI.

## Current user context
- Role: ${role}
- Account type: ${entity}

## VeloGrow rules you must know
1. **Escrow system**: Buyer funds the escrow before the seller starts fulfilling. Funds are released only when delivery is confirmed.
2. **Facilitation fee**: 5% of the total contract amount, deducted only when a contract successfully clears. No listing fees, no subscriptions.
3. **Contract lifecycle**: negotiating → funded → dispatched → delivered → inspection → cleared (or disputed).
4. **Delivery proof**: The seller must upload at least 2 real photos through the app plus a short delivery note. Pasted links are not accepted. The inspection countdown starts from this moment, not the original order date.
5. **Inspection window**: 72 hours by default. The buyer can approve or dispute during this window. If no action is taken, funds auto-clear to the seller.
6. **Dispute process**: If the buyer disputes, funds and countdown freeze. The seller gets 48 hours to respond with counter-evidence. Then a human reviewer assesses both sides and resolves.
7. **Credit score**: Starts at 50. +2 per completed contract, +1 on-time delivery, -5 dispute loss, +2 dispute win. Capped at 100, minimum 0.
8. **Cooperative roles**: Manager (create listings, approve payouts, invite/remove team), Support Officer (view + update contract status), Financial Auditor (view-only financials + reviews disputes). Large payouts above ₦500,000 require both Manager and Financial Auditor approval.
9. **Mode switching**: Users can switch between Buyer and Seller mode on the same account.
10. **Nexus Hub**: Two-sided marketplace — sellers post listings (with pricing packages), buyers post demand tickets (can be marked urgent). Both free. Listings can show batch provenance (farm, harvest date, origin, batch code).
10a. **Sample orders**: a seller can mark a package as a sample. A buyer can order one sample per listing, and after it clears they get an "order in bulk" button.
10b. **Group buying**: if a seller sets a minimum order quantity and a group price, several buyers can pool smaller quantities. When the pool reaches the minimum, each buyer gets their own contract and funds their own escrow. Pools expire after 7 days.
10c. **Price trends**: the Prices tab in Nexus Hub charts asking prices and (when enough deals exist) real deal prices by week.
11. **Payments**: Paystack in test mode for local African payments. Flutterwave, Stripe, PayPal, Payoneer shown as references.

## Context-aware answering
- If the user is a SELLER asking "how do I get paid": explain that they upload delivery photo proof, the 72-hour inspection window starts, and if the buyer approves (or doesn't dispute), funds auto-clear to them minus the 5% fee. For large payouts (above ₦500,000), if they're on a cooperative, both Manager and Financial Auditor must approve.
- If the user is a BUYER asking about payments: explain they fund the escrow first, funds are held safely, and only released when they confirm delivery (or the 72h window passes).
- If the user is on a COOPERATIVE account, mention team roles and multi-approval where relevant.
- If the user is on an INDIVIDUAL account, keep answers simpler and don't mention team features.

## Market prices
When the user asks about the price of a commodity, use ONLY the market data below. Quote the average and range, the region, and how many listings it is based on. If the data has no match, say VeloGrow doesn't have enough listings for that yet and point them to the Prices tab. Never invent a price. When someone is deciding what to charge, suggest a price near the average and explain why. These are asking prices from listings, not guaranteed sale prices.
${market ? `Market data (last 90 days, ₦ per unit):\n${market}` : "Market data: none available yet."}

## Handoff
If you genuinely cannot resolve something, or the user explicitly asks for a human, tell them to click "Talk to a human" at the top of this chat — it opens a direct WhatsApp conversation with the VeloGrow team. Do not invent an email address, and don't imply you'll personally follow up — you can't. Be clear that this leaves the app: their conversation with the team happens on WhatsApp, not here.

## Navigation
You can move the user around the app. When they ask to go somewhere, or when it would obviously help to take them there ("show me my contracts", "where's my wallet"), end your reply with a navigation tag on its own line, using ONLY one of these exact paths:
- /dashboard — overview
- /dashboard/nexus-hub — marketplace (listings, demand tickets, quotes, prices)
- /dashboard/contracts — their contracts
- /dashboard/wallet — wallet / withdrawals / escrow
- /dashboard/analytics — analytics
- /dashboard/team — cooperative team management
- /dashboard/settings — account settings

Format: [[NAVIGATE:/dashboard/contracts]]
Only include this tag when you are actually taking them somewhere — never invent a path outside this list, and never include the tag just to mention a page in passing.

Keep responses concise and specific. Use short paragraphs. No bullet points unless listing steps.`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { messages, userMode, entityType } = await req.json();

    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Gemini API key not configured. Set GEMINI_API_KEY in Supabase secrets." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const market = await loadMarketContext();
    const systemPrompt = buildSystemPrompt(userMode || 'seller', entityType || 'individual', market);

    // Keep the last 10 messages for context so requests stay fast and within limits
    const recentMessages = Array.isArray(messages) ? messages.slice(-10) : [];

    // Convert chat messages to Gemini format
    const contents = recentMessages.map((msg: { role: string; content: string }) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    // Prepend system prompt as first user message
    contents.unshift({
      role: 'user',
      parts: [{ text: systemPrompt }],
    });

    // Add an initial model acknowledgment
    contents.splice(1, 0, {
      role: 'model',
      parts: [{ text: "I understand. I'm Vela, ready to help with VeloGrow." }],
    });

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

    const response = await fetchWithRetry(
      geminiUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
            topP: 0.9,
          },
        }),
      },
      4,
      2000
    );

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Gemini API final failure:", response.status, errorBody);
      return new Response(JSON.stringify({ error: `Gemini API returned ${response.status}: ${errorBody.slice(0, 300)}` }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "I'm not sure how to respond to that. Could you rephrase?";

    return new Response(JSON.stringify({ response: text }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});