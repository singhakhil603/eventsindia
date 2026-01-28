-- Add role to profiles if it doesn't exist
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user';

-- Create an index on role for faster lookups
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- RLS POLICY UPDATES FOR ADMIN ACCESS (via JWT claims)

-- Events: Admins see all, Hosts see their own
CREATE POLICY "Admins can view all events via JWT" ON public.events
  FOR SELECT USING (auth.jwt() ->> 'app_role' = 'admin');

CREATE POLICY "Hosts can view own events via JWT" ON public.events
  FOR SELECT USING (
    auth.jwt() ->> 'app_role' = 'host' AND 
    (host_id = (auth.jwt() ->> 'sub')::uuid OR host_ref = (auth.jwt() ->> 'sub')::uuid)
  );

-- Registrations: Admins can view all, Hosts view for their events
CREATE POLICY "Admins can view all registrations via JWT" ON public.registrations
  FOR SELECT USING (auth.jwt() ->> 'app_role' = 'admin');

CREATE POLICY "Hosts can view registrations for their events via JWT" ON public.registrations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.events e 
      WHERE e.id = event_id 
      AND (
        (auth.jwt() ->> 'app_role' = 'host' AND e.host_id = (auth.jwt() ->> 'sub')::uuid)
        OR
        (auth.jwt() ->> 'app_role' = 'host' AND e.host_ref = (auth.jwt() ->> 'sub')::uuid)
      )
    )
  );

-- Payments: Admins can view all, Hosts view for their events
CREATE POLICY "Admins can view all payments via JWT" ON public.payments
  FOR SELECT USING (auth.jwt() ->> 'app_role' = 'admin');

CREATE POLICY "Hosts can view payments for their events via JWT" ON public.payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.registrations r 
      JOIN public.events e ON r.event_id = e.id 
      WHERE r.id = registration_id 
      AND (
        (auth.jwt() ->> 'app_role' = 'host' AND e.host_id = (auth.jwt() ->> 'sub')::uuid)
        OR
        (auth.jwt() ->> 'app_role' = 'host' AND e.host_ref = (auth.jwt() ->> 'sub')::uuid)
      )
    )
  );
