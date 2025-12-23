-- Create security definer function to safely get user's own profile id
CREATE OR REPLACE FUNCTION public.get_own_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1
$$;

-- Create function to check if user owns a profile
CREATE OR REPLACE FUNCTION public.is_own_profile(profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = profile_id AND user_id = auth.uid()
  )
$$;

-- Fix profiles RLS: Users should only see their own full profile
-- Hosts need limited access to attendee info for their events
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Hosts can view attendee profiles for their events" 
ON public.profiles 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM registrations r
    JOIN events e ON r.event_id = e.id
    JOIN profiles host_profile ON e.host_id = host_profile.id
    WHERE r.user_id = profiles.id 
    AND host_profile.user_id = auth.uid()
  )
);

-- Fix registrations RLS: Correct the broken self-referencing policies
DROP POLICY IF EXISTS "Users can view own registrations" ON public.registrations;
DROP POLICY IF EXISTS "Users can update own registrations" ON public.registrations;
DROP POLICY IF EXISTS "Authenticated users can register for events" ON public.registrations;

CREATE POLICY "Users can view own registrations" 
ON public.registrations 
FOR SELECT 
USING (user_id = public.get_own_profile_id());

CREATE POLICY "Users can update own registrations" 
ON public.registrations 
FOR UPDATE 
USING (user_id = public.get_own_profile_id());

CREATE POLICY "Authenticated users can register for events" 
ON public.registrations 
FOR INSERT 
WITH CHECK (user_id = public.get_own_profile_id());

-- Fix user_subscriptions RLS: Correct the broken self-referencing policies
DROP POLICY IF EXISTS "Users can view own subscriptions" ON public.user_subscriptions;
DROP POLICY IF EXISTS "Users can manage own subscriptions" ON public.user_subscriptions;

CREATE POLICY "Users can view own subscriptions" 
ON public.user_subscriptions 
FOR SELECT 
USING (user_id = public.get_own_profile_id());

CREATE POLICY "Users can manage own subscriptions" 
ON public.user_subscriptions 
FOR ALL 
USING (user_id = public.get_own_profile_id());