-- Add policy to allow viewing profiles that are linked to hosts
-- This enables the hosts join with profiles to work for public queries
CREATE POLICY "Anyone can view host profiles"
ON public.profiles
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.hosts 
    WHERE hosts.profile_id = profiles.id 
    AND hosts.status = 'active'
  )
);