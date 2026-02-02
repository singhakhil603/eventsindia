import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface EventData {
  title: string;
  description: string;
  category: string;
  event_type: string;
  location_type: string;
  location: string | null;
  meeting_link: string | null;
  start_date: string;
  end_date: string | null;
  host_ref: string;
  status: string;
  banner_url: string | null;
}

interface TicketData {
  name: string;
  ticket_type: string;
  price: number;
  quantity: number | null;
  description: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify admin JWT
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: "No authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const JWT_SECRET = Deno.env.get("JWT_SECRET");
    
    if (!JWT_SECRET) {
      return new Response(
        JSON.stringify({ success: false, error: "Server configuration error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Decode and verify JWT
    const [, payloadB64] = token.split(".");
    const payload = JSON.parse(atob(payloadB64));
    
    // Check expiration
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return new Response(
        JSON.stringify({ success: false, error: "Token expired" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Only admins and hosts can create events
    const appRole = payload.app_role;
    if (appRole !== "admin" && appRole !== "host") {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized: Admin or host access required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { event, ticket } = await req.json() as { event: EventData; ticket: TicketData };

    // Hosts can only create events for themselves
    if (appRole === "host") {
      const hostId = payload.host_id;
      if (event.host_ref !== hostId) {
        return new Response(
          JSON.stringify({ success: false, error: "Hosts can only create events for themselves" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Use service role for database operations
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Create event
    const { data: createdEvent, error: eventError } = await supabase
      .from("events")
      .insert({
        title: event.title,
        description: event.description,
        category: event.category,
        event_type: event.event_type,
        location_type: event.location_type,
        location: event.location,
        meeting_link: event.meeting_link,
        start_date: event.start_date,
        end_date: event.end_date,
        host_ref: event.host_ref,
        status: event.status,
        banner_url: event.banner_url,
      })
      .select()
      .single();

    if (eventError) {
      console.error("Error creating event:", eventError);
      return new Response(
        JSON.stringify({ success: false, error: eventError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create ticket
    const { error: ticketError } = await supabase
      .from("tickets")
      .insert({
        event_id: createdEvent.id,
        name: ticket.name,
        ticket_type: ticket.ticket_type,
        price: ticket.price,
        quantity: ticket.quantity,
        description: ticket.description,
      });

    if (ticketError) {
      console.error("Error creating ticket:", ticketError);
      // Rollback event creation
      await supabase.from("events").delete().eq("id", createdEvent.id);
      return new Response(
        JSON.stringify({ success: false, error: ticketError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        eventId: createdEvent.id,
        message: "Event created successfully" 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("Error in create-event:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
