import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Rate limiting configuration
const RATE_LIMIT_WINDOW_MS = 3600000; // 1 hour
const MAX_REGISTRATIONS_PER_USER = 10;
const rateLimitMap = new Map<string, { count: number; windowStart: number }>();

/**
 * Check rate limit for a user
 * Returns true if rate limited, false otherwise
 */
function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);
  
  if (!userLimit || now - userLimit.windowStart > RATE_LIMIT_WINDOW_MS) {
    // New window
    rateLimitMap.set(userId, { count: 1, windowStart: now });
    return false;
  }
  
  if (userLimit.count >= MAX_REGISTRATIONS_PER_USER) {
    return true;
  }
  
  userLimit.count++;
  return false;
}

/**
 * Generate cryptographically secure QR code
 */
function generateSecureQRCode(): string {
  // Use crypto.randomUUID() for cryptographically secure random generation
  const uuid = crypto.randomUUID();
  return `REG-${uuid}`;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { eventId, ticketId } = body;
    
    console.log('[FREE_REGISTRATION] Request received');

    // === INPUT VALIDATION ===
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    
    // Validate eventId is a valid UUID
    if (!eventId || typeof eventId !== 'string' || !uuidRegex.test(eventId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate ticketId if provided (optional for backward compatibility)
    if (ticketId && (typeof ticketId !== 'string' || !uuidRegex.test(ticketId))) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Authorization required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify user token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error('[FREE_REGISTRATION] Auth verification failed');
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // === RATE LIMITING ===
    if (isRateLimited(user.id)) {
      console.warn('[FREE_REGISTRATION] Rate limit exceeded');
      return new Response(
        JSON.stringify({ error: 'Too many requests. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // === BUSINESS LOGIC VALIDATION ===

    // Verify event exists and is published
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('id, status, title')
      .eq('id', eventId)
      .single();

    if (eventError || !event) {
      console.error('[FREE_REGISTRATION] Event lookup failed');
      return new Response(
        JSON.stringify({ error: 'Event not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (event.status !== 'published') {
      return new Response(
        JSON.stringify({ error: 'Event not available' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // If ticketId provided, validate it's a free ticket for this event
    if (ticketId) {
      const { data: ticket, error: ticketError } = await supabase
        .from('tickets')
        .select('id, price, ticket_type, event_id, quantity, sold_count')
        .eq('id', ticketId)
        .single();

      if (ticketError || !ticket) {
        console.error('[FREE_REGISTRATION] Ticket lookup failed');
        return new Response(
          JSON.stringify({ error: 'Ticket not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (ticket.event_id !== eventId) {
        return new Response(
          JSON.stringify({ error: 'Invalid request' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Ensure it's actually a free ticket
      if (ticket.ticket_type !== 'free' && ticket.price > 0) {
        return new Response(
          JSON.stringify({ error: 'This ticket requires payment' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check availability
      if (ticket.quantity !== null && ticket.sold_count >= ticket.quantity) {
        return new Response(
          JSON.stringify({ error: 'Ticket unavailable' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Get user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, name')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError || !profile) {
      console.error('[FREE_REGISTRATION] Profile fetch failed');
      return new Response(
        JSON.stringify({ error: 'User profile not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check for existing registration
    const { data: existingReg } = await supabase
      .from('registrations')
      .select('id, payment_status')
      .eq('event_id', eventId)
      .eq('user_id', profile.id)
      .eq('payment_status', 'completed')
      .maybeSingle();

    if (existingReg) {
      return new Response(
        JSON.stringify({ error: 'Already registered for this event' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate cryptographically secure QR code
    const qrCode = generateSecureQRCode();

    // Create registration
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .insert({
        event_id: eventId,
        user_id: profile.id,
        ticket_id: ticketId || null,
        qr_code: qrCode,
        payment_status: 'completed',
      })
      .select('id, qr_code, event_id, ticket_id, payment_status')
      .single();

    if (regError) {
      console.error('[FREE_REGISTRATION] Registration creation failed');
      return new Response(
        JSON.stringify({ error: 'Unable to process request' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[FREE_REGISTRATION] Registration created successfully');

    return new Response(
      JSON.stringify({
        success: true,
        registrationId: registration.id,
        qrCode: registration.qr_code,
        eventId: registration.event_id,
        ticketId: registration.ticket_id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[FREE_REGISTRATION] Unexpected error');
    return new Response(
      JSON.stringify({ error: 'Unable to process request' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
