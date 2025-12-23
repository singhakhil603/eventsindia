import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-razorpay-signature',
};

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
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET');
    if (!webhookSecret) {
      console.error('[WEBHOOK] Webhook secret not configured');
      return new Response(
        JSON.stringify({ error: 'Service unavailable' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the raw body and signature
    const body = await req.text();
    const signature = req.headers.get('x-razorpay-signature');

    if (!signature) {
      console.error('[WEBHOOK] Missing webhook signature');
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify webhook signature using constant-time comparison
    const expectedSignature = await generateHmacSha256(body, webhookSecret);
    
    if (!constantTimeEqual(expectedSignature, signature)) {
      console.error('[WEBHOOK] Invalid webhook signature');
      return new Response(
        JSON.stringify({ error: 'Invalid request' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload = JSON.parse(body);
    const event = payload.event;
    const paymentEntity = payload.payload?.payment?.entity;

    console.log('[WEBHOOK] Event received:', event);

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    switch (event) {
      case 'payment.captured': {
        const orderId = paymentEntity?.order_id;
        const paymentId = paymentEntity?.id;
        const method = paymentEntity?.method;

        console.log('[WEBHOOK] Payment captured');

        if (orderId) {
          // Update payment record
          const { error: paymentError } = await supabase
            .from('payments')
            .update({
              razorpay_payment_id: paymentId,
              payment_method: method,
              status: 'captured',
            })
            .eq('razorpay_order_id', orderId);

          if (paymentError) {
            console.error('[WEBHOOK] Payment update failed');
          }

          // Get registration and update status
          const { data: payment } = await supabase
            .from('payments')
            .select('registration_id')
            .eq('razorpay_order_id', orderId)
            .maybeSingle();

          if (payment?.registration_id) {
            const { error: regError } = await supabase
              .from('registrations')
              .update({ payment_status: 'completed' })
              .eq('id', payment.registration_id);

            if (regError) {
              console.error('[WEBHOOK] Registration update failed');
            }

            // Get ticket_id and increment sold_count (with validation)
            const { data: reg } = await supabase
              .from('registrations')
              .select('ticket_id')
              .eq('id', payment.registration_id)
              .maybeSingle();

            if (reg?.ticket_id) {
              try {
                await supabase.rpc('increment_ticket_sold_count', { 
                  ticket_uuid: reg.ticket_id,
                  registration_uuid: payment.registration_id
                });
              } catch (rpcError) {
                console.error('[WEBHOOK] Failed to increment ticket count');
              }
            }
          }
        }
        break;
      }

      case 'payment.failed': {
        const orderId = paymentEntity?.order_id;
        const paymentId = paymentEntity?.id;

        console.log('[WEBHOOK] Payment failed');

        if (orderId) {
          // Update payment status to failed
          const { error: paymentError } = await supabase
            .from('payments')
            .update({
              razorpay_payment_id: paymentId,
              status: 'failed',
            })
            .eq('razorpay_order_id', orderId);

          if (paymentError) {
            console.error('[WEBHOOK] Payment update failed');
          }

          // Update registration payment status
          const { data: payment } = await supabase
            .from('payments')
            .select('registration_id')
            .eq('razorpay_order_id', orderId)
            .maybeSingle();

          if (payment?.registration_id) {
            await supabase
              .from('registrations')
              .update({ payment_status: 'failed' })
              .eq('id', payment.registration_id);
          }
        }
        break;
      }

      default:
        console.log('[WEBHOOK] Unhandled event:', event);
    }

    return new Response(
      JSON.stringify({ status: 'ok' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[WEBHOOK] Unexpected error');
    return new Response(
      JSON.stringify({ error: 'Internal error' }),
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
