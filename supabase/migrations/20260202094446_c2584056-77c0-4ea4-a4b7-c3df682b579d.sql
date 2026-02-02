-- Add storage policy for admin uploads via service role
-- First, check if admin policy exists and drop it
DROP POLICY IF EXISTS "Admin can upload banners" ON storage.objects;
DROP POLICY IF EXISTS "Service role can manage banners" ON storage.objects;

-- Allow service role (edge functions) to upload banners
CREATE POLICY "Service role can manage banners"
ON storage.objects
FOR ALL
USING (bucket_id = 'event-banners')
WITH CHECK (bucket_id = 'event-banners');