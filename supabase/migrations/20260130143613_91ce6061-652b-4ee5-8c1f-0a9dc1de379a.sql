-- Remove redundant columns from hosts table
-- Keep only: id, profile_id, password, status, created_at, updated_at
ALTER TABLE public.hosts DROP COLUMN IF EXISTS name;
ALTER TABLE public.hosts DROP COLUMN IF EXISTS email;
ALTER TABLE public.hosts DROP COLUMN IF EXISTS phone;
ALTER TABLE public.hosts DROP COLUMN IF EXISTS bio;
ALTER TABLE public.hosts DROP COLUMN IF EXISTS avatar_url;

-- Make profile_id required for all hosts going forward
-- First, delete any orphaned hosts without a profile_id
DELETE FROM public.hosts WHERE profile_id IS NULL;

-- Now make profile_id NOT NULL
ALTER TABLE public.hosts ALTER COLUMN profile_id SET NOT NULL;

-- Add unique constraint to prevent duplicate profile links
ALTER TABLE public.hosts ADD CONSTRAINT hosts_profile_id_unique UNIQUE (profile_id);

-- Update verify_host_password to join with profiles
CREATE OR REPLACE FUNCTION public.verify_host_password(input_password text)
RETURNS TABLE(host_id uuid, hosts_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Return profile_id and hosts.id when password matches (hashed)
  RETURN QUERY
  SELECT 
    h.profile_id as host_id,
    h.id as hosts_id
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