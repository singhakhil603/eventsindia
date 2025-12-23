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

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { ticketId, eventId, ticketPrice, platformFee, amount, currency = 'INR' } = body;
    
    console.log('[CREATE_ORDER] Request received:', { ticketId, eventId, ticketPrice, platformFee, amount, currency });

    // === INPUT VALIDATION ===
    
    // Validate ticketId is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!ticketId || typeof ticketId !== 'string' || !uuidRegex.test(ticketId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid ticket ID format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate eventId is a valid UUID
    if (!eventId || typeof eventId !== 'string' || !uuidRegex.test(eventId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid event ID format' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate ticketPrice is a positive number
    if (typeof ticketPrice !== 'number' || isNaN(ticketPrice) || ticketPrice <= 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid ticket price' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate platformFee is a positive number
    if (typeof platformFee !== 'number' || isNaN(platformFee) || platformFee < 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid platform fee' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate amount is a positive number within range
    if (typeof amount !== 'number' || isNaN(amount) || amount <= 0 || amount > MAX_AMOUNT) {
      return new Response(
        JSON.stringify({ error: 'Invalid amount. Must be a positive number up to 1,000,000' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate currency
    if (!VALID_CURRENCIES.includes(currency)) {
      return new Response(
        JSON.stringify({ error: 'Invalid currency code' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get Razorpay credentials
    const keyId = Deno.env.get('RAZORPAY_KEY_ID');
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!keyId || !keySecret) {
      console.error('[CREATE_ORDER] Razorpay credentials not configured');
      return new Response(
        JSON.stringify({ error: 'Payment gateway not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
      console.error('[CREATE_ORDER] Auth verification failed');
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
      console.error('[CREATE_ORDER] Ticket not found:', ticketId);
      return new Response(
        JSON.stringify({ error: 'Ticket not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate ticket belongs to the specified event
    if (ticket.event_id !== eventId) {
      console.error('[CREATE_ORDER] Ticket/event mismatch:', { ticketEventId: ticket.event_id, providedEventId: eventId });
      return new Response(
        JSON.stringify({ error: 'Ticket does not belong to this event' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate ticketPrice matches ticket price from database
    if (Number(ticket.price) !== ticketPrice) {
      console.error('[CREATE_ORDER] Ticket price mismatch:', { dbPrice: ticket.price, providedPrice: ticketPrice });
      return new Response(
        JSON.stringify({ error: 'Ticket price mismatch' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate platform fee matches expected calculation
    const expectedPlatformFee = calculatePlatformFee(ticketPrice);
    if (platformFee !== expectedPlatformFee) {
      console.error('[CREATE_ORDER] Platform fee mismatch:', { expected: expectedPlatformFee, provided: platformFee });
      return new Response(
        JSON.stringify({ error: 'Invalid platform fee' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate total amount (ticket price + platform fee)
    const expectedTotal = ticketPrice + platformFee;
    if (amount !== expectedTotal) {
      console.error('[CREATE_ORDER] Total amount mismatch:', { expected: expectedTotal, provided: amount });
      return new Response(
        JSON.stringify({ error: 'Invalid total amount' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check ticket availability
    if (ticket.quantity !== null && ticket.sold_count >= ticket.quantity) {
      return new Response(
        JSON.stringify({ error: 'Ticket sold out' }),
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
      console.error('[CREATE_ORDER] Event not found:', eventId);
      return new Response(
        JSON.stringify({ error: 'Event not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (event.status !== 'published') {
      return new Response(
        JSON.stringify({ error: 'Event is not available for registration' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get user's profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, name')
      .eq('user_id', user.id)
      .maybeSingle();

    if (profileError || !profile) {
      console.error('[CREATE_ORDER] Profile fetch failed');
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
        JSON.stringify({ error: 'You are already registered for this event' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Razorpay order
    const orderData = {
      amount: Math.round(amount * 100), // Convert to paise
      currency,
      receipt: `rcpt_${Date.now()}`,
      notes: {
        ticket_id: ticketId,
        event_id: eventId,
        user_id: profile.id,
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
        JSON.stringify({ error: 'Failed to create payment order' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const order = await razorpayResponse.json();
    console.log('[CREATE_ORDER] Razorpay order created:', order.id);

    // Generate unique QR code for registration
    const qrCode = `REG-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    // Create registration with pending payment
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .insert({
        event_id: eventId,
        user_id: profile.id,
        ticket_id: ticketId,
        qr_code: qrCode,
        payment_status: 'pending',
      })
      .select()
      .single();

    if (regError) {
      console.error('[CREATE_ORDER] Registration creation failed');
      return new Response(
        JSON.stringify({ error: 'Failed to create registration' }),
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

    return new Response(
      JSON.stringify({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        registrationId: registration.id,
        keyId: keyId,
        prefill: {
          name: profile.name || '',
          email: profile.email || user.email || '',
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[CREATE_ORDER] Unexpected error');
    return new Response(
      JSON.stringify({ error: 'Unable to process request. Please try again.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
