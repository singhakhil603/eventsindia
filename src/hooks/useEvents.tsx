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
          location, location_type, category, status, host_ref
        `)
        .eq("status", "published")
        .order("start_date", { ascending: true });

      if (eventsError) throw eventsError;

      // Get host refs and fetch hosts with their profiles
      const hostRefs = [...new Set(events?.filter(e => e.host_ref).map(e => e.host_ref) || [])];
      
      let hostsMap = new Map();
      if (hostRefs.length > 0) {
        const { data: hosts } = await supabase
          .from("hosts")
          .select(`
            id, profile_id, status,
            profiles!inner (id, name, email, phone, bio, avatar_url)
          `)
          .in("id", hostRefs);
        
        hostsMap = new Map(hosts?.map((h: any) => [h.id, {
          id: h.id,
          name: h.profiles?.name || "",
          email: h.profiles?.email || "",
          phone: h.profiles?.phone || null,
          bio: h.profiles?.bio || null,
          avatar_url: h.profiles?.avatar_url || null,
        }]) || []);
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

      return (events || []).map(event => ({
        ...event,
        location_type: event.location_type as "physical" | "virtual" | "hybrid",
        host: event.host_ref ? hostsMap.get(event.host_ref) || null : null,
        tickets: (ticketsByEvent.get(event.id) || []).map(t => ({
          ...t,
          ticket_type: t.ticket_type as "free" | "paid",
        })),
      }));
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
          location, location_type, category, status, host_ref
        `)
        .eq("id", id)
        .maybeSingle();

      if (eventError) throw eventError;
      if (!event) return null;

      // Get host with profile data
      let host = null;
      if (event.host_ref) {
        const { data: hostData } = await supabase
          .from("hosts")
          .select(`
            id, profile_id, status,
            profiles!inner (id, name, email, phone, bio, avatar_url)
          `)
          .eq("id", event.host_ref)
          .maybeSingle();
        
        if (hostData) {
          host = {
            id: hostData.id,
            name: (hostData as any).profiles?.name || "",
            email: (hostData as any).profiles?.email || "",
            phone: (hostData as any).profiles?.phone || null,
            bio: (hostData as any).profiles?.bio || null,
            avatar_url: (hostData as any).profiles?.avatar_url || null,
          };
        }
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
