-- Create enum types
CREATE TYPE public.event_type AS ENUM ('single', 'recurring', 'subscription');
CREATE TYPE public.location_type AS ENUM ('physical', 'virtual', 'hybrid');
CREATE TYPE public.event_status AS ENUM ('draft', 'published', 'cancelled');
CREATE TYPE public.ticket_type AS ENUM ('free', 'paid');
CREATE TYPE public.payment_status AS ENUM ('pending', 'completed', 'failed');
CREATE TYPE public.payment_state AS ENUM ('created', 'captured', 'failed');
CREATE TYPE public.billing_cycle AS ENUM ('monthly', 'quarterly', 'yearly');
CREATE TYPE public.subscription_status AS ENUM ('active', 'paused', 'cancelled', 'expired');
CREATE TYPE public.recurring_frequency AS ENUM ('daily', 'weekly', 'monthly');

-- Create profiles table for user data
CREATE TABLE public.profiles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    email TEXT,
    name TEXT,
    phone TEXT,
    avatar_url TEXT,
    bio TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create events table
CREATE TABLE public.events (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    host_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    event_type public.event_type NOT NULL DEFAULT 'single',
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE,
    location TEXT,
    location_type public.location_type NOT NULL DEFAULT 'physical',
    meeting_link TEXT,
    banner_url TEXT,
    category TEXT,
    status public.event_status NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create recurring_patterns table
CREATE TABLE public.recurring_patterns (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
    frequency public.recurring_frequency NOT NULL DEFAULT 'weekly',
    interval_count INTEGER NOT NULL DEFAULT 1,
    end_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create subscriptions table (for subscription-based events)
CREATE TABLE public.subscriptions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    billing_cycle public.billing_cycle NOT NULL DEFAULT 'monthly',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create tickets table
CREATE TABLE public.tickets (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    ticket_type public.ticket_type NOT NULL DEFAULT 'free',
    price DECIMAL(10, 2) NOT NULL DEFAULT 0,
    quantity INTEGER,
    sold_count INTEGER NOT NULL DEFAULT 0,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create registrations table
CREATE TABLE public.registrations (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    ticket_id UUID REFERENCES public.tickets(id) ON DELETE SET NULL,
    qr_code TEXT UNIQUE NOT NULL,
    payment_status public.payment_status NOT NULL DEFAULT 'pending',
    checked_in BOOLEAN NOT NULL DEFAULT false,
    checked_in_at TIMESTAMP WITH TIME ZONE,
    registration_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create payments table
CREATE TABLE public.payments (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    registration_id UUID REFERENCES public.registrations(id) ON DELETE CASCADE NOT NULL,
    razorpay_order_id TEXT,
    razorpay_payment_id TEXT,
    amount DECIMAL(10, 2) NOT NULL,
    status public.payment_state NOT NULL DEFAULT 'created',
    payment_method TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_subscriptions table
CREATE TABLE public.user_subscriptions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE CASCADE NOT NULL,
    razorpay_subscription_id TEXT,
    status public.subscription_status NOT NULL DEFAULT 'active',
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    auto_renew BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- Events policies
CREATE POLICY "Anyone can view published events" ON public.events FOR SELECT USING (status = 'published' OR auth.uid() = (SELECT user_id FROM public.profiles WHERE id = host_id));
CREATE POLICY "Authenticated users can create events" ON public.events FOR INSERT WITH CHECK (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = host_id));
CREATE POLICY "Hosts can update own events" ON public.events FOR UPDATE USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = host_id));
CREATE POLICY "Hosts can delete own events" ON public.events FOR DELETE USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = host_id));

-- Recurring patterns policies
CREATE POLICY "Anyone can view recurring patterns for published events" ON public.recurring_patterns FOR SELECT USING (EXISTS (SELECT 1 FROM public.events WHERE id = event_id AND status = 'published'));
CREATE POLICY "Hosts can manage recurring patterns" ON public.recurring_patterns FOR ALL USING (EXISTS (SELECT 1 FROM public.events e JOIN public.profiles p ON e.host_id = p.id WHERE e.id = event_id AND p.user_id = auth.uid()));

-- Subscriptions policies
CREATE POLICY "Anyone can view subscriptions for published events" ON public.subscriptions FOR SELECT USING (EXISTS (SELECT 1 FROM public.events WHERE id = event_id AND status = 'published'));
CREATE POLICY "Hosts can manage subscriptions" ON public.subscriptions FOR ALL USING (EXISTS (SELECT 1 FROM public.events e JOIN public.profiles p ON e.host_id = p.id WHERE e.id = event_id AND p.user_id = auth.uid()));

-- Tickets policies
CREATE POLICY "Anyone can view tickets for published events" ON public.tickets FOR SELECT USING (EXISTS (SELECT 1 FROM public.events WHERE id = event_id AND status = 'published'));
CREATE POLICY "Hosts can manage tickets" ON public.tickets FOR ALL USING (EXISTS (SELECT 1 FROM public.events e JOIN public.profiles p ON e.host_id = p.id WHERE e.id = event_id AND p.user_id = auth.uid()));

-- Registrations policies
CREATE POLICY "Users can view own registrations" ON public.registrations FOR SELECT USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));
CREATE POLICY "Hosts can view registrations for their events" ON public.registrations FOR SELECT USING (EXISTS (SELECT 1 FROM public.events e JOIN public.profiles p ON e.host_id = p.id WHERE e.id = event_id AND p.user_id = auth.uid()));
CREATE POLICY "Authenticated users can register for events" ON public.registrations FOR INSERT WITH CHECK (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));
CREATE POLICY "Users can update own registrations" ON public.registrations FOR UPDATE USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));
CREATE POLICY "Hosts can update registrations for check-in" ON public.registrations FOR UPDATE USING (EXISTS (SELECT 1 FROM public.events e JOIN public.profiles p ON e.host_id = p.id WHERE e.id = event_id AND p.user_id = auth.uid()));

-- Payments policies
CREATE POLICY "Users can view own payments" ON public.payments FOR SELECT USING (EXISTS (SELECT 1 FROM public.registrations r JOIN public.profiles p ON r.user_id = p.id WHERE r.id = registration_id AND p.user_id = auth.uid()));
CREATE POLICY "Hosts can view payments for their events" ON public.payments FOR SELECT USING (EXISTS (SELECT 1 FROM public.registrations r JOIN public.events e ON r.event_id = e.id JOIN public.profiles p ON e.host_id = p.id WHERE r.id = registration_id AND p.user_id = auth.uid()));

-- User subscriptions policies
CREATE POLICY "Users can view own subscriptions" ON public.user_subscriptions FOR SELECT USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));
CREATE POLICY "Users can manage own subscriptions" ON public.user_subscriptions FOR ALL USING (auth.uid() = (SELECT user_id FROM public.profiles WHERE id = user_id));

-- Function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (user_id, email, name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data ->> 'name', NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1))
    );
    RETURN NEW;
END;
$$;

-- Trigger for automatic profile creation
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Add update triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();