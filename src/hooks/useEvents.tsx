import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface EventWithHost {
  id: string;
  title: string;
  description: string | null;
  banner_url: string | null;
  start_date: string;
  end_date: string | null;
  location: string | null;
  location_type: "physical" | "virtual" | "hybrid";
  category: string | null;
  status: string;
  host_id: string | null;
  host_ref: string | null;
  host: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    bio: string | null;
    avatar_url: string | null;
  } | null;
  tickets: {
    id: string;
    name: string;
    price: number;
    description: string | null;
    ticket_type: "free" | "paid";
    quantity: number | null;
    sold_count: number;
  }[];
}

export function useEvents() {
  return useQuery({
    queryKey: ["events"],
    queryFn: async (): Promise<EventWithHost[]> => {
      const { data: events, error: eventsError } = await supabase
        .from("events")
        .select(`
          id, title, description, banner_url, start_date, end_date, 
          location, location_type, category, status, host_id, host_ref
        `)
        .eq("status", "published")
        .order("start_date", { ascending: true });

      if (eventsError) throw eventsError;

      // Collect host IDs from profiles (canonical) and hosts table (legacy)
      const profileHostIds = [...new Set(events?.filter(e => e.host_id).map(e => e.host_id) || [])];
      const legacyHostRefs = [...new Set(events?.filter(e => e.host_ref && !e.host_id).map(e => e.host_ref) || [])];

      // Fetch from profiles (canonical source for hosts)
      let profilesMap = new Map();
      if (profileHostIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, name, email, phone, bio, avatar_url")
          .in("id", profileHostIds);

        profilesMap = new Map((profiles || []).map(p => [p.id, {
          id: p.id,
          name: p.name || "",
          email: p.email || "",
          phone: p.phone,
          bio: p.bio,
          avatar_url: p.avatar_url,
        }]));
      }

      // Fallback to hosts table for legacy host_refs
      let hostsMap = new Map();
      if (legacyHostRefs.length > 0) {
        const { data: hosts } = await supabase
          .from("hosts")
          .select("id, name, email, phone, bio, avatar_url")
          .in("id", legacyHostRefs);

        hostsMap = new Map(hosts?.map(h => [h.id, h]) || []);
      }

      // Get tickets for all events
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

      return (events || []).map(event => {
        // Prioritize host_id (profiles) over host_ref (legacy hosts table)
        const host = event.host_id
          ? profilesMap.get(event.host_id) || null
          : event.host_ref
            ? hostsMap.get(event.host_ref) || null
            : null;

        return {
          ...event,
          location_type: event.location_type as "physical" | "virtual" | "hybrid",
          host,
          tickets: (ticketsByEvent.get(event.id) || []).map(t => ({
            ...t,
            ticket_type: t.ticket_type as "free" | "paid",
          })),
        };
      });
    },
  });
}

export function useEvent(id: string) {
  return useQuery({
    queryKey: ["event", id],
    queryFn: async (): Promise<EventWithHost | null> => {
      const { data: event, error: eventError } = await supabase
        .from("events")
        .select(`
          id, title, description, banner_url, start_date, end_date, 
          location, location_type, category, status, host_id, host_ref
        `)
        .eq("id", id)
        .maybeSingle();

      if (eventError) throw eventError;
      if (!event) return null;

      // Get host - prioritize host_id (profiles) over host_ref (legacy hosts)
      let host = null;
      if (event.host_id) {
        // Canonical source: profiles table
        const { data: profileData } = await supabase
          .from("profiles")
          .select("id, name, email, phone, bio, avatar_url")
          .eq("id", event.host_id)
          .maybeSingle();

        if (profileData) {
          host = {
            id: profileData.id,
            name: profileData.name || "",
            email: profileData.email || "",
            phone: profileData.phone,
            bio: profileData.bio,
            avatar_url: profileData.avatar_url,
          };
        }
      } else if (event.host_ref) {
        // Fallback: legacy hosts table
        const { data: hostData } = await supabase
          .from("hosts")
          .select("id, name, email, phone, bio, avatar_url")
          .eq("id", event.host_ref)
          .maybeSingle();
        host = hostData;
      }

      // Get tickets
      const { data: tickets } = await supabase
        .from("tickets")
        .select("id, event_id, name, price, description, ticket_type, quantity, sold_count")
        .eq("event_id", id);

      return {
        ...event,
        location_type: event.location_type as "physical" | "virtual" | "hybrid",
        host,
        tickets: (tickets || []).map(t => ({
          ...t,
          ticket_type: t.ticket_type as "free" | "paid",
        })),
      };
    },
    enabled: !!id,
  });
}
