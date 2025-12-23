-- Drop existing problematic policies
DROP POLICY IF EXISTS "Block anonymous access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Hosts can view attendee profiles for their events" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

-- Create simplified non-recursive policies
CREATE POLICY "Users can view own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create a security definer function to check if user is host of an event with a registration
CREATE OR REPLACE FUNCTION public.is_host_of_event_attendee(attendee_profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM registrations r
    JOIN events e ON r.event_id = e.id
    JOIN profiles host_profile ON e.host_id = host_profile.id
    WHERE r.user_id = attendee_profile_id
    AND host_profile.user_id = auth.uid()
  )
$$;

-- Policy for hosts to view attendee profiles (using the function to avoid recursion)
CREATE POLICY "Hosts can view attendee profiles" 
ON public.profiles 
FOR SELECT 
USING (public.is_host_of_event_attendee(id));