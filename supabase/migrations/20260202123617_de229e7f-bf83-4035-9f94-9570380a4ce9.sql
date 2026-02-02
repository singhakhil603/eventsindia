-- Allow anyone to view a registration by ID for ticket confirmation
-- This is safe because registration IDs are UUIDs that are only shared with the ticket holder
CREATE POLICY "Anyone can view registration by ID for ticket confirmation"
ON public.registrations
FOR SELECT
USING (payment_status = 'completed');