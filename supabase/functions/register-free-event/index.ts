import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Guest ticket limit per email per event (will be customizable by host later)
const MAX_GUEST_TICKETS_PER_EMAIL = 5;

// Rate limiting configuration
const RATE_LIMIT_WINDOW_MS = 3600000; // 1 hour
const MAX_REGISTRATIONS_PER_USER = 10;
const rateLimitMap = new Map<string, { count: number; windowStart: number }>();

/**
 * Check rate limit for a user/email
 * Returns true if rate limited, false otherwise
 */
function isRateLimited(identifier: string): boolean {
  const now = Date.now();
  const limit = rateLimitMap.get(identifier);

  if (!limit || now - limit.windowStart > RATE_LIMIT_WINDOW_MS) {
    // New window
    rateLimitMap.set(identifier, { count: 1, windowStart: now });
    return false;
  }

  if (limit.count >= MAX_REGISTRATIONS_PER_USER) {
    return true;
  }

  limit.count++;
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

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone format (10 digits)
 */
function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { eventId, ticketId, name, email, phone } = body;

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

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // === AUTHENTICATION (Optional for guest checkout) ===
    const authHeader = req.headers.get('Authorization');
    let profile: { id: string; email: string | null; name: string | null } | null = null;
    let guestInfo: { name: string; email: string; phone: string } | null = null;

    if (authHeader) {
      // Try to authenticate user
      const token = authHeader.replace('Bearer ', '');
      const { data: { user } } = await supabase.auth.getUser(token);

      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('id, email, name')
          .eq('user_id', user.id)
          .maybeSingle();
        profile = data;
      }
    }

    // If not authenticated, require guest details
    if (!profile) {
      // Validate guest details
      if (!name || typeof name !== 'string' || name.trim().length === 0) {
        return new Response(
          JSON.stringify({ error: 'Name is required for guest registration' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!email || typeof email !== 'string' || !isValidEmail(email.trim())) {
        return new Response(
          JSON.stringify({ error: 'Valid email is required for guest registration' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!phone || typeof phone !== 'string' || !isValidPhone(phone.trim())) {
        return new Response(
          JSON.stringify({ error: 'Valid 10-digit phone number is required for guest registration' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      guestInfo = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim().replace(/\D/g, ''),
      };
    }

    // Rate limiting identifier
    const rateLimitId = profile?.id || guestInfo?.email || 'unknown';

    // === RATE LIMITING ===
    if (isRateLimited(rateLimitId)) {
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
      .select('id, status, title, start_date, location')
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

    // Check for existing registration (different logic for authenticated vs guest)
    if (profile) {
      // Authenticated user: check by user_id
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
    } else if (guestInfo) {
      // Guest: check ticket limit by email (5 per event)
      const { count, error: countError } = await supabase
        .from('registrations')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', eventId)
        .eq('guest_email', guestInfo.email)
        .eq('payment_status', 'completed');

      if (!countError && count !== null && count >= MAX_GUEST_TICKETS_PER_EMAIL) {
        return new Response(
          JSON.stringify({ error: `Maximum ${MAX_GUEST_TICKETS_PER_EMAIL} tickets per email for this event` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Generate cryptographically secure QR code
    const qrCode = generateSecureQRCode();

    // Create registration
    const registrationData: Record<string, unknown> = {
      event_id: eventId,
      ticket_id: ticketId || null,
      qr_code: qrCode,
      payment_status: 'completed',
    };

    if (profile) {
      registrationData.user_id = profile.id;
    } else if (guestInfo) {
      registrationData.guest_name = guestInfo.name;
      registrationData.guest_email = guestInfo.email;
      registrationData.guest_phone = guestInfo.phone;
    }

    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .insert(registrationData)
      .select('id, qr_code, event_id, ticket_id, payment_status')
      .single();

    if (regError) {
      console.error('[FREE_REGISTRATION] Registration creation failed', regError);
      return new Response(
        JSON.stringify({ error: 'Unable to process request' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Increment ticket sold_count if ticketId was provided
    if (ticketId) {
      try {
        await supabase.rpc('increment_ticket_sold_count', {
          ticket_uuid: ticketId,
          registration_uuid: registration.id
        });
      } catch (rpcError) {
        console.error('[FREE_REGISTRATION] Failed to increment ticket count');
      }
    }

    console.log('[FREE_REGISTRATION] Registration created successfully');

    // Send confirmation email for all registrations
    const userEmail = guestInfo?.email || profile?.email;
    const userName = guestInfo?.name || profile?.name;
    
    if (userEmail && event) {
      try {
        const eventDate = new Date(event.start_date);
        
        await supabase.functions.invoke('send-registration-email', {
          body: {
            registrationId: registration.id,
            eventId: event.id,
            eventTitle: event.title || 'Event',
            eventDate: eventDate.toLocaleDateString('en-IN', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              timeZone: 'Asia/Kolkata'
            }),
            eventTime: eventDate.toLocaleTimeString('en-IN', { 
              hour: '2-digit', 
              minute: '2-digit',
              timeZone: 'Asia/Kolkata'
            }),
            eventLocation: event.location || 'TBA',
            qrCode: registration.qr_code,
            userEmail: userEmail,
            userName: userName || 'Guest',
          },
        });
      } catch (emailError) {
        console.error('[FREE_REGISTRATION] Failed to send confirmation email', emailError);
        // Don't fail registration if email fails
      }
    }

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
    console.error('[FREE_REGISTRATION] Unexpected error', error);
    return new Response(
      JSON.stringify({ error: 'Unable to process request' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
