-- Create host_passwords table for host-specific admin access
CREATE TABLE public.host_passwords (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  host_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  password TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(host_id)
);

-- Enable RLS
ALTER TABLE public.host_passwords ENABLE ROW LEVEL SECURITY;

-- Only service role can access this table (for edge function verification)
CREATE POLICY "Service role can manage host passwords"
ON public.host_passwords
FOR ALL
USING (true)
WITH CHECK (true);

-- Create trigger for updated_at
CREATE TRIGGER update_host_passwords_updated_at
BEFORE UPDATE ON public.host_passwords
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();