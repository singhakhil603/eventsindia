import { useEffect, useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  Calendar,
  MapPin,
  Clock,
  Download,
  CheckCircle,
  Ticket,
  User,
  Phone,
  Mail,
  Loader2,
  ChevronLeft,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import Layout from "@/components/layout/Layout";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/mixpanel";

interface TicketDetails {
  id: string;
  qr_code: string;
  guest_name: string | null;
  guest_email: string | null;
  guest_phone: string | null;
  checked_in: boolean;
  event: {
    id: string;
    title: string;
    start_date: string;
    location: string | null;
  };
  ticket: {
    id: string;
    name: string;
    price: number;
  } | null;
}

const TicketConfirmation = () => {
  const { registrationId } = useParams();
  const [searchParams] = useSearchParams();
  const [ticket, setTicket] = useState<TicketDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTicket = async () => {
      if (!registrationId) {
        setError("Invalid ticket link");
        setIsLoading(false);
        return;
      }

      try {
        const { data: registration, error: regError } = await supabase
          .from("registrations")
          .select(`
            id,
            qr_code,
            guest_name,
            guest_email,
            guest_phone,
            checked_in,
            payment_status,
            event_id,
            ticket_id
          `)
          .eq("id", registrationId)
          .eq("payment_status", "completed")
          .maybeSingle();

        if (regError) throw regError;

        if (!registration) {
          setError("Ticket not found or payment incomplete");
          setIsLoading(false);
          return;
        }

        // Fetch event details
        const { data: event, error: eventError } = await supabase
          .from("events")
          .select("id, title, start_date, location")
          .eq("id", registration.event_id)
          .single();

        if (eventError) throw eventError;

        // Fetch ticket details if available
        let ticketData = null;
        if (registration.ticket_id) {
          const { data: ticketInfo } = await supabase
            .from("tickets")
            .select("id, name, price")
            .eq("id", registration.ticket_id)
            .single();
          ticketData = ticketInfo;
        }

        setTicket({
          id: registration.id,
          qr_code: registration.qr_code,
          guest_name: registration.guest_name,
          guest_email: registration.guest_email,
          guest_phone: registration.guest_phone,
          checked_in: registration.checked_in,
          event,
          ticket: ticketData,
        });

        track("Ticket Viewed", {
          event_id: event.id,
          event_title: event.title,
          registration_id: registration.id,
          ticket_name: ticketData?.name,
          ticket_price: ticketData?.price,
          checked_in: registration.checked_in,
        });
      } catch (err: any) {
        console.error("Error fetching ticket:", err);
        setError("Unable to load ticket details");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTicket();
  }, [registrationId]);

  const downloadQRCode = () => {
    if (!ticket?.qr_code) return;

    const svg = document.getElementById("qr-code-svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);

      const pngFile = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = `ticket-${ticket.event.title.replace(/\s+/g, "-").toLowerCase()}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="container flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (error || !ticket) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <h1 className="text-2xl font-bold text-foreground">Ticket Not Found</h1>
          <p className="mt-2 text-muted-foreground">
            {error || "The ticket you're looking for doesn't exist or payment is incomplete."}
          </p>
          <Button asChild className="mt-4">
            <Link to="/events">Browse Events</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container max-w-2xl py-8">
        <Button variant="ghost" size="sm" asChild className="mb-6">
          <Link to="/events">
            <ChevronLeft className="mr-1 h-4 w-4" />
            Browse Events
          </Link>
        </Button>

        <Card className="overflow-hidden">
          <div className="bg-primary p-6 text-center text-primary-foreground">
            <CheckCircle className="mx-auto mb-4 h-16 w-16" />
            <h1 className="text-2xl font-bold">Your Ticket</h1>
            <p className="mt-2 opacity-90">
              {ticket.checked_in ? "Already checked in" : "Ready for check-in"}
            </p>
          </div>

          <CardContent className="p-6">
            {/* Attendee Info */}
            {ticket.guest_name && (
              <div className="mb-6 rounded-lg border border-border bg-muted/50 p-4">
                <h3 className="mb-2 font-semibold text-foreground">Attendee Details</h3>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span>{ticket.guest_name}</span>
                  </div>
                  {ticket.guest_email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      <span>{ticket.guest_email}</span>
                    </div>
                  )}
                  {ticket.guest_phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      <span>{ticket.guest_phone}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Event Details */}
            <div className="mb-6 rounded-lg border border-border bg-muted/50 p-4">
              <h2 className="mb-3 font-serif text-xl font-bold text-foreground">
                {ticket.event.title}
              </h2>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" />
                  <span>{format(new Date(ticket.event.start_date), "EEEE, MMMM d, yyyy")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  <span>{format(new Date(ticket.event.start_date), "h:mm a")}</span>
                </div>
                {ticket.event.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>{ticket.event.location}</span>
                  </div>
                )}
              </div>
            </div>

            {/* QR Code */}
            <div className="mb-6 flex flex-col items-center">
              <p className="mb-4 text-center text-sm text-muted-foreground">
                Show this QR code at the venue for check-in
              </p>
              <div className="rounded-xl border-2 border-dashed border-primary/30 bg-background p-6">
                <QRCodeSVG
                  id="qr-code-svg"
                  value={ticket.qr_code}
                  size={200}
                  level="H"
                  includeMargin
                />
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                Registration ID: {ticket.qr_code}
              </p>
            </div>

            {/* Ticket Info */}
            {ticket.ticket && (
              <div className="mb-6 flex items-center justify-between rounded-lg border border-border p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                    <Ticket className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">{ticket.ticket.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {ticket.ticket.price === 0 ? "Free" : `₹${ticket.ticket.price}`}
                    </p>
                  </div>
                </div>
                <Badge variant={ticket.checked_in ? "secondary" : "default"}>
                  {ticket.checked_in ? "Checked In" : "Confirmed"}
                </Badge>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <Button onClick={downloadQRCode} variant="outline" className="w-full">
                <Download className="mr-2 h-4 w-4" />
                Download Ticket
              </Button>
              <Button asChild className="w-full">
                <Link to={`/events/${ticket.event.id}`}>View Event Details</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default TicketConfirmation;
