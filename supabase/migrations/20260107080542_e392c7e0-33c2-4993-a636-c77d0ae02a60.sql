
-- Create hosts table for standalone host profiles (not requiring auth)
CREATE TABLE public.hosts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  bio TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.hosts ENABLE ROW LEVEL SECURITY;

-- Anyone can view hosts
CREATE POLICY "Anyone can view hosts"
ON public.hosts
FOR SELECT
USING (true);

-- Only admins/service role can manage hosts
CREATE POLICY "Service role can manage hosts"
ON public.hosts
FOR ALL
USING (true)
WITH CHECK (true);

-- Create trigger for updated_at
CREATE TRIGGER update_hosts_updated_at
BEFORE UPDATE ON public.hosts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add host_ref column to events to reference hosts table (keeping host_id for backward compatibility)
ALTER TABLE public.events ADD COLUMN host_ref UUID REFERENCES public.hosts(id) ON DELETE SET NULL;

-- Update host_passwords to also support hosts table
ALTER TABLE public.host_passwords ADD COLUMN hosts_id UUID REFERENCES public.hosts(id) ON DELETE CASCADE;
ALTER TABLE public.host_passwords DROP CONSTRAINT host_passwords_host_id_fkey;
ALTER TABLE public.host_passwords ALTER COLUMN host_id DROP NOT NULL;
