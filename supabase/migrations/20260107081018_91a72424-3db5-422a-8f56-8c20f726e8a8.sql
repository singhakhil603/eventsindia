
-- Make host_id nullable since we're transitioning to host_ref
ALTER TABLE public.events ALTER COLUMN host_id DROP NOT NULL;
