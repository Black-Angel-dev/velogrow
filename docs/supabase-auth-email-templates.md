# Supabase Auth Email Templates — VeloGrow, OTP edition

Paste these into your Supabase dashboard:
**Authentication → Email Templates**

These replace the old link-based templates with a 6-digit code (`{{ .Token }}`),
to match the app's new code-entry screens. Only **Confirm Signup** and
**Reset Password** are wired into VeloGrow's UI today (AuthPage.tsx) — the
other four (Magic Link, Change Email, Invite User, Reauthentication) are
redesigned for consistency and ready to go, but nothing in the app currently
triggers them. The custom referral-invite links (Team page) are separate
from all of this and intentionally stay link-based — you're meant to forward
those to someone else, not type a code yourself.

Supabase's Go template variables available to any of these:
- `{{ .Token }}` — the 6-digit OTP code (what these templates show)
- `{{ .Email }}` — the recipient's email
- `{{ .ConfirmationURL }}` — the old-style link, still generated even though
  these templates no longer display it — harmless to ignore
- `{{ .SiteURL }}` / `{{ .RedirectTo }}` — available if you ever want them back

---

## 1. Confirm Signup

```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f5;padding:32px 16px;">
<tr><td align="center">
<table width="440" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.06);">
<tr><td style="background:linear-gradient(135deg,#047857 0%,#0f766e 100%);padding:22px 32px;text-align:center;">
<table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="width:32px;height:32px;background:#ffffff;border-radius:8px;text-align:center;vertical-align:middle;line-height:32px;"><span style="font-size:16px;font-weight:800;color:#047857;">V</span></td></tr></table>
<h1 style="color:#ffffff;font-size:15px;font-weight:800;margin:9px 0 2px;letter-spacing:-0.2px;">VeloGrow</h1>
<p style="color:#a7f3d0;font-size:9.5px;margin:0;font-weight:600;letter-spacing:0.4px;">ESCROW-PROTECTED AGRICULTURAL TRADE</p>
</td></tr>
<tr><td style="padding:30px 32px 28px;">
<h2 style="color:#0c1a14;font-size:17px;font-weight:800;margin:0 0 8px;letter-spacing:-0.2px;">Confirm your email</h2>
<p style="color:#5a6d64;font-size:13px;line-height:1.6;margin:0 0 22px;">Welcome to VeloGrow! Enter this code in the app to activate your account.</p>
<table cellpadding="0" cellspacing="0" style="margin:0 auto 6px;"><tr><td style="background:#f0f5f3;border:1.5px solid #cfe3da;border-radius:12px;padding:16px 28px;">
<span style="font-family:'SF Mono',Consolas,'Courier New',monospace;font-size:30px;font-weight:800;letter-spacing:9px;color:#047857;">{{ .Token }}</span>
</td></tr></table>
<p style="color:#9aac9f;font-size:10.5px;text-align:center;margin:10px 0 0;">Expires in 10 minutes &middot; one-time use</p>
<p style="color:#8a9c91;font-size:11.5px;line-height:1.6;margin:22px 0 0;">If you didn't create an account, you can safely ignore this email.</p>
</td></tr>
<tr><td style="background:#f7faf8;padding:16px 32px;border-top:1px solid #e5ece8;">
<p style="color:#9aac9f;font-size:10px;text-align:center;margin:0;line-height:1.6;">
<strong style="color:#5a6d64;">VeloGrow</strong> &middot; B2B Agricultural Supply Chain Platform<br>
You're receiving this because you signed up with {{ .Email }}.</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>
```

---

## 2. Magic Link (sign-in code)

```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f5;padding:32px 16px;">
<tr><td align="center">
<table width="440" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.06);">
<tr><td style="background:linear-gradient(135deg,#047857 0%,#0f766e 100%);padding:22px 32px;text-align:center;">
<table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="width:32px;height:32px;background:#ffffff;border-radius:8px;text-align:center;vertical-align:middle;line-height:32px;"><span style="font-size:16px;font-weight:800;color:#047857;">V</span></td></tr></table>
<h1 style="color:#ffffff;font-size:15px;font-weight:800;margin:9px 0 2px;letter-spacing:-0.2px;">VeloGrow</h1>
<p style="color:#a7f3d0;font-size:9.5px;margin:0;font-weight:600;letter-spacing:0.4px;">ESCROW-PROTECTED AGRICULTURAL TRADE</p>
</td></tr>
<tr><td style="padding:30px 32px 28px;">
<h2 style="color:#0c1a14;font-size:17px;font-weight:800;margin:0 0 8px;letter-spacing:-0.2px;">Your sign-in code</h2>
<p style="color:#5a6d64;font-size:13px;line-height:1.6;margin:0 0 22px;">Enter this code to securely sign in to your VeloGrow account.</p>
<table cellpadding="0" cellspacing="0" style="margin:0 auto 6px;"><tr><td style="background:#f0f5f3;border:1.5px solid #cfe3da;border-radius:12px;padding:16px 28px;">
<span style="font-family:'SF Mono',Consolas,'Courier New',monospace;font-size:30px;font-weight:800;letter-spacing:9px;color:#047857;">{{ .Token }}</span>
</td></tr></table>
<p style="color:#9aac9f;font-size:10.5px;text-align:center;margin:10px 0 0;">Expires in 10 minutes &middot; one-time use</p>
<p style="color:#8a9c91;font-size:11.5px;line-height:1.6;margin:22px 0 0;">If you didn't request this, you can safely ignore this email.</p>
</td></tr>
<tr><td style="background:#f7faf8;padding:16px 32px;border-top:1px solid #e5ece8;">
<p style="color:#9aac9f;font-size:10px;text-align:center;margin:0;line-height:1.6;">
<strong style="color:#5a6d64;">VeloGrow</strong> &middot; B2B Agricultural Supply Chain Platform<br>
You're receiving this because a sign-in was requested for {{ .Email }}.</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>
```

---

## 3. Reset Password

```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f5;padding:32px 16px;">
<tr><td align="center">
<table width="440" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.06);">
<tr><td style="background:linear-gradient(135deg,#047857 0%,#0f766e 100%);padding:22px 32px;text-align:center;">
<table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="width:32px;height:32px;background:#ffffff;border-radius:8px;text-align:center;vertical-align:middle;line-height:32px;"><span style="font-size:16px;font-weight:800;color:#047857;">V</span></td></tr></table>
<h1 style="color:#ffffff;font-size:15px;font-weight:800;margin:9px 0 2px;letter-spacing:-0.2px;">VeloGrow</h1>
<p style="color:#a7f3d0;font-size:9.5px;margin:0;font-weight:600;letter-spacing:0.4px;">ESCROW-PROTECTED AGRICULTURAL TRADE</p>
</td></tr>
<tr><td style="padding:30px 32px 28px;">
<h2 style="color:#0c1a14;font-size:17px;font-weight:800;margin:0 0 8px;letter-spacing:-0.2px;">Reset your password</h2>
<p style="color:#5a6d64;font-size:13px;line-height:1.6;margin:0 0 22px;">We received a request to reset your VeloGrow password. Enter this code in the app, then choose a new password.</p>
<table cellpadding="0" cellspacing="0" style="margin:0 auto 6px;"><tr><td style="background:#f0f5f3;border:1.5px solid #cfe3da;border-radius:12px;padding:16px 28px;">
<span style="font-family:'SF Mono',Consolas,'Courier New',monospace;font-size:30px;font-weight:800;letter-spacing:9px;color:#047857;">{{ .Token }}</span>
</td></tr></table>
<p style="color:#9aac9f;font-size:10.5px;text-align:center;margin:10px 0 0;">Expires in 10 minutes &middot; one-time use</p>
<p style="color:#8a9c91;font-size:11.5px;line-height:1.6;margin:22px 0 0;">If you didn't request a password reset, you can safely ignore this email — your password won't change.</p>
</td></tr>
<tr><td style="background:#f7faf8;padding:16px 32px;border-top:1px solid #e5ece8;">
<p style="color:#9aac9f;font-size:10px;text-align:center;margin:0;line-height:1.6;">
<strong style="color:#5a6d64;">VeloGrow</strong> &middot; B2B Agricultural Supply Chain Platform<br>
You're receiving this because a password reset was requested for {{ .Email }}.</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>
```

---

## 4. Change Email Address

```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f5;padding:32px 16px;">
<tr><td align="center">
<table width="440" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.06);">
<tr><td style="background:linear-gradient(135deg,#047857 0%,#0f766e 100%);padding:22px 32px;text-align:center;">
<table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="width:32px;height:32px;background:#ffffff;border-radius:8px;text-align:center;vertical-align:middle;line-height:32px;"><span style="font-size:16px;font-weight:800;color:#047857;">V</span></td></tr></table>
<h1 style="color:#ffffff;font-size:15px;font-weight:800;margin:9px 0 2px;letter-spacing:-0.2px;">VeloGrow</h1>
<p style="color:#a7f3d0;font-size:9.5px;margin:0;font-weight:600;letter-spacing:0.4px;">ESCROW-PROTECTED AGRICULTURAL TRADE</p>
</td></tr>
<tr><td style="padding:30px 32px 28px;">
<h2 style="color:#0c1a14;font-size:17px;font-weight:800;margin:0 0 8px;letter-spacing:-0.2px;">Confirm your new email</h2>
<p style="color:#5a6d64;font-size:13px;line-height:1.6;margin:0 0 22px;">You're changing the email address on your VeloGrow account. Enter this code in the app to confirm the change.</p>
<table cellpadding="0" cellspacing="0" style="margin:0 auto 6px;"><tr><td style="background:#f0f5f3;border:1.5px solid #cfe3da;border-radius:12px;padding:16px 28px;">
<span style="font-family:'SF Mono',Consolas,'Courier New',monospace;font-size:30px;font-weight:800;letter-spacing:9px;color:#047857;">{{ .Token }}</span>
</td></tr></table>
<p style="color:#9aac9f;font-size:10.5px;text-align:center;margin:10px 0 0;">Expires in 10 minutes &middot; one-time use</p>
<p style="color:#8a9c91;font-size:11.5px;line-height:1.6;margin:22px 0 0;">If you didn't request this change, you can safely ignore this email.</p>
</td></tr>
<tr><td style="background:#f7faf8;padding:16px 32px;border-top:1px solid #e5ece8;">
<p style="color:#9aac9f;font-size:10px;text-align:center;margin:0;line-height:1.6;">
<strong style="color:#5a6d64;">VeloGrow</strong> &middot; B2B Agricultural Supply Chain Platform<br>
You're receiving this because an email change was requested.</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>
```

---

## 5. Invite User

```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f5;padding:32px 16px;">
<tr><td align="center">
<table width="440" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.06);">
<tr><td style="background:linear-gradient(135deg,#047857 0%,#0f766e 100%);padding:22px 32px;text-align:center;">
<table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="width:32px;height:32px;background:#ffffff;border-radius:8px;text-align:center;vertical-align:middle;line-height:32px;"><span style="font-size:16px;font-weight:800;color:#047857;">V</span></td></tr></table>
<h1 style="color:#ffffff;font-size:15px;font-weight:800;margin:9px 0 2px;letter-spacing:-0.2px;">VeloGrow</h1>
<p style="color:#a7f3d0;font-size:9.5px;margin:0;font-weight:600;letter-spacing:0.4px;">ESCROW-PROTECTED AGRICULTURAL TRADE</p>
</td></tr>
<tr><td style="padding:30px 32px 28px;">
<h2 style="color:#0c1a14;font-size:17px;font-weight:800;margin:0 0 8px;letter-spacing:-0.2px;">You're invited to VeloGrow</h2>
<p style="color:#5a6d64;font-size:13px;line-height:1.6;margin:0 0 22px;">You've been invited to join VeloGrow. Enter this code in the app to accept and set up your account.</p>
<table cellpadding="0" cellspacing="0" style="margin:0 auto 6px;"><tr><td style="background:#f0f5f3;border:1.5px solid #cfe3da;border-radius:12px;padding:16px 28px;">
<span style="font-family:'SF Mono',Consolas,'Courier New',monospace;font-size:30px;font-weight:800;letter-spacing:9px;color:#047857;">{{ .Token }}</span>
</td></tr></table>
<p style="color:#9aac9f;font-size:10.5px;text-align:center;margin:10px 0 0;">Expires in 10 minutes &middot; one-time use</p>
<p style="color:#8a9c91;font-size:11.5px;line-height:1.6;margin:22px 0 0;">This invitation was sent to {{ .Email }}. If you weren't expecting it, you can safely ignore this email.</p>
</td></tr>
<tr><td style="background:#f7faf8;padding:16px 32px;border-top:1px solid #e5ece8;">
<p style="color:#9aac9f;font-size:10px;text-align:center;margin:0;line-height:1.6;">
<strong style="color:#5a6d64;">VeloGrow</strong> &middot; B2B Agricultural Supply Chain Platform<br>
You're receiving this because you were invited to join VeloGrow.</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>
```

---

## 6. Reauthentication (confirm it's you)

```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f6f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f5;padding:32px 16px;">
<tr><td align="center">
<table width="440" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.06);">
<tr><td style="background:linear-gradient(135deg,#047857 0%,#0f766e 100%);padding:22px 32px;text-align:center;">
<table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr><td style="width:32px;height:32px;background:#ffffff;border-radius:8px;text-align:center;vertical-align:middle;line-height:32px;"><span style="font-size:16px;font-weight:800;color:#047857;">V</span></td></tr></table>
<h1 style="color:#ffffff;font-size:15px;font-weight:800;margin:9px 0 2px;letter-spacing:-0.2px;">VeloGrow</h1>
<p style="color:#a7f3d0;font-size:9.5px;margin:0;font-weight:600;letter-spacing:0.4px;">ESCROW-PROTECTED AGRICULTURAL TRADE</p>
</td></tr>
<tr><td style="padding:30px 32px 28px;">
<h2 style="color:#0c1a14;font-size:17px;font-weight:800;margin:0 0 8px;letter-spacing:-0.2px;">Confirm it's you</h2>
<p style="color:#5a6d64;font-size:13px;line-height:1.6;margin:0 0 22px;">For your security, we need to verify it's really you before continuing. Enter this code in the app.</p>
<table cellpadding="0" cellspacing="0" style="margin:0 auto 6px;"><tr><td style="background:#f0f5f3;border:1.5px solid #cfe3da;border-radius:12px;padding:16px 28px;">
<span style="font-family:'SF Mono',Consolas,'Courier New',monospace;font-size:30px;font-weight:800;letter-spacing:9px;color:#047857;">{{ .Token }}</span>
</td></tr></table>
<p style="color:#9aac9f;font-size:10.5px;text-align:center;margin:10px 0 0;">Expires in 10 minutes &middot; one-time use</p>
<p style="color:#8a9c91;font-size:11.5px;line-height:1.6;margin:22px 0 0;">If you didn't trigger this, you can safely ignore this email and consider changing your password.</p>
</td></tr>
<tr><td style="background:#f7faf8;padding:16px 32px;border-top:1px solid #e5ece8;">
<p style="color:#9aac9f;font-size:10px;text-align:center;margin:0;line-height:1.6;">
<strong style="color:#5a6d64;">VeloGrow</strong> &middot; B2B Agricultural Supply Chain Platform<br>
You're receiving this because a security check was triggered on your account.</p>
</td></tr>
</table>
</td></tr>
</table>
</body></html>
```

---

## How to set up Brevo SMTP for Supabase Auth

In your Supabase dashboard:

1. Go to **Authentication → SMTP Settings**
2. Toggle **"Enable Custom SMTP"** ON
3. Fill in:

| Field | Value |
|---|---|
| Host | `smtp-relay.brevo.com` |
| Port | `587` |
| Port type | `STARTTLS` |
| Username | Your Brevo login email |
| Password | Your Brevo SMTP key (generate from Brevo → SMTP & API → SMTP Key) |
| Sender email | Your verified sender (e.g. `noreply@velogrow.com`) |
| Sender name | `VeloGrow` |
| Minimum interval | `0` (or whatever you prefer) |

4. Click **Save**
5. Click **Send test email** to verify it works

Then go to **Authentication → Email Templates**, open each of the 6 tabs
above, and paste the matching template in. Click **Save** on each one.

## One more setting to check

Supabase has a project-wide **"Enable email OTP"** style toggle in some
versions (older projects on link-only mode won't issue a usable `{{ .Token }}`
value). If codes arrive blank in testing: **Authentication → Providers →
Email** → make sure "Confirm email" is on and there's no "Secure email
change" setting forcing link-only. If you don't see any such toggle, you're
already on a version where both token and link are issued automatically and
you don't need to change anything there.
