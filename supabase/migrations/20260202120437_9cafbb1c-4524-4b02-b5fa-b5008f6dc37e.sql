-- Create RPC function for admin dashboard stats
-- This aggregates event statistics securely using SECURITY DEFINER
CREATE OR REPLACE FUNCTION get_event_stats()
RETURNS TABLE (
  event_id uuid,
  total_registrations bigint,
  checked_in_count bigint,
  total_revenue numeric
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT 
    e.id as event_id,
    COUNT(DISTINCT CASE WHEN r.payment_status = 'completed' THEN r.id END) as total_registrations,
    COUNT(DISTINCT CASE WHEN r.payment_status = 'completed' AND r.checked_in = true THEN r.id END) as checked_in_count,
    COALESCE(SUM(CASE WHEN p.status = 'captured' THEN p.amount ELSE 0 END), 0) as total_revenue
  FROM public.events e
  LEFT JOIN public.registrations r ON r.event_id = e.id
  LEFT JOIN public.payments p ON p.registration_id = r.id
  GROUP BY e.id;
$$;