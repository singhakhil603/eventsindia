-- Create storage bucket for event banners
INSERT INTO storage.buckets (id, name, public)
VALUES ('event-banners', 'event-banners', true);

-- Allow anyone to view event banners (public bucket)
CREATE POLICY "Anyone can view event banners"
ON storage.objects
FOR SELECT
USING (bucket_id = 'event-banners');

-- Allow authenticated users to upload their own event banners
CREATE POLICY "Users can upload event banners"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'event-banners' 
  AND auth.uid() IS NOT NULL
);

-- Allow users to update their own uploads
CREATE POLICY "Users can update own event banners"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'event-banners' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own uploads
CREATE POLICY "Users can delete own event banners"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'event-banners' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);