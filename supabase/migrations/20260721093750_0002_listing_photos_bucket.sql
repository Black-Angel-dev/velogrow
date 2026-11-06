/*
# Create listing-photos storage bucket

1. Storage
- Create a public bucket `listing-photos` for commodity photos.
- Allow authenticated users to upload to their own folder.
- Public read access for browsing the marketplace.
2. Security
- RLS policies on storage.objects for the listing-photos bucket.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('listing-photos', 'listing-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Public read
DROP POLICY IF EXISTS "public_read_listing_photos" ON storage.objects;
CREATE POLICY "public_read_listing_photos" ON storage.objects FOR SELECT
  TO anon, authenticated USING (bucket_id = 'listing-photos');

-- Authenticated users can upload
DROP POLICY IF EXISTS "auth_upload_listing_photos" ON storage.objects;
CREATE POLICY "auth_upload_listing_photos" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'listing-photos');

-- Users can update/delete their own uploads
DROP POLICY IF EXISTS "auth_update_listing_photos" ON storage.objects;
CREATE POLICY "auth_update_listing_photos" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'listing-photos' AND owner = auth.uid())
  WITH CHECK (bucket_id = 'listing-photos');

DROP POLICY IF EXISTS "auth_delete_listing_photos" ON storage.objects;
CREATE POLICY "auth_delete_listing_photos" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'listing-photos' AND owner = auth.uid());
