import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// Asks Paystack whether an account number exists at the chosen bank and returns the
// account holder's name, so the seller can see the name before a withdrawal is sent.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing authorization" }, 401);

    const callerClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await callerClient.auth.getUser();
    if (userError || !userData.user) return json({ error: "Invalid session" }, 401);

    const { accountNumber, bankCode } = await req.json();
    const digits = String(accountNumber ?? "").replace(/\s+/g, "");
    if (!/^\d{10}$/.test(digits)) return json({ error: "Account number must be exactly 10 digits" }, 400);
    if (!bankCode) return json({ error: "Choose your bank first" }, 400);

    const secretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!secretKey) return json({ error: "Paystack key not configured on this project" }, 400);

    const res = await fetch(
      `https://api.paystack.co/bank/resolve?account_number=${digits}&bank_code=${encodeURIComponent(String(bankCode))}`,
      { headers: { Authorization: `Bearer ${secretKey}` } }
    );
    const body = await res.json().catch(() => ({} as Record<string, unknown>));

    if (!body.status || !(body as { data?: { account_name?: string } }).data?.account_name) {
      const reason = (body as { message?: string }).message ?? "";
      return json({ error: `This account could not be verified at the selected bank. ${reason}`.trim() }, 400);
    }

    return json({
      accountName: (body as { data: { account_name: string } }).data.account_name,
      accountNumber: digits,
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unknown error" }, 500);
  }
});
