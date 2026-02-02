-- Create RPC function to fetch registrations for a specific event (for admin dashboard)
CREATE OR REPLACE FUNCTION get_event_registrations(event_uuid uuid)
RETURNS TABLE (
  id uuid,
  created_at timestamptz,
  checked_in boolean,
  checked_in_at timestamptz,
  payment_status text,
  qr_code text,
  user_id uuid,
  ticket_id uuid,
  guest_name text,
  guest_email text,
  guest_phone text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT 
    r.id,
    r.created_at,
    r.checked_in,
    r.checked_in_at,
    r.payment_status::text,
    r.qr_code,
    r.user_id,
    r.ticket_id,
    r.guest_name,
    r.guest_email,
    r.guest_phone
  FROM public.registrations r
  WHERE r.event_id = event_uuid
  ORDER BY r.created_at DESC;
$$;

-- Create RPC function to get payments for registrations
CREATE OR REPLACE FUNCTION get_registration_payments(registration_ids uuid[])
RETURNS TABLE (
  registration_id uuid,
  amount numeric,
  status text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT 
    p.registration_id,
    p.amount,
    p.status::text
  FROM public.payments p
  WHERE p.registration_id = ANY(registration_ids);
$$;