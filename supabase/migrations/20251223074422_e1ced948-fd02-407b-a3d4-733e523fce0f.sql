-- Add policy to explicitly block anonymous access to profiles
CREATE POLICY "Block anonymous access to profiles" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Drop overly permissive user_subscriptions ALL policy and create specific ones
DROP POLICY IF EXISTS "Users can manage own subscriptions" ON public.user_subscriptions;

CREATE POLICY "Users can insert own subscriptions" 
ON public.user_subscriptions 
FOR INSERT 
WITH CHECK (user_id = public.get_own_profile_id());

CREATE POLICY "Users can update own subscriptions" 
ON public.user_subscriptions 
FOR UPDATE 
USING (user_id = public.get_own_profile_id());

-- No DELETE policy - subscriptions should be managed by service role only