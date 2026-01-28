import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Valid currency codes for Razorpay
const VALID_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'SGD', 'AED', 'AUD', 'CAD', 'CNY', 'SEK', 'NZD', 'MXN', 'JPY'];

// Maximum allowed amount (10 lakh INR)
const MAX_AMOUNT = 1000000;

// Guest ticket limit per email per event (will be customizable by host later)
const MAX_GUEST_TICKETS_PER_EMAIL = 5;

// Rate limiting configuration
const RATE_LIMIT_WINDOW_MS = 3600000; // 1 hour
const MAX_ORDERS_PER_USER = 10;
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

  if (limit.count >= MAX_ORDERS_PER_USER) {
    return true;
  }

  limit.count++;
  return false;
}

/**
 * Platform fee tiers based on ticket price
 * ₹0 - ₹150      → ₹5
 * ₹151 - ₹350    → ₹12
 * ₹351 - ₹750    → ₹20
 * ₹751+          → ₹25
 */
function calculatePlatformFee(ticketPrice: number): number {
  if (ticketPrice <= 0) return 0;
  if (ticketPrice <= 150) return 5;
  if (ticketPrice <= 350) return 12;
  if (ticketPrice <= 750) return 20;
  return 25;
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
    const {
      ticketId, eventId, ticketPrice, platformFee, amount, currency = 'INR',
      // Guest checkout fields
      name, email, phone
    } = body;

    console.log('[CREATE_ORDER] Request received');

    // === INPUT VALIDATION ===

    // Validate ticketId is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!ticketId || typeof ticketId !== 'string' || !uuidRegex.test(ticketId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate eventId is a valid UUID
    if (!eventId || typeof eventId !== 'string' || !uuidRegex.test(eventId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate ticketPrice is a positive number
    if (typeof ticketPrice !== 'number' || isNaN(ticketPrice) || ticketPrice <= 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate platformFee is a positive number
    if (typeof platformFee !== 'number' || isNaN(platformFee) || platformFee < 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate amount is a positive number within range
    if (typeof amount !== 'number' || isNaN(amount) || amount <= 0 || amount > MAX_AMOUNT) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate currency
    if (!VALID_CURRENCIES.includes(currency)) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get Razorpay credentials
    const keyId = Deno.env.get('RAZORPAY_TEST_KEY');
    const keySecret = Deno.env.get('RAZORPAY_TEST_SECRET');

    if (!keyId || !keySecret) {
      console.error('[CREATE_ORDER] Razorpay credentials not configured');
      return new Response(
        JSON.stringify({ error: 'Service temporarily unavailable' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
          JSON.stringify({ error: 'Name is required for guest checkout' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!email || typeof email !== 'string' || !isValidEmail(email.trim())) {
        return new Response(
          JSON.stringify({ error: 'Valid email is required for guest checkout' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (!phone || typeof phone !== 'string' || !isValidPhone(phone.trim())) {
        return new Response(
          JSON.stringify({ error: 'Valid 10-digit phone number is required for guest checkout' }),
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
      console.warn('[CREATE_ORDER] Rate limit exceeded');
      return new Response(
        JSON.stringify({ error: 'Too many requests. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // === BUSINESS LOGIC VALIDATION ===

    // Verify ticket exists, belongs to event, and price matches
    const { data: ticket, error: ticketError } = await supabase
      .from('tickets')
      .select('id, price, event_id, quantity, sold_count')
      .eq('id', ticketId)
      .single();

    if (ticketError || !ticket) {
      console.error('[CREATE_ORDER] Ticket lookup failed');
      return new Response(
        JSON.stringify({ error: 'Resource not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate ticket belongs to the specified event
    if (ticket.event_id !== eventId) {
      console.error('[CREATE_ORDER] Ticket/event mismatch');
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate ticketPrice matches ticket price from database
    if (Number(ticket.price) !== ticketPrice) {
      console.error('[CREATE_ORDER] Price validation failed');
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate platform fee matches expected calculation
    const expectedPlatformFee = calculatePlatformFee(ticketPrice);
    if (platformFee !== expectedPlatformFee) {
      console.error('[CREATE_ORDER] Platform fee validation failed');
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate total amount (ticket price + platform fee)
    const expectedTotal = ticketPrice + platformFee;
    if (amount !== expectedTotal) {
      console.error('[CREATE_ORDER] Amount validation failed');
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check ticket availability
    if (ticket.quantity !== null && ticket.sold_count >= ticket.quantity) {
      return new Response(
        JSON.stringify({ error: 'Ticket unavailable' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify event exists and is published
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('id, status')
      .eq('id', eventId)
      .single();

    if (eventError || !event) {
      console.error('[CREATE_ORDER] Event lookup failed');
      return new Response(
        JSON.stringify({ error: 'Resource not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (event.status !== 'published') {
      return new Response(
        JSON.stringify({ error: 'Event not available' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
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

    // Create Razorpay order
    const orderData = {
      amount: Math.round(amount * 100), // Convert to paise
      currency,
      receipt: `rcpt_${crypto.randomUUID().slice(0, 8)}`,
      notes: {
        ticket_id: ticketId,
        event_id: eventId,
        user_id: profile?.id || null,
        guest_email: guestInfo?.email || null,
      },
    };

    console.log('[CREATE_ORDER] Creating Razorpay order');

    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + btoa(`${keyId}:${keySecret}`),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderData),
    });

    if (!razorpayResponse.ok) {
      console.error('[CREATE_ORDER] Razorpay API failed');
      return new Response(
        JSON.stringify({ error: 'Payment service error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const order = await razorpayResponse.json();
    console.log('[CREATE_ORDER] Razorpay order created');

    // Generate cryptographically secure QR code
    const qrCode = generateSecureQRCode();

    // Create registration with pending payment
    const registrationData: Record<string, unknown> = {
      event_id: eventId,
      ticket_id: ticketId,
      qr_code: qrCode,
      payment_status: 'pending',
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
      .select()
      .single();

    if (regError) {
      console.error('[CREATE_ORDER] Registration creation failed', regError);
      return new Response(
        JSON.stringify({ error: 'Unable to process request' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create payment record
    const { error: paymentError } = await supabase
      .from('payments')
      .insert({
        registration_id: registration.id,
        amount: amount,
        razorpay_order_id: order.id,
        status: 'created',
      });

    if (paymentError) {
      console.error('[CREATE_ORDER] Payment record creation failed');
      // Don't fail the request, the webhook will handle this
    }

    // Prefill data for Razorpay checkout
    const prefillName = profile?.name || guestInfo?.name || '';
    const prefillEmail = profile?.email || guestInfo?.email || '';
    const prefillPhone = guestInfo?.phone || '';

    return new Response(
      JSON.stringify({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        registrationId: registration.id,
        keyId: keyId,
        prefill: {
          name: prefillName,
          email: prefillEmail,
          contact: prefillPhone,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[CREATE_ORDER] Unexpected error', error);
    return new Response(
      JSON.stringify({ error: 'Unable to process request' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
