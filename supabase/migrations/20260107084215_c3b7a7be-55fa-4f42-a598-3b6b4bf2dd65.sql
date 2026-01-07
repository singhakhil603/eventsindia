-- Add remaining service role policies (some already exist, using IF NOT EXISTS pattern via DROP first)
DROP POLICY IF EXISTS "Service role can manage tickets" ON public.tickets;
CREATE POLICY "Service role can manage tickets" 
ON public.tickets FOR ALL 
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can manage recurring patterns" ON public.recurring_patterns;
CREATE POLICY "Service role can manage recurring patterns" 
ON public.recurring_patterns FOR ALL 
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can manage subscriptions" ON public.subscriptions;
CREATE POLICY "Service role can manage subscriptions" 
ON public.subscriptions FOR ALL 
USING (true) WITH CHECK (true);