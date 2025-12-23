import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
  Ticket,
  Calendar,
  MapPin,
  Loader2,
  QrCode,
  Download,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import Layout from "@/components/layout/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { QRCodeSVG } from "qrcode.react";

interface RegistrationWithEvent {
  id: string;
  qr_code: string;
  checked_in: boolean;
  checked_in_at: string | null;
  payment_status: string;
  created_at: string;
  event: {
    id: string;
    title: string;
    start_date: string;
    location: string | null;
    location_type: string;
    banner_url: string | null;
    status: string;
  };
  ticket: {
    name: string;
    price: number;
    ticket_type: string;
  } | null;
}

const MyTickets = () => {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState<RegistrationWithEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedQR, setSelectedQR] = useState<string | null>(null);

  useEffect(() => {
    const fetchRegistrations = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }

      // Get user's profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!profile) {
        setIsLoading(false);
        return;
      }

      // Fetch registrations with event and ticket details
      const { data, error } = await supabase
        .from("registrations")
        .select(`
          id,
          qr_code,
          checked_in,
          checked_in_at,
          payment_status,
          created_at,
          event:events (
            id,
            title,
            start_date,
            location,
            location_type,
            banner_url,
            status
          ),
          ticket:tickets (
            name,
            price,
            ticket_type
          )
        `)
        .eq("user_id", profile.id)
        .eq("payment_status", "completed")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching registrations:", error);
      } else {
        // Transform data to match our interface
        const transformedData = (data || []).map((reg: any) => ({
          ...reg,
          event: reg.event,
          ticket: reg.ticket,
        }));
        setRegistrations(transformedData);
      }

      setIsLoading(false);
    };

    fetchRegistrations();
  }, [user]);

  const getStatusBadge = (registration: RegistrationWithEvent) => {
    const eventDate = new Date(registration.event.start_date);
    const now = new Date();

    if (registration.checked_in) {
      return <Badge className="bg-chart-2 text-chart-2-foreground">Checked In</Badge>;
    }
    if (eventDate < now) {
      return <Badge variant="secondary">Event Ended</Badge>;
    }
    return <Badge variant="outline">Upcoming</Badge>;
  };

  if (!user) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <Ticket className="mx-auto h-12 w-12 text-muted-foreground" />
          <h1 className="mt-4 text-2xl font-bold text-foreground">Sign in to view your tickets</h1>
          <p className="mt-2 text-muted-foreground">
            You need to be logged in to see your event registrations.
          </p>
          <Button asChild className="mt-4">
            <Link to="/auth/login">Sign In</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-foreground">My Tickets</h1>
          <p className="mt-2 text-muted-foreground">
            View all your event registrations and QR codes
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : registrations.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Ticket className="mx-auto h-12 w-12 text-muted-foreground" />
              <h2 className="mt-4 text-xl font-semibold text-foreground">No tickets yet</h2>
              <p className="mt-2 text-muted-foreground">
                You haven't registered for any events yet. Browse events to find something exciting!
              </p>
              <Button asChild className="mt-4">
                <Link to="/events">Browse Events</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {registrations.map((registration) => (
              <Card key={registration.id} className="overflow-hidden">
                <div className="relative h-32">
                  <img
                    src={registration.event.banner_url || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80"}
                    alt={registration.event.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
                  <div className="absolute bottom-2 left-3 right-3">
                    {getStatusBadge(registration)}
                  </div>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="line-clamp-1 text-lg">
                    {registration.event.title}
                  </CardTitle>
                  <CardDescription className="flex flex-col gap-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(registration.event.start_date), "PPP 'at' p")}
                    </span>
                    {registration.event.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {registration.event.location}
                      </span>
                    )}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Ticket:</span>
                    <span className="font-medium">
                      {registration.ticket?.name || "General Admission"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Price:</span>
                    <span className="font-medium">
                      {registration.ticket?.ticket_type === "free" 
                        ? "Free" 
                        : `₹${registration.ticket?.price || 0}`}
                    </span>
                  </div>
                  
                  <div className="flex gap-2 pt-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          className="flex-1"
                          onClick={() => setSelectedQR(registration.qr_code)}
                        >
                          <QrCode className="mr-1 h-4 w-4" />
                          View QR
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>{registration.event.title}</DialogTitle>
                          <DialogDescription>
                            Show this QR code at the event entrance for check-in
                          </DialogDescription>
                        </DialogHeader>
                        <div className="flex flex-col items-center gap-4 py-4">
                          <div className="rounded-lg bg-white p-4">
                            <QRCodeSVG 
                              value={registration.qr_code} 
                              size={200}
                              level="H"
                            />
                          </div>
                          <p className="text-center text-sm text-muted-foreground">
                            Registration ID: {registration.id.slice(0, 8)}...
                          </p>
                          {registration.checked_in && (
                            <Badge className="bg-chart-2">
                              ✓ Checked in at {format(new Date(registration.checked_in_at!), "p")}
                            </Badge>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Button variant="outline" size="icon" asChild>
                      <Link to={`/events/${registration.event.id}`}>
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default MyTickets;
