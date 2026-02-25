-- Create RPC function to securely update host password, bypassing RLS
CREATE OR REPLACE FUNCTION public.admin_update_host_password(
  host_uuid uuid,
  new_password text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Update the password securely (already hashed by the edge function before calling,
  -- or we hash it here. Since the TS code hashes it using a specific salt, we can just 
  -- accept the hash and update. The TS code passes the hashed version).
  UPDATE public.hosts
  SET password = new_password,
      updated_at = NOW()
  WHERE id = host_uuid;

  RETURN FOUND;
END;
$$;
