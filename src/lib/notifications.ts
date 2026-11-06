import { supabase } from '@/lib/supabase';

interface SendNotificationParams {
  userId: string;
  template: string;
  data: Record<string, unknown>;
  to?: string;
}

/**
 * Sends an email + in-app notification via the send-email edge function.
 * The edge function builds the HTML email from a branded template and stores
 * the in-app notification in the notifications table — all server-side.
 *
 * Available templates: welcome, contract_created, contract_funded,
 * contract_dispatched, contract_inspection, contract_cleared,
 * contract_disputed, general
 */
export async function sendNotification({
  userId,
  template,
  data,
  to,
}: SendNotificationParams) {
  // Fetch user's email + notification prefs if not provided
  let email = to;
  if (!email) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('email, notification_prefs')
      .eq('id', userId)
      .maybeSingle();

    if (!profile) return;

    const prefs = profile.notification_prefs || { email: true, marketing: false };
    if (!prefs.email) {
      // Still store in-app notification via edge function (no email)
    }
    email = profile.email;
  }

  try {
    const { error } = await supabase.functions.invoke('send-email', {
      body: { template, to: email, userId, data },
    });
    if (error) console.error('Failed to send notification:', error);
  } catch (err) {
    console.error('Failed to send notification:', err);
  }
}
