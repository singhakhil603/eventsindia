-- Fix increment_ticket_sold_count to validate caller authorization
-- The function should only be callable when there's a valid completed registration

DROP FUNCTION IF EXISTS public.increment_ticket_sold_count(uuid);

CREATE OR REPLACE FUNCTION public.increment_ticket_sold_count(ticket_uuid uuid, registration_uuid uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  valid_registration boolean;
BEGIN
  -- Validate that a registration exists with this ticket_id and registration_id
  -- and that the payment_status is 'completed'
  SELECT EXISTS (
    SELECT 1 FROM registrations 
    WHERE id = registration_uuid 
    AND ticket_id = ticket_uuid 
    AND payment_status = 'completed'
  ) INTO valid_registration;
  
  IF NOT valid_registration THEN
    RAISE EXCEPTION 'Invalid registration or payment not completed';
  END IF;
  
  -- Only increment if validation passed
  UPDATE tickets 
  SET sold_count = sold_count + 1 
  WHERE id = ticket_uuid;
END;
$$;

-- Revoke execute from public/anon, only service_role should call this
REVOKE ALL ON FUNCTION public.increment_ticket_sold_count(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.increment_ticket_sold_count(uuid, uuid) FROM anon;
REVOKE ALL ON FUNCTION public.increment_ticket_sold_count(uuid, uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.increment_ticket_sold_count(uuid, uuid) TO service_role;