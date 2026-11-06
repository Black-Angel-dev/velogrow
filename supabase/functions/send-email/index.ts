import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.14";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const GMAIL_USER = Deno.env.get("GMAIL_USER") || "";
const GMAIL_APP_PASSWORD = Deno.env.get("GMAIL_APP_PASSWORD") || "";
const SENDER_NAME = "VeloGrow";
const SITE_URL = Deno.env.get("SITE_URL") || "https://velogrow.netlify.app";

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter | null {
  if (transporter) return transporter;

  if (GMAIL_USER && GMAIL_APP_PASSWORD) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
    });
    console.log("Using Gmail SMTP transport");
    return transporter;
  }

  return null;
}

function getSenderAddress(): string {
  return GMAIL_USER || "noreply@velogrow.com";
}

// ─── Shared email layout ───────────────────────────────────────────
function emailLayout(opts: {
  preheader: string;
  heading: string;
  bodyHtml: string;
  actionLabel?: string;
  actionLink?: string;
  footerNote?: string;
}): string {
  const { preheader, heading, bodyHtml, actionLabel, actionLink, footerNote } = opts;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="x-apple-disable-message-reformatting">
<title>${heading}</title>
<!-- Preheader (hidden preview text) -->
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#f4f6f5;">${preheader}</div>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f5;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="580" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.06);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#047857 0%,#0f766e 100%);padding:32px 40px;text-align:center;">
              <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="width:44px;height:44px;background:#ffffff;border-radius:10px;text-align:center;vertical-align:middle;line-height:44px;">
                    <span style="font-size:22px;font-weight:800;color:#047857;">V</span>
                  </td>
                </tr>
              </table>
              <h1 style="color:#ffffff;font-size:20px;font-weight:800;margin:12px 0 4px;letter-spacing:-0.5px;">VeloGrow</h1>
              <p style="color:#a7f3d0;font-size:11px;margin:0;font-weight:500;letter-spacing:0.3px;">ESCROW-PROTECTED AGRICULTURAL TRADE</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 40px;">
              <h2 style="color:#0c1a14;font-size:19px;font-weight:800;margin:0 0 14px;letter-spacing:-0.3px;">${heading}</h2>
              <div style="color:#4a5d54;font-size:14px;line-height:1.65;">${bodyHtml}</div>
              ${
                actionLabel && actionLink
                  ? `<table cellpadding="0" cellspacing="0" style="margin:24px auto 0;">
                <tr>
                  <td style="background:#047857;border-radius:10px;text-align:center;">
                    <a href="${actionLink}" style="display:inline-block;padding:13px 40px;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;letter-spacing:0.2px;">${actionLabel}</a>
                  </td>
                </tr>
              </table>`
                  : ""
              }
              ${
                footerNote
                  ? `<table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f5f3;border-radius:10px;margin-top:24px;">
                <tr><td style="padding:14px 18px;">
                  <p style="color:#5a6d64;font-size:12px;margin:0;line-height:1.5;">${footerNote}</p>
                </td></tr>
              </table>`
                  : ""
              }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f0f5f3;padding:22px 40px;border-top:1px solid #e0e8e4;">
              <p style="color:#94a89e;font-size:11px;text-align:center;margin:0;line-height:1.7;">
                <strong style="color:#4a5d54;">VeloGrow</strong> &middot; B2B Agricultural Supply Chain Platform<br>
                ${footerNote ? "You're receiving this because you have email notifications enabled.<br>" : "This email was sent when you created your account.<br>"}Manage your preferences in <a href="${SITE_URL}/dashboard/settings" style="color:#047857;text-decoration:none;">Settings</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ─── Template builders ─────────────────────────────────────────────
type TemplateData = Record<string, unknown>;

function buildTemplate(template: string, data: TemplateData): { subject: string; html: string; notifTitle: string; notifBody: string } {
  switch (template) {
    case "welcome":
      return buildWelcome(data);
    case "contract_created":
      return buildContractCreated(data);
    case "contract_funded":
      return buildContractFunded(data);
    case "contract_dispatched":
      return buildContractDispatched(data);
    case "contract_inspection":
      return buildContractInspection(data);
    case "contract_cleared":
      return buildContractCleared(data);
    case "contract_disputed":
      return buildContractDisputed(data);
    case "general":
      return buildGeneral(data);
    default:
      return buildGeneral(data);
  }
}

function buildWelcome(d: TemplateData) {
  const displayName = (d.displayName as string) || "there";
  const username = (d.username as string) || "";
  const roleLabel = (d.roleLabel as string) || "Seller / Supplier";
  const entityLabel = (d.entityLabel as string) || "Individual";

  const bodyHtml = `
    <p style="margin:0 0 20px;">Your VeloGrow account is ready. You're registered as a <strong style="color:#047857;">${entityLabel} ${roleLabel}</strong>. Here's how to get started:</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:10px;">
      <tr><td style="background:#f0f5f3;border-radius:10px;padding:16px 18px;border-left:3px solid #047857;">
        <p style="color:#047857;font-size:13px;font-weight:700;margin:0 0 4px;">Step 1 &mdash; Explore the Nexus Hub</p>
        <p style="color:#4a5d54;font-size:13px;line-height:1.5;margin:0;">Browse commodity listings or post a demand ticket. Both are completely free.</p>
      </td></tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:10px;">
      <tr><td style="background:#f0f5f3;border-radius:10px;padding:16px 18px;border-left:3px solid #0f766e;">
        <p style="color:#0f766e;font-size:13px;font-weight:700;margin:0 0 4px;">Step 2 &mdash; Start a Contract</p>
        <p style="color:#4a5d54;font-size:13px;line-height:1.5;margin:0;">Agree on terms, fund the escrow, and track every step from dispatch to payout.</p>
      </td></tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
      <tr><td style="background:#f0f5f3;border-radius:10px;padding:16px 18px;border-left:3px solid #d97706;">
        <p style="color:#d97706;font-size:13px;font-weight:700;margin:0 0 4px;">Step 3 &mdash; Build Your Credit Score</p>
        <p style="color:#4a5d54;font-size:13px;line-height:1.5;margin:0;">Every completed contract increases your reputation. Start at 50, grow to 100.</p>
      </td></tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#fffbeb;border:1px solid #fef3c7;border-radius:10px;margin-bottom:20px;">
      <tr><td style="padding:14px 18px;">
        <p style="color:#92400e;font-size:12px;font-weight:600;margin:0;line-height:1.5;">No listing fees. No subscriptions. Just a 5% facilitation fee when a contract successfully clears.</p>
      </td></tr>
    </table>
    <p style="color:#7a8c83;font-size:12px;line-height:1.6;margin:0;">Your username is <strong style="color:#4a5d54;">@${username}</strong>. Use it or your email to log in.</p>`;

  return {
    subject: "Welcome to VeloGrow — Your Account is Ready",
    html: emailLayout({
      preheader: `Welcome to VeloGrow, ${displayName}. Your account is ready.`,
      heading: `Welcome, ${displayName}.`,
      bodyHtml,
      actionLabel: "Go to Dashboard",
      actionLink: `${SITE_URL}/dashboard`,
    }),
    notifTitle: "Welcome to VeloGrow!",
    notifBody: `Hi ${displayName}, your ${entityLabel} ${roleLabel} account is ready. Start by exploring the Nexus Hub or posting your first listing.`,
  };
}

function buildContractCreated(d: TemplateData) {
  const title = (d.title as string) || "your contract";
  const commodityType = (d.commodityType as string) || "";
  const grade = (d.grade as string) || "";
  const quantity = (d.quantity as string) || "";
  const unit = (d.unit as string) || "";
  const totalAmount = (d.totalAmount as string) || "";
  const isSeller = (d.isSeller as boolean) || false;
  const dashboardLink = (d.dashboardLink as string) || `${SITE_URL}/dashboard/contracts`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">A new contract <strong>${title}</strong> has been created for you on VeloGrow.</p>
    <p style="margin:0 0 16px;">Commodity: ${commodityType} (Grade ${grade})<br>Quantity: ${quantity} ${unit}<br>Total amount: ₦${totalAmount}</p>
    <p style="margin:0;">${isSeller ? "Wait for the buyer to fund the escrow before dispatching." : "Please review the contract and fund the escrow to proceed."}</p>`;

  return {
    subject: "New contract created on VeloGrow",
    html: emailLayout({
      preheader: `New contract: ${title} — ${commodityType}, ${quantity} ${unit}`,
      heading: "New Contract Created",
      bodyHtml,
      actionLabel: "Go to Contracts",
      actionLink: dashboardLink,
    }),
    notifTitle: "New contract created",
    notifBody: `A new contract "${title}" has been created for you. Review and ${isSeller ? "wait for the buyer to fund" : "fund the escrow"} to proceed.`,
  };
}

function buildContractFunded(d: TemplateData) {
  const title = (d.title as string) || "your contract";
  const totalAmount = (d.totalAmount as string) || "";
  const dashboardLink = (d.dashboardLink as string) || `${SITE_URL}/dashboard/contracts`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">The escrow for your contract <strong>${title}</strong> has been funded by the buyer.</p>
    <p style="margin:0;">The full amount of <strong>₦${totalAmount}</strong> is now held securely. You can proceed to dispatch the goods.</p>`;

  return {
    subject: "Escrow funded — ready to dispatch",
    html: emailLayout({
      preheader: `Escrow funded for ${title}. ₦${totalAmount} is now held securely.`,
      heading: "Escrow Funded",
      bodyHtml,
      actionLabel: "Go to Contracts",
      actionLink: dashboardLink,
    }),
    notifTitle: "Escrow funded",
    notifBody: `The buyer has funded the escrow for "${title}". You can now dispatch the goods.`,
  };
}

function buildContractDispatched(d: TemplateData) {
  const title = (d.title as string) || "your contract";
  const dashboardLink = (d.dashboardLink as string) || `${SITE_URL}/dashboard/contracts`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">The seller has dispatched the goods for your contract <strong>${title}</strong>.</p>
    <p style="margin:0;">You'll be notified when delivery proof is uploaded and the inspection window begins.</p>`;

  return {
    subject: "Goods dispatched for your contract",
    html: emailLayout({
      preheader: `Goods dispatched for ${title}. You'll be notified at delivery.`,
      heading: "Goods Dispatched",
      bodyHtml,
      actionLabel: "Go to Contracts",
      actionLink: dashboardLink,
    }),
    notifTitle: "Goods dispatched",
    notifBody: `The seller has dispatched the goods for "${title}".`,
  };
}

function buildContractInspection(d: TemplateData) {
  const title = (d.title as string) || "your contract";
  const hours = (d.hours as string) || "48";
  const dashboardLink = (d.dashboardLink as string) || `${SITE_URL}/dashboard/contracts`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">The seller has uploaded delivery proof for <strong>${title}</strong>.</p>
    <p style="margin:0;">You now have <strong>${hours} hours</strong> to inspect the goods and approve or dispute. If you don't take action, funds will auto-clear to the seller.</p>`;

  return {
    subject: `Inspection window open — ${hours}h remaining`,
    html: emailLayout({
      preheader: `Inspection window open for ${title}. ${hours} hours remaining.`,
      heading: "Inspection Window Open",
      bodyHtml,
      actionLabel: "Review Delivery",
      actionLink: dashboardLink,
    }),
    notifTitle: "Delivery proof uploaded — inspection window open",
    notifBody: `The seller has uploaded delivery proof for "${title}". You have ${hours} hours to inspect and approve or dispute.`,
  };
}

function buildContractCleared(d: TemplateData) {
  const title = (d.title as string) || "your contract";
  const totalAmount = (d.totalAmount as string) || "";
  const fee = (d.fee as string) || "";
  const released = (d.released as string) || "";
  const isSeller = (d.isSeller as boolean) || false;
  const dashboardLink = (d.dashboardLink as string) || `${SITE_URL}/dashboard/contracts`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">Your contract <strong>${title}</strong> has been cleared.</p>
    <p style="margin:0 0 16px;">The 5% facilitation fee has been deducted and funds have been released${isSeller ? " to you" : " to the seller"}.</p>
    <p style="margin:0;">Contract amount: ₦${totalAmount}<br>Facilitation fee: ₦${fee}<br>Released: ₦${released}</p>`;

  return {
    subject: "Contract cleared — funds released",
    html: emailLayout({
      preheader: `Contract ${title} cleared. ₦${released} released.`,
      heading: "Contract Cleared",
      bodyHtml,
      actionLabel: "Go to Dashboard",
      actionLink: dashboardLink,
    }),
    notifTitle: "Contract cleared — funds released",
    notifBody: `Contract "${title}" has been cleared. ₦${released} has been released${isSeller ? " to you" : " to the seller"} after the 5% facilitation fee.`,
  };
}

function buildContractDisputed(d: TemplateData) {
  const title = (d.title as string) || "your contract";
  const isSeller = (d.isSeller as boolean) || false;
  const dashboardLink = (d.dashboardLink as string) || `${SITE_URL}/dashboard/contracts`;

  const bodyHtml = `
    <p style="margin:0 0 16px;">A dispute has been opened for the contract <strong>${title}</strong>.</p>
    <p style="margin:0;">${isSeller ? "You have <strong>48 hours</strong> to submit counter-evidence. After that, a human reviewer will assess both sides." : "The seller has been given 48 hours to submit counter-evidence. You will be notified when they respond."}</p>`;

  return {
    subject: "Dispute opened on your contract",
    html: emailLayout({
      preheader: `Dispute opened for ${title}. Action required.`,
      heading: "Dispute Opened",
      bodyHtml,
      actionLabel: "Go to Contracts",
      actionLink: dashboardLink,
    }),
    notifTitle: "Dispute opened",
    notifBody: `A dispute has been opened for "${title}". ${isSeller ? "You have 48 hours to submit counter-evidence." : "The seller has 48 hours to respond."}`,
  };
}

function buildGeneral(d: TemplateData) {
  const title = (d.title as string) || "VeloGrow Notification";
  const message = (d.message as string) || "";
  const actionLabel = (d.actionLabel as string) || undefined;
  const rawLink = (d.actionLink as string) || undefined;
  // create-support-ticket and others sometimes pass a relative path like "/dashboard/x" —
  // that's meaningless inside an email with no page to resolve it against, so prepend the real site.
  const actionLink = rawLink ? (rawLink.startsWith("http") ? rawLink : `${SITE_URL}${rawLink}`) : undefined;

  return {
    subject: title,
    html: emailLayout({
      preheader: message.replace(/<[^>]*>/g, "").substring(0, 120),
      heading: title,
      bodyHtml: `<p style="margin:0;">${message}</p>`,
      actionLabel,
      actionLink,
    }),
    notifTitle: title,
    notifBody: message.replace(/<[^>]*>/g, "").substring(0, 200),
  };
}

// ─── Main handler ───────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { template, to, userId, data } = body;

    if (!template) {
      return new Response(JSON.stringify({ error: "Missing template" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const built = buildTemplate(template, data || {});

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    let emailSent = false;
    const tp = getTransporter();

    if (tp && to) {
      try {
        await tp.sendMail({
          from: `"${SENDER_NAME}" <${getSenderAddress()}>`,
          to,
          subject: built.subject,
          html: built.html,
        });
        emailSent = true;
        console.log(`Email sent (${template}) via SMTP`);
      } catch (err) {
        console.error(`SMTP send failed (${template}):`, err);
      }
    } else {
      console.warn(`SMTP not configured — ${template} stored as in-app notification only`);
    }

    // Always store as in-app notification
    if (userId) {
      await supabase.from("notifications").insert({
        user_id: userId,
        type: template,
        title: built.notifTitle,
        body: built.notifBody,
        link: (data?.link as string) || "/dashboard",
        read: false,
      });
    }

    return new Response(JSON.stringify({
      success: true,
      emailSent,
      message: emailSent ? `Email sent via SMTP (${template})` : `Stored as in-app notification (${template})`,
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
