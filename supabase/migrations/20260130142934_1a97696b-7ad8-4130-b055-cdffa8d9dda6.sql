-- Add role column to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text DEFAULT 'user';

-- Add new columns to hosts table
ALTER TABLE public.hosts ADD COLUMN IF NOT EXISTS profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.hosts ADD COLUMN IF NOT EXISTS password text;
ALTER TABLE public.hosts ADD COLUMN IF NOT EXISTS status text DEFAULT 'active' CHECK (status IN ('active', 'inactive'));

-- Create index on hosts.profile_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_hosts_profile_id ON public.hosts(profile_id);
CREATE INDEX IF NOT EXISTS idx_hosts_status ON public.hosts(status);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- Migrate existing passwords from host_passwords to hosts table
-- Match by hosts_id (legacy standalone hosts) or by host_id -> profile -> hosts
UPDATE public.hosts h
SET password = hp.password
FROM public.host_passwords hp
WHERE hp.hosts_id = h.id
  AND h.password IS NULL;

-- Also try matching via profile_id path for user-based hosts
UPDATE public.hosts h
SET password = hp.password
FROM public.host_passwords hp
WHERE hp.host_id IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.profiles p 
    WHERE p.id = hp.host_id 
    AND p.email = h.email
  )
  AND h.password IS NULL;

-- Drop the host_passwords table (no longer needed)
DROP TABLE IF EXISTS public.host_passwords;

-- Update verify_host_password function to use hosts table directly
CREATE OR REPLACE FUNCTION public.verify_host_password(input_password text)
RETURNS TABLE(host_id uuid, hosts_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Return host id when password matches (hashed)
  RETURN QUERY
  SELECT 
    h.profile_id as host_id,  -- profile_id for user-based hosts
    h.id as hosts_id          -- hosts table id
  FROM public.hosts h
  WHERE h.password = encode(digest(input_password || 'eventplatform_salt_2024', 'sha256'), 'hex')
    AND h.status = 'active';
  
  -- Fallback: try plain text (for migration period)
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT 
      h.profile_id as host_id,
      h.id as hosts_id
    FROM public.hosts h
    WHERE h.password = input_password
      AND h.status = 'active';
  END IF;
END;
$function$;