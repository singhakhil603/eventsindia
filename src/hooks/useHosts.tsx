import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Host {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  bio: string | null;
  avatar_url: string | null;
  profile_id: string;
  status: string | null;
}

export function useHosts() {
  return useQuery({
    queryKey: ["hosts"],
    queryFn: async (): Promise<Host[]> => {
      // Query hosts table and join with profiles for name/email/etc
      const { data, error } = await supabase
        .from("hosts")
        .select(`
          id, profile_id, status,
          profiles!inner (id, name, email, phone, bio, avatar_url)
        `)
        .eq("status", "active");

      if (error) throw error;

      return (data || []).map((h: any) => ({
        id: h.id,
        profile_id: h.profile_id,
        status: h.status,
        name: h.profiles?.name || "",
        email: h.profiles?.email || "",
        phone: h.profiles?.phone || null,
        bio: h.profiles?.bio || null,
        avatar_url: h.profiles?.avatar_url || null,
      }));
    },
  });
}

export function useHost(id: string) {
  return useQuery({
    queryKey: ["host", id],
    queryFn: async (): Promise<Host | null> => {
      const { data: host, error } = await supabase
        .from("hosts")
        .select(`
          id, profile_id, status,
          profiles!inner (id, name, email, phone, bio, avatar_url)
        `)
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      if (!host) return null;

      return {
        id: host.id,
        profile_id: host.profile_id,
        status: host.status,
        name: (host as any).profiles?.name || "",
        email: (host as any).profiles?.email || "",
        phone: (host as any).profiles?.phone || null,
        bio: (host as any).profiles?.bio || null,
        avatar_url: (host as any).profiles?.avatar_url || null,
      };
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
