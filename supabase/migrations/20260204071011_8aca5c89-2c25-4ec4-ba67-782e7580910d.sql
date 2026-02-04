-- Create a SECURITY DEFINER function to update check-in status
-- This allows hosts/admins to update check-in regardless of RLS
CREATE OR REPLACE FUNCTION public.update_registration_checkin(
  registration_uuid uuid,
  is_checked_in boolean,
  checkin_time timestamp with time zone DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.registrations
  SET 
    checked_in = is_checked_in,
    checked_in_at = checkin_time
  WHERE id = registration_uuid;
  
  RETURN FOUND;
END;
$$;