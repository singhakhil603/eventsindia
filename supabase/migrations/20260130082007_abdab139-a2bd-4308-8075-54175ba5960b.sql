-- Drop the existing overly permissive policy
DROP POLICY IF EXISTS "Service role can manage host passwords" ON public.host_passwords;

-- Create a restrictive policy that only allows service role access
-- Since RLS is enabled and there are no permissive policies for anon/authenticated roles,
-- only the service role (which bypasses RLS) can access this table
-- We explicitly add a policy that denies all access to non-service roles
CREATE POLICY "Deny all access except service role"
  ON public.host_passwords
  FOR ALL
  TO authenticated, anon
  USING (false)
  WITH CHECK (false);

-- Add a function to hash passwords for future use
CREATE OR REPLACE FUNCTION public.hash_password(plain_password text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN encode(digest(plain_password || 'eventplatform_salt_2024', 'sha256'), 'hex');
END;
$$;

-- Add a function to verify passwords (for use in edge functions)
CREATE OR REPLACE FUNCTION public.verify_host_password(input_password text)
RETURNS TABLE(host_id uuid, hosts_id uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- First try to match hashed passwords
  RETURN QUERY
  SELECT hp.host_id, hp.hosts_id
  FROM public.host_passwords hp
  WHERE hp.password = encode(digest(input_password || 'eventplatform_salt_2024', 'sha256'), 'hex');
  
  -- If no match with hash, try plain text (for migration period)
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT hp.host_id, hp.hosts_id
    FROM public.host_passwords hp
    WHERE hp.password = input_password;
  END IF;
END;
$$;