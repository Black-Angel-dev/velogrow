import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

/*
  Pays a seller out through Paystack Transfers. Platform-admin only.

  The flow is built so money can neither be sent twice nor get "stuck as paid" when it was not:

    approved --(atomic claim)--> processing --(Paystack confirms: webhook or "check")--> paid | failed

    action "pay"    claim the request (only ONE caller can win), create the recipient, start the transfer with a fixed
                    reference. 'paid' is only written when Paystack says 'success'. Anything still in flight stays
                    'processing' until the paystack-webhook function (or action "check") confirms the real outcome.
    action "check"  asks Paystack for the current state of a 'processing' transfer and settles it.

  Status is never guessed: if a call to Paystack times out we keep 'processing' and say so, because the transfer may
  already exist on Paystack's side. Only a request that provably never reached Paystack is released back to 'approved'.
*/
// Turns Paystack's raw refusal into a sentence an admin can act on.
function paystackRefusal(what: string, message?: string | null): string {
  const m = (message || "").trim();
  if (/resolve|account number|bank code|could not resolve|invalid account/i.test(m)) {
    return `Paystack could not match ${what} to a real bank account. Check the account number and bank with the seller (Paystack said: ${m}).`;
  }
  if (/insufficient|balance/i.test(m)) {
    return `Paystack refused the payout: the VeloGrow Paystack balance is too low (Paystack said: ${m}).`;
  }
  if (/not (enabled|allowed|activated)|disabled|switched off/i.test(m)) {
    return `Paystack has transfers switched off for this account (Paystack said: ${m}).`;
  }
  return `Paystack refused ${what}: ${m || "no reason given"}.`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing authorization" }, 401);

    const { payoutRequestId, action = "pay" } = await req.json();
    if (!payoutRequestId) return json({ error: "Missing payoutRequestId" }, 400);
    if (!["pay", "check", "approve", "reject"].includes(action)) return json({ error: "Unknown action" }, 400);

    const callerClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await callerClient.auth.getUser();
    if (userError || !userData.user) return json({ error: "Invalid session" }, 401);

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: callerProfile } = await admin
      .from("profiles").select("is_platform_admin").eq("id", userData.user.id).maybeSingle();
    if (!callerProfile?.is_platform_admin) return json({ error: "Only a platform admin can pay out a withdrawal" }, 403);

    const secretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!secretKey) return json({ error: "Paystack key not configured on this project" }, 400);
    const ps = (path: string, init?: RequestInit) =>
      fetch(`https://api.paystack.co${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
      });

    const { data: payout, error: payoutError } = await admin
      .from("payout_requests").select("*").eq("id", payoutRequestId).maybeSingle();
    if (payoutError || !payout) return json({ error: "Payout request not found" }, 404);

    // ------------------------------------------------------------ APPROVE / REJECT -----
    // Admin decision on a pending individual withdrawal. Nothing is sent to the bank here.
    if (action === "approve" || action === "reject") {
      if (payout.status !== "pending") {
        return json({ error: `This request is '${payout.status}', not 'pending' — nothing to ${action}` }, 400);
      }
      if (payout.requires_dual_approval) {
        return json({ error: "This is a cooperative withdrawal — the manager and financial auditor must approve it" }, 400);
      }
      const next = action === "approve" ? "approved" : "rejected";
      const { error: updateError } = await admin
        .from("payout_requests").update({ status: next })
        .eq("id", payoutRequestId).eq("status", "pending");
      if (updateError) return json({ error: updateError.message }, 500);
      return json({
        state: next,
        message: action === "approve" ? "Approved. You can now pay it out." : "Rejected. The money stays in the seller's balance.",
      });
    }

    // ------------------------------------------------------------------ CHECK -----
    if (action === "check") {
      if (payout.status === "paid") return json({ state: "paid", message: "Already paid." });
      if (payout.status === "failed") return json({ state: "failed", message: payout.transfer_failure_reason ?? "Transfer failed." });
      if (payout.status !== "processing" || !payout.transfer_reference) {
        return json({ error: `Request is '${payout.status}' — nothing to check` }, 400);
      }
      let res: Response;
      try {
        res = await ps(`/transfer/verify/${encodeURIComponent(payout.transfer_reference)}`);
      } catch {
        return json({ state: "unknown", message: "Could not reach Paystack just now. Try again in a minute." }, 200);
      }
      const body = await res.json().catch(() => ({}));

      if (!body.status) {
        // Paystack has no such transfer. If it was claimed a while ago and never got a transfer code, it never reached
        // Paystack — safe to release so it can be paid again. Otherwise leave it alone and report honestly.
        const ageMs = Date.now() - new Date(payout.processing_started_at ?? 0).getTime();
        if (res.status === 404 && !payout.transfer_code && ageMs > 3 * 60 * 1000) {
          await admin.rpc("release_payout_claim", { p_id: payout.id, p_reason: "Transfer never reached Paystack — you can pay it again" });
          return json({ state: "released", message: "That transfer never reached Paystack. It is back to 'approved' — you can pay it again." });
        }
        return json({ state: "unknown", message: body.message ?? "Paystack does not know this transfer yet." });
      }

      const st = String(body.data?.status ?? "");
      const outcome = st === "success" ? "success" : st === "failed" || st === "reversed" ? st : "pending";
      const reason = body.data?.reason ? String(body.data.reason) : undefined;
      const { data: settled } = await admin.rpc("settle_payout_transfer", {
        p_reference: payout.transfer_reference, p_outcome: outcome, p_reason: reason ?? null, p_transfer_code: body.data?.transfer_code ?? null,
      });
      return json({ state: settled === "paid" || settled === "already_paid" ? "paid" : settled === "failed" || settled === "already_failed" ? "failed" : "processing", paystackStatus: st });
    }

    // -------------------------------------------------------------------- PAY -----
    if (payout.status === "processing") {
      return json({ error: "This withdrawal is already being processed. Use “Check status” instead of paying again.", processing: true }, 409);
    }
    if (payout.status === "paid") return json({ error: "This withdrawal is already paid.", paid: true }, 409);
    if (payout.status !== "approved") return json({ error: `Request is '${payout.status}', not 'approved' — nothing to pay` }, 400);
    if (!payout.bank_code) {
      return json({ error: "This request has no bank code on file (it predates the bank-code field) — ask the seller to resubmit their withdrawal with their bank selected." }, 400);
    }

    // Atomic claim: if a second click/admin gets here at the same time, only one of them gets a row back.
    const { data: claimed, error: claimError } = await admin.rpc("claim_payout_for_transfer", { p_id: payoutRequestId });
    if (claimError) return json({ error: `Could not start the payout safely: ${claimError.message}` }, 500);
    if (!claimed || !claimed.id) return json({ error: "Someone else just started this withdrawal. Use “Check status”.", processing: true }, 409);
    const reference = claimed.transfer_reference as string;

    const releaseAndFail = async (reason: string, status = 502) => {
      await admin.rpc("release_payout_claim", { p_id: payoutRequestId, p_reason: reason });
      return json({ error: reason }, status);
    };

    // 1) transfer recipient (nothing has been sent yet, so failing here is always safe to release)
    let recipientCode: string;
    try {
      const recipientRes = await ps("/transferrecipient", {
        method: "POST",
        body: JSON.stringify({ type: "nuban", name: payout.account_name, account_number: payout.account_number, bank_code: payout.bank_code, currency: "NGN" }),
      });
      const recipientData = await recipientRes.json();
      if (!recipientData.status) {
        console.error("Paystack refused the recipient:", JSON.stringify(recipientData));
        return await releaseAndFail(paystackRefusal("this seller's account", recipientData.message), 400);
      }
      recipientCode = recipientData.data.recipient_code as string;
    } catch {
      return await releaseAndFail("Could not reach Paystack to set up the recipient. Nothing was sent — try again.", 504);
    }

    // 2) the transfer itself, with our fixed reference (Paystack refuses a second transfer with the same reference)
    let transferData: { status?: boolean; message?: string; data?: { status?: string; transfer_code?: string; reference?: string } };
    try {
      const transferRes = await ps("/transfer", {
        method: "POST",
        body: JSON.stringify({
          source: "balance",
          amount: Math.round(Number(payout.amount) * 100), // kobo
          recipient: recipientCode,
          reference,
          reason: `VeloGrow withdrawal — request ${String(payoutRequestId).slice(0, 8)}`,
        }),
      });
      transferData = await transferRes.json();
    } catch {
      // The request may or may not have arrived. Do NOT release — that could allow a second transfer.
      await admin.from("payout_requests").update({ transfer_recipient_code: recipientCode, transfer_failure_reason: "No answer from Paystack — status unknown. Use “Check status”." }).eq("id", payoutRequestId);
      return json({ processing: true, state: "unknown", message: "Paystack did not answer. The withdrawal is held as ‘processing’ — press “Check status” in a minute to see what happened." }, 202);
    }

    if (!transferData.status) {
      const msg = transferData.message || "Paystack transfer failed";
      if (/reference/i.test(msg) && /(exist|already|duplicate)/i.test(msg)) {
        // Paystack already has this exact transfer — treat as in flight, never as a failure.
        await admin.from("payout_requests").update({ transfer_recipient_code: recipientCode }).eq("id", payoutRequestId);
        return json({ processing: true, state: "processing", message: "Paystack already has this transfer. Use “Check status” for the result." }, 202);
      }
      // Rejected up front (balance too low, transfers not enabled, bad recipient…): nothing was sent.
      await admin.from("payout_requests").update({ transfer_recipient_code: recipientCode }).eq("id", payoutRequestId);
      console.error("Paystack refused the transfer:", JSON.stringify(transferData));
      return await releaseAndFail(paystackRefusal("this transfer", msg), 400);
    }

    const transferStatus = String(transferData.data?.status ?? "");
    const transferCode = transferData.data?.transfer_code ?? null;
    await admin.from("payout_requests").update({ transfer_recipient_code: recipientCode, transfer_code: transferCode }).eq("id", payoutRequestId);

    if (transferStatus === "success") {
      await admin.rpc("settle_payout_transfer", { p_reference: reference, p_outcome: "success", p_reason: null, p_transfer_code: transferCode });
      return json({ paid: true, state: "paid", reference });
    }
    if (transferStatus === "failed" || transferStatus === "reversed") {
      await admin.rpc("settle_payout_transfer", { p_reference: reference, p_outcome: transferStatus, p_reason: null, p_transfer_code: transferCode });
      return json({ paid: false, state: "failed", error: "Paystack reported the transfer failed. The money is back in the seller's balance." }, 400);
    }
    if (transferStatus === "otp") {
      await admin.from("payout_requests").update({ transfer_failure_reason: "Needs OTP confirmation in the Paystack dashboard to complete" }).eq("id", payoutRequestId);
      return json({ paid: false, processing: true, requiresOtp: true, state: "processing", message: "Transfer started but needs OTP confirmation in your Paystack dashboard. It stays ‘processing’ until you confirm it there." }, 202);
    }
    // 'pending' / 'received' / anything not final: Paystack accepted it; the webhook (or Check status) decides.
    return json({ paid: false, processing: true, state: "processing", reference, message: "Paystack accepted the transfer. It will show as paid as soon as the bank confirms." }, 202);
  } catch (err) {
    console.error(err);
    return json({ error: err instanceof Error ? err.message : "Unknown error" }, 500);
  }
});
