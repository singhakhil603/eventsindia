-- Add guest checkout columns to registrations
ALTER TABLE public.registrations
ADD COLUMN guest_name TEXT,
ADD COLUMN guest_email TEXT,
ADD COLUMN guest_phone TEXT;

-- Make user_id nullable for guest registrations
ALTER TABLE public.registrations
ALTER COLUMN user_id DROP NOT NULL;

-- Add constraint: either user_id OR guest_email must be present
ALTER TABLE public.registrations
ADD CONSTRAINT registrations_user_or_guest_check 
CHECK (user_id IS NOT NULL OR guest_email IS NOT NULL);

-- Create index for guest email lookups
CREATE INDEX idx_registrations_guest_email ON public.registrations(guest_email) WHERE guest_email IS NOT NULL;

-- Update RLS policy to allow service role to insert guest registrations
DROP POLICY IF EXISTS "Service role can manage all registrations" ON public.registrations;
CREATE POLICY "Service role can manage all registrations" 
ON public.registrations 
FOR ALL 
TO service_role 
USING (true) 
WITH CHECK (true);