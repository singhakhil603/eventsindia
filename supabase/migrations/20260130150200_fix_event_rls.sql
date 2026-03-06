-- Drop old restrictive policies that rely on auth.uid()
DROP POLICY IF EXISTS "Authenticated users can create events" ON public.events;
DROP POLICY IF EXISTS "Hosts can update own events" ON public.events;
DROP POLICY IF EXISTS "Hosts can delete own events" ON public.events;
DROP POLICY IF EXISTS "Anyone can view published events" ON public.events;
DROP POLICY IF EXISTS "Admins can view all events via JWT" ON public.events;
DROP POLICY IF EXISTS "Hosts can view own events via JWT" ON public.events;

-- SELECT Policies
CREATE POLICY "Public can view published events" ON public.events
  FOR SELECT USING (status = 'published');

CREATE POLICY "Admins can view all events" ON public.events
  FOR SELECT USING (auth.jwt() ->> 'app_role' = 'admin');

CREATE POLICY "Hosts can view own events" ON public.events
  FOR SELECT USING (
    auth.jwt() ->> 'app_role' = 'host' AND 
    (host_id = (auth.jwt() ->> 'sub')::uuid OR host_ref = (auth.jwt() ->> 'sub')::uuid)
  );

-- INSERT Policies
CREATE POLICY "Admins can create events" ON public.events
  FOR INSERT WITH CHECK (auth.jwt() ->> 'app_role' = 'admin');

CREATE POLICY "Hosts can create own events" ON public.events
  FOR INSERT WITH CHECK (
    auth.jwt() ->> 'app_role' = 'host' AND 
    (host_id = (auth.jwt() ->> 'sub')::uuid OR host_ref = (auth.jwt() ->> 'sub')::uuid)
  );

-- UPDATE Policies
CREATE POLICY "Admins can update all events" ON public.events
  FOR UPDATE USING (auth.jwt() ->> 'app_role' = 'admin');

CREATE POLICY "Hosts can update own events" ON public.events
  FOR UPDATE USING (
    auth.jwt() ->> 'app_role' = 'host' AND 
    (host_id = (auth.jwt() ->> 'sub')::uuid OR host_ref = (auth.jwt() ->> 'sub')::uuid)
  );

-- DELETE Policies
CREATE POLICY "Admins can delete all events" ON public.events
  FOR DELETE USING (auth.jwt() ->> 'app_role' = 'admin');

CREATE POLICY "Hosts can delete own events" ON public.events
  FOR DELETE USING (
    auth.jwt() ->> 'app_role' = 'host' AND 
    (host_id = (auth.jwt() ->> 'sub')::uuid OR host_ref = (auth.jwt() ->> 'sub')::uuid)
  );
