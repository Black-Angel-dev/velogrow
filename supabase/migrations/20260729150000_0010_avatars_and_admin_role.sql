/*
# Avatars bucket + Admin role

## Purpose
1. Create a public `avatars` storage bucket so users can upload a profile photo.
2. Extend `team_members.role` to allow 'admin' (manager-equivalent permissions),
   and let the cooperative owner change any member's role directly.

## Security
- Avatars bucket: authenticated users can only write inside their own
  `{auth.uid()}/...` folder; public read so avatars render anywhere.
- team_members role change: only the cooperative owner (org_id = auth.uid())
  may update a member's role — enforced by the existing owner-scoped RLS
  policy on team_members, which this migration does not need to touch since
  it already allows the owner to UPDATE rows in their org.
*/

-- ============================================================
-- 1. AVATARS BUCKET
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_avatars" ON storage.objects;
CREATE POLICY "public_read_avatars" ON storage.objects FOR SELECT
  TO anon, authenticated USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "auth_upload_own_avatar" ON storage.objects;
CREATE POLICY "auth_upload_own_avatar" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "auth_update_own_avatar" ON storage.objects;
CREATE POLICY "auth_update_own_avatar" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "auth_delete_own_avatar" ON storage.objects;
CREATE POLICY "auth_delete_own_avatar" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================================
-- 2. ADMIN ROLE for team_members
-- ============================================================
ALTER TABLE public.team_members DROP CONSTRAINT IF EXISTS team_members_role_check;
ALTER TABLE public.team_members ADD CONSTRAINT team_members_role_check
  CHECK (role IN ('manager', 'admin', 'support_officer', 'financial_auditor'));

-- ============================================================
-- 3. Let 'admin' team members see + approve payouts like 'manager'
-- ============================================================
DROP POLICY IF EXISTS "select_payout_requests" ON public.payout_requests;
CREATE POLICY "select_payout_requests" ON public.payout_requests FOR SELECT
  TO authenticated USING (
    seller_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.user_id = auth.uid()
      AND tm.organization_id = payout_requests.seller_id
      AND tm.role IN ('manager','admin','financial_auditor')
      AND tm.status = 'active'
    )
  );

DROP POLICY IF EXISTS "update_payout_requests" ON public.payout_requests;
CREATE POLICY "update_payout_requests" ON public.payout_requests FOR UPDATE
  TO authenticated USING (
    seller_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.user_id = auth.uid()
      AND tm.organization_id = payout_requests.seller_id
      AND tm.role IN ('manager','admin','financial_auditor')
      AND tm.status = 'active'
    )
  ) WITH CHECK (true);

-- ============================================================
-- 4. Allow 'admin' on the invite-link table too
-- ============================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'referral_invites' AND column_name = 'role'
  ) THEN
    ALTER TABLE public.referral_invites DROP CONSTRAINT IF EXISTS referral_invites_role_check;
    ALTER TABLE public.referral_invites ADD CONSTRAINT referral_invites_role_check
      CHECK (role IN ('manager', 'admin', 'support_officer', 'financial_auditor'));
  END IF;
END $$;
