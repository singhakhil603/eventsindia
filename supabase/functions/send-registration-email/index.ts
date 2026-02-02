import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Rate limiting configuration
const RATE_LIMIT_WINDOW_MS = 3600000; // 1 hour
const MAX_EMAILS_PER_USER = 5;
const rateLimitMap = new Map<string, { count: number; windowStart: number }>();

/**
 * Check rate limit for a user email
 * Returns true if rate limited, false otherwise
 */
function isRateLimited(email: string): boolean {
  const now = Date.now();
  const emailLimit = rateLimitMap.get(email);
  
  if (!emailLimit || now - emailLimit.windowStart > RATE_LIMIT_WINDOW_MS) {
    // New window
    rateLimitMap.set(email, { count: 1, windowStart: now });
    return false;
  }
  
  if (emailLimit.count >= MAX_EMAILS_PER_USER) {
    return true;
  }
  
  emailLimit.count++;
  return false;
}

interface EmailRequest {
  registrationId: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  qrCode: string;
  userEmail: string;
  userName: string;
}

// Input validation
function validateEmailRequest(data: any): data is EmailRequest {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  return (
    typeof data.registrationId === 'string' && uuidRegex.test(data.registrationId) &&
    typeof data.eventId === 'string' && uuidRegex.test(data.eventId) &&
    typeof data.eventTitle === 'string' && data.eventTitle.length <= 200 &&
    typeof data.eventDate === 'string' && data.eventDate.length <= 50 &&
    typeof data.eventTime === 'string' && data.eventTime.length <= 50 &&
    typeof data.eventLocation === 'string' && data.eventLocation.length <= 500 &&
    typeof data.qrCode === 'string' && data.qrCode.length <= 100 &&
    typeof data.userEmail === 'string' && emailRegex.test(data.userEmail) &&
    typeof data.userName === 'string' && data.userName.length <= 100
  );
}

// Escape HTML to prevent XSS in email
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (m) => map[m] || m);
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const data = await req.json();
    
    // Validate input
    if (!validateEmailRequest(data)) {
      return new Response(
        JSON.stringify({ error: "Invalid request" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const {
      registrationId,
      eventId,
      eventTitle,
      eventDate,
      eventTime,
      eventLocation,
      qrCode,
      userEmail,
      userName,
    } = data;
    
    // Build ticket URL
    const origin = req.headers.get("origin");
    const appUrl = origin && origin.startsWith("http")
      ? origin
      : (Deno.env.get("APP_URL") || "https://vxtyvihwlvjhhfgvbzog.lovableproject.com");
    const ticketUrl = `${appUrl}/events/${eventId}/register`;

    // Check rate limit
    if (isRateLimited(userEmail)) {
      console.warn('[EMAIL] Rate limit exceeded for email');
      return new Response(
        JSON.stringify({ error: "Too many requests" }),
        { status: 429, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("[EMAIL] Sending confirmation email");

    // Escape all user-provided content
    const safeEventTitle = escapeHtml(eventTitle);
    const safeEventDate = escapeHtml(eventDate);
    const safeEventTime = escapeHtml(eventTime);
    const safeEventLocation = escapeHtml(eventLocation);
    const safeUserName = escapeHtml(userName);
    const safeQrCode = escapeHtml(qrCode);
    const safeRegistrationId = escapeHtml(registrationId);
    
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Registration Confirmation</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
          <table role="presentation" style="width: 100%; border-collapse: collapse;">
            <tr>
              <td align="center" style="padding: 40px 20px;">
                <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                  <!-- Header -->
                  <tr>
                    <td style="background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); padding: 32px 40px; text-align: center;">
                      <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: bold;">🎉 Registration Confirmed!</h1>
                    </td>
                  </tr>
                  
                  <!-- Content -->
                  <tr>
                    <td style="padding: 40px;">
                      <p style="margin: 0 0 24px; color: #374151; font-size: 16px; line-height: 1.6;">
                        Hi <strong>${safeUserName || 'there'}</strong>,
                      </p>
                      <p style="margin: 0 0 24px; color: #374151; font-size: 16px; line-height: 1.6;">
                        You're all set! Your registration for the event has been confirmed.
                      </p>
                      
                      <!-- Event Details Card -->
                      <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f9fafb; border-radius: 8px; margin-bottom: 32px;">
                        <tr>
                          <td style="padding: 24px;">
                            <h2 style="margin: 0 0 16px; color: #111827; font-size: 20px; font-weight: bold;">
                              ${safeEventTitle}
                            </h2>
                            <table role="presentation" style="width: 100%; border-collapse: collapse;">
                              <tr>
                                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">
                                  📅 <strong style="color: #374151;">Date:</strong> ${safeEventDate}
                                </td>
                              </tr>
                              <tr>
                                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">
                                  🕐 <strong style="color: #374151;">Time:</strong> ${safeEventTime}
                                </td>
                              </tr>
                              <tr>
                                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">
                                  📍 <strong style="color: #374151;">Location:</strong> ${safeEventLocation}
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                      
                      <!-- QR Code Section -->
                      <div style="text-align: center; margin-bottom: 32px;">
                        <p style="margin: 0 0 16px; color: #374151; font-size: 16px; font-weight: 600;">
                          Your Entry Ticket
                        </p>
                        <p style="margin: 0 0 24px; color: #6b7280; font-size: 14px;">
                          Show this QR code at the venue for check-in
                        </p>
                        <div style="display: inline-block; background-color: #ffffff; padding: 16px; border: 2px dashed #f97316; border-radius: 12px;">
                          <img 
                            src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(safeQrCode)}&format=png&margin=10" 
                            alt="QR Code for event check-in" 
                            width="200" 
                            height="200" 
                            style="display: block;"
                          />
                        </div>
                        <p style="margin: 24px 0 0; color: #9ca3af; font-size: 12px;">
                          Ticket Code: <span style="font-family: monospace; background-color: #f3f4f6; padding: 4px 8px; border-radius: 4px;">${safeQrCode}</span>
                        </p>
                      </div>
                      
                      <p style="margin: 0; color: #6b7280; font-size: 14px; line-height: 1.6; text-align: center;">
                        Registration ID: <strong>${safeRegistrationId}</strong>
                      </p>
                    </td>
                  </tr>
                  
                  <!-- Footer -->
                  <tr>
                    <td style="background-color: #f9fafb; padding: 24px 40px; text-align: center; border-top: 1px solid #e5e7eb;">
                      <p style="margin: 0 0 8px; color: #6b7280; font-size: 14px;">
                        Thank you for registering with EventHub India
                      </p>
                      <p style="margin: 0; color: #9ca3af; font-size: 12px;">
                        If you have any questions, please contact the event organizer.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;

    console.log("[EMAIL] Attempting to send email to:", userEmail);

    const emailResponse = await resend.emails.send({
      from: "Togedr <events@togedr.in>",
      to: [userEmail],
      subject: `🎟️ Your ticket for ${safeEventTitle}`,
      html: emailHtml,
    });

    console.log("[EMAIL] Resend API response:", JSON.stringify(emailResponse));

    // Email is best-effort: do not fail the whole flow if provider rejects (e.g. Resend test mode)
    if (emailResponse.error) {
      console.error("[EMAIL] Resend error:", emailResponse.error);
      return new Response(
        JSON.stringify({
          success: true,
          delivered: false,
          ticketUrl,
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log("[EMAIL] Email sent successfully, id:", emailResponse.data?.id);

    return new Response(
      JSON.stringify({
        success: true,
        delivered: true,
        emailId: emailResponse.data?.id ?? null,
        ticketUrl,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("[EMAIL] Error in send-registration-email function", error);
    // Best-effort: do not fail the calling client.
    return new Response(
      JSON.stringify({
        success: true,
        delivered: false,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});

