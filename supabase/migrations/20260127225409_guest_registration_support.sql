-- Migration: Add guest registration support
-- Makes user_id nullable and adds guest contact fields

-- Allow guest registrations by making user_id nullable
ALTER TABLE public.registrations 
  ALTER COLUMN user_id DROP NOT NULL;

-- Add guest contact fields
ALTER TABLE public.registrations
  ADD COLUMN IF NOT EXISTS guest_name TEXT,
  ADD COLUMN IF NOT EXISTS guest_email TEXT,
  ADD COLUMN IF NOT EXISTS guest_phone TEXT;

-- Add constraint: either user_id OR guest details must be provided
ALTER TABLE public.registrations
  DROP CONSTRAINT IF EXISTS guest_or_user_required;

ALTER TABLE public.registrations
  ADD CONSTRAINT guest_or_user_required 
  CHECK (
    user_id IS NOT NULL 
    OR (guest_name IS NOT NULL AND guest_email IS NOT NULL AND guest_phone IS NOT NULL)
  );

-- Create index for faster guest email lookups (for rate limiting)
CREATE INDEX IF NOT EXISTS idx_registrations_guest_email 
  ON public.registrations(guest_email) 
  WHERE guest_email IS NOT NULL;

-- Create index for event + guest_email combination (for limit checks)
CREATE INDEX IF NOT EXISTS idx_registrations_event_guest_email 
  ON public.registrations(event_id, guest_email) 
  WHERE guest_email IS NOT NULL;
