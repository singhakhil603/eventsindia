import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Rate limiting configuration
const RATE_LIMIT_WINDOW_MS = 3600000; // 1 hour
const MAX_VERIFICATIONS_PER_IP = 100;
const rateLimitMap = new Map<string, { count: number; windowStart: number }>();

/**
 * Check rate limit for an IP
 * Returns true if rate limited, false otherwise
 */
function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const ipLimit = rateLimitMap.get(ip);

  if (!ipLimit || now - ipLimit.windowStart > RATE_LIMIT_WINDOW_MS) {
    // New window
    rateLimitMap.set(ip, { count: 1, windowStart: now });
    return false;
  }

  if (ipLimit.count >= MAX_VERIFICATIONS_PER_IP) {
    return true;
  }

  ipLimit.count++;
  return false;
}

// Constant-time comparison to prevent timing attacks
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;

  const aBytes = new TextEncoder().encode(a);
  const bBytes = new TextEncoder().encode(b);

  let result = 0;
  for (let i = 0; i < aBytes.length; i++) {
    result |= aBytes[i] ^ bBytes[i];
  }

  return result === 0;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get client IP for rate limiting
    const clientIP = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('cf-connecting-ip') ||
      'unknown';

    // Check rate limit
    if (isRateLimited(clientIP)) {
      console.warn('[VERIFY_PAYMENT] Rate limit exceeded');
      return new Response(
        JSON.stringify({ error: 'Too many requests. Please try again later.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      registration_id
    } = body;

    console.log('[VERIFY_PAYMENT] Request received');

    // === INPUT VALIDATION ===

    // Validate razorpay_order_id format (starts with order_)
    if (!razorpay_order_id || typeof razorpay_order_id !== 'string' || !razorpay_order_id.startsWith('order_')) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate razorpay_payment_id format (starts with pay_)
    if (!razorpay_payment_id || typeof razorpay_payment_id !== 'string' || !razorpay_payment_id.startsWith('pay_')) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate razorpay_signature is a hex string
    if (!razorpay_signature || typeof razorpay_signature !== 'string' || !/^[a-f0-9]{64}$/i.test(razorpay_signature)) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate registration_id is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!registration_id || typeof registration_id !== 'string' || !uuidRegex.test(registration_id)) {
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
    // Determine Razorpay mode and select appropriate credentials
    const razorpayMode = Deno.env.get('RAZORPAY_MODE') || 'live';
    const isTestMode = razorpayMode === 'test';
    const keySecret = isTestMode
      ? Deno.env.get('RAZORPAY_TEST_SECRET')
      : Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!keySecret) {
      console.error('[VERIFY_PAYMENT] Razorpay key secret not configured');
      return new Response(
        JSON.stringify({ error: 'Service temporarily unavailable' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify signature using constant-time comparison
    const expectedSignature = await generateHmacSha256(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      keySecret
    );

    if (!constantTimeEqual(expectedSignature, razorpay_signature)) {
      console.error('[VERIFY_PAYMENT] Signature verification failed');
      return new Response(
        JSON.stringify({ error: 'Verification failed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[VERIFY_PAYMENT] Signature verified successfully');

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // === BUSINESS LOGIC VALIDATION ===

    // Verify the payment record exists and matches the order
    const { data: paymentRecord, error: paymentLookupError } = await supabase
      .from('payments')
      .select('id, registration_id, status')
      .eq('razorpay_order_id', razorpay_order_id)
      .single();

    if (paymentLookupError || !paymentRecord) {
      console.error('[VERIFY_PAYMENT] Payment record not found');
      return new Response(
        JSON.stringify({ error: 'Payment not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify registration_id matches the payment record
    if (paymentRecord.registration_id !== registration_id) {
      console.error('[VERIFY_PAYMENT] Registration ID mismatch');
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if already captured (idempotency)
    if (paymentRecord.status === 'captured') {
      // Already processed, return success
      const { data: existingReg } = await supabase
        .from('registrations')
        .select('id, qr_code, event_id')
        .eq('id', registration_id)
        .single();

      if (existingReg) {
        return new Response(
          JSON.stringify({
            success: true,
            registrationId: existingReg.id,
            qrCode: existingReg.qr_code,
            eventId: existingReg.event_id,
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Update payment status
    const { error: paymentError } = await supabase
      .from('payments')
      .update({
        razorpay_payment_id,
        status: 'captured',
      })
      .eq('razorpay_order_id', razorpay_order_id);

    if (paymentError) {
      console.error('[VERIFY_PAYMENT] Payment update failed');
    }

    // Update registration payment status
    const { data: registration, error: regError } = await supabase
      .from('registrations')
      .update({ payment_status: 'completed' })
      .eq('id', registration_id)
      .select('id, qr_code, event_id, ticket_id, guest_name, guest_email, guest_phone, user_id')
      .single();

    if (regError) {
      console.error('[VERIFY_PAYMENT] Registration update failed');
      return new Response(
        JSON.stringify({ error: 'Unable to process request' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Increment sold_count for the ticket (with registration validation)
    if (registration?.ticket_id) {
      try {
        await supabase.rpc('increment_ticket_sold_count', {
          ticket_uuid: registration.ticket_id,
          registration_uuid: registration.id
        });
      } catch (rpcError) {
        console.error('[VERIFY_PAYMENT] Failed to increment ticket count');
      }
    }

    // Send confirmation email for all successful registrations
    const recipientEmail = registration?.guest_email || null;
    const recipientName = registration?.guest_name || null;

    // For authenticated users, get their profile email
    let userEmail = recipientEmail;
    let userName = recipientName;

    if (registration?.user_id && !userEmail) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, name')
        .eq('id', registration.user_id)
        .maybeSingle();

      if (profile) {
        userEmail = profile.email;
        userName = profile.name;
      }
    }

    if (userEmail) {
      try {
        // Get full event details for email
        const { data: eventData } = await supabase
          .from('events')
          .select('id, title, start_date, location')
          .eq('id', registration.event_id)
          .single();

        if (eventData) {
          const eventDate = new Date(eventData.start_date);

          await supabase.functions.invoke('send-registration-email', {
            body: {
              registrationId: registration.id,
              eventId: eventData.id,
              eventTitle: eventData.title || 'Event',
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
              eventLocation: eventData.location || 'TBA',
              qrCode: registration.qr_code,
              userEmail: userEmail,
              userName: userName || 'Guest',
            },
          });
        }
      } catch (emailError) {
        console.error('[VERIFY_PAYMENT] Failed to send confirmation email', emailError);
        // Don't fail the verification if email fails
      }
    }

    console.log('[VERIFY_PAYMENT] Payment verified and registration updated');

    return new Response(
      JSON.stringify({
        success: true,
        registrationId: registration.id,
        qrCode: registration.qr_code,
        eventId: registration.event_id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[VERIFY_PAYMENT] Unexpected error');
    return new Response(
      JSON.stringify({ error: 'Unable to process request' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function generateHmacSha256(data: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(data);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', cryptoKey, messageData);
  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
