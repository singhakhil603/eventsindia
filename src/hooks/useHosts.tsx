import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Host {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  bio: string | null;
  avatar_url: string | null;
}

export function useHosts() {
  return useQuery({
    queryKey: ["hosts"],
    queryFn: async (): Promise<Host[]> => {
      // Query profiles table where role='host' - this is the canonical source for hosts
      const { data, error } = await supabase
        .from("profiles")
        .select("id, name, email, phone, bio, avatar_url")
        .eq("role", "host")
        .order("name");

      if (error) throw error;
      return (data || []).map(p => ({
        id: p.id,
        name: p.name || "",
        email: p.email || "",
        phone: p.phone,
        bio: p.bio,
        avatar_url: p.avatar_url,
      }));
    },
  });
}

export function useHost(id: string) {
  return useQuery({
    queryKey: ["host", id],
    queryFn: async (): Promise<Host | null> => {
      // First try profiles table (canonical source)
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, name, email, phone, bio, avatar_url")
        .eq("id", id)
        .eq("role", "host")
        .maybeSingle();

      if (profileError) throw profileError;

      if (profile) {
        return {
          id: profile.id,
          name: profile.name || "",
          email: profile.email || "",
          phone: profile.phone,
          bio: profile.bio,
          avatar_url: profile.avatar_url,
        };
      }

      // Fallback to hosts table for legacy standalone hosts
      const { data: legacyHost, error: legacyError } = await supabase
        .from("hosts")
        .select("id, name, email, phone, bio, avatar_url")
        .eq("id", id)
        .maybeSingle();

      if (legacyError) throw legacyError;
      return legacyHost;
    },
    enabled: !!id,
  });
}

export function useHostEvents(hostId: string) {
  return useQuery({
    queryKey: ["host-events", hostId],
    queryFn: async () => {
      const { data: events, error } = await supabase
        .from("events")
        .select(`
          id, title, description, banner_url, start_date, end_date, 
          location, location_type, category, status, host_ref
        `)
        .eq("host_ref", hostId)
        .eq("status", "published")
        .order("start_date", { ascending: true });

      if (error) throw error;

      // Get tickets
      const eventIds = events?.map(e => e.id) || [];
      const { data: tickets } = await supabase
        .from("tickets")
        .select("id, event_id, name, price, description, ticket_type, quantity, sold_count")
        .in("event_id", eventIds);

      const ticketsByEvent = new Map<string, typeof tickets>();
      tickets?.forEach(t => {
        const existing = ticketsByEvent.get(t.event_id) || [];
        existing.push(t);
        ticketsByEvent.set(t.event_id, existing);
      });

      return (events || []).map(event => ({
        ...event,
        location_type: event.location_type as "physical" | "virtual" | "hybrid",
        tickets: (ticketsByEvent.get(event.id) || []).map(t => ({
          ...t,
          ticket_type: t.ticket_type as "free" | "paid",
        })),
      }));
    },
    enabled: !!hostId,
  });
}
