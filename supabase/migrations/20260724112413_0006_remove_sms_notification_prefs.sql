-- Remove 'sms' from notification_prefs default and existing rows
ALTER TABLE public.profiles
  ALTER COLUMN notification_prefs SET DEFAULT '{"email": true, "marketing": false}'::jsonb;

-- Strip sms key from existing rows
UPDATE public.profiles
  SET notification_prefs = (notification_prefs - 'sms')
  WHERE notification_prefs ? 'sms';
