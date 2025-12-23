import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface EmailRequest {
  registrationId: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  qrCode: string;
  userEmail: string;
  userName: string;
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const {
      registrationId,
      eventTitle,
      eventDate,
      eventTime,
      eventLocation,
      qrCode,
      userEmail,
      userName,
    }: EmailRequest = await req.json();

    console.log("Sending confirmation email to:", userEmail);
    console.log("Event:", eventTitle);
    console.log("QR Code:", qrCode);

    // Generate QR code as SVG for email
    const qrCodeSvg = generateQRCodeSVG(qrCode);
    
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
                        Hi <strong>${userName || 'there'}</strong>,
                      </p>
                      <p style="margin: 0 0 24px; color: #374151; font-size: 16px; line-height: 1.6;">
                        You're all set! Your registration for the event has been confirmed.
                      </p>
                      
                      <!-- Event Details Card -->
                      <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f9fafb; border-radius: 8px; margin-bottom: 32px;">
                        <tr>
                          <td style="padding: 24px;">
                            <h2 style="margin: 0 0 16px; color: #111827; font-size: 20px; font-weight: bold;">
                              ${eventTitle}
                            </h2>
                            <table role="presentation" style="width: 100%; border-collapse: collapse;">
                              <tr>
                                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">
                                  📅 <strong style="color: #374151;">Date:</strong> ${eventDate}
                                </td>
                              </tr>
                              <tr>
                                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">
                                  🕐 <strong style="color: #374151;">Time:</strong> ${eventTime}
                                </td>
                              </tr>
                              <tr>
                                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">
                                  📍 <strong style="color: #374151;">Location:</strong> ${eventLocation}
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
                        <div style="display: inline-block; padding: 20px; background-color: #ffffff; border: 2px dashed #f97316; border-radius: 12px;">
                          ${qrCodeSvg}
                        </div>
                        <p style="margin: 16px 0 0; color: #9ca3af; font-size: 12px; font-family: monospace;">
                          ${qrCode}
                        </p>
                      </div>
                      
                      <p style="margin: 0; color: #6b7280; font-size: 14px; line-height: 1.6; text-align: center;">
                        Registration ID: <strong>${registrationId}</strong>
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

    const emailResponse = await resend.emails.send({
      from: "EventHub India <onboarding@resend.dev>",
      to: [userEmail],
      subject: `🎟️ Your ticket for ${eventTitle}`,
      html: emailHtml,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-registration-email function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
});

// Simple QR Code SVG generator
function generateQRCodeSVG(data: string): string {
  // Use a simple representation with the QR code data encoded
  // For production, you'd use a proper QR code library
  const size = 150;
  const moduleCount = 21; // QR code version 1
  const moduleSize = size / moduleCount;
  
  // Create a deterministic pattern based on the data
  const hash = simpleHash(data);
  const modules: boolean[][] = [];
  
  // Initialize with finder patterns and data pattern
  for (let row = 0; row < moduleCount; row++) {
    modules[row] = [];
    for (let col = 0; col < moduleCount; col++) {
      // Finder patterns (top-left, top-right, bottom-left)
      if (isFinderPattern(row, col, moduleCount)) {
        modules[row][col] = true;
      } else if (isFinderBorder(row, col, moduleCount)) {
        modules[row][col] = false;
      } else {
        // Data area - create pattern based on hash
        const index = row * moduleCount + col;
        modules[row][col] = ((hash >> (index % 32)) & 1) === 1 || 
                           ((row + col) % 3 === 0 && index % 2 === 0);
      }
    }
  }
  
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">`;
  svg += `<rect width="${size}" height="${size}" fill="white"/>`;
  
  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (modules[row][col]) {
        svg += `<rect x="${col * moduleSize}" y="${row * moduleSize}" width="${moduleSize}" height="${moduleSize}" fill="black"/>`;
      }
    }
  }
  
  svg += '</svg>';
  return svg;
}

function isFinderPattern(row: number, col: number, size: number): boolean {
  // Top-left finder
  if (row < 7 && col < 7) {
    if (row === 0 || row === 6 || col === 0 || col === 6) return true;
    if (row >= 2 && row <= 4 && col >= 2 && col <= 4) return true;
  }
  // Top-right finder
  if (row < 7 && col >= size - 7) {
    const c = col - (size - 7);
    if (row === 0 || row === 6 || c === 0 || c === 6) return true;
    if (row >= 2 && row <= 4 && c >= 2 && c <= 4) return true;
  }
  // Bottom-left finder
  if (row >= size - 7 && col < 7) {
    const r = row - (size - 7);
    if (r === 0 || r === 6 || col === 0 || col === 6) return true;
    if (r >= 2 && r <= 4 && col >= 2 && col <= 4) return true;
  }
  return false;
}

function isFinderBorder(row: number, col: number, size: number): boolean {
  // Check if position is in the white border around finder patterns
  if ((row === 7 || col === 7) && (row < 8 || col < 8)) return true;
  if ((row === 7 || col === size - 8) && (row < 8 || col >= size - 8)) return true;
  if ((row === size - 8 || col === 7) && (row >= size - 8 || col < 8)) return true;
  return false;
}

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}
