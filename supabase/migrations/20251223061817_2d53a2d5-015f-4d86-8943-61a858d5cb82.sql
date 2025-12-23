-- Create function to increment ticket sold_count
CREATE OR REPLACE FUNCTION public.increment_ticket_sold_count(ticket_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE tickets 
    SET sold_count = sold_count + 1 
    WHERE id = ticket_uuid;
END;
$$;

-- Grant execute permission to service role (for edge functions)
GRANT EXECUTE ON FUNCTION public.increment_ticket_sold_count(UUID) TO service_role;

-- Add INSERT policy for payments table (needed for edge functions using service role)
CREATE POLICY "Service role can insert payments"
ON public.payments
FOR INSERT
TO service_role
WITH CHECK (true);

-- Add UPDATE policy for payments table
CREATE POLICY "Service role can update payments"
ON public.payments
FOR UPDATE
TO service_role
USING (true);

-- Add INSERT policy for registrations from authenticated or service role
CREATE POLICY "Service role can insert registrations"
ON public.registrations
FOR INSERT
TO service_role
WITH CHECK (true);

-- Add UPDATE policy for registrations from service role
CREATE POLICY "Service role can update registrations"
ON public.registrations
FOR UPDATE
TO service_role
USING (true);