import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle, XCircle, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import Layout from "@/components/layout/Layout";
import QRScanner from "@/components/scanner/QRScanner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface CheckInResult {
  success: boolean;
  message: string;
  attendee?: {
    name: string;
    email: string;
    ticketName: string;
  };
}

interface Event {
  id: string;
  title: string;
}

const Scanner = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [myEvents, setMyEvents] = useState<Event[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [checkInResult, setCheckInResult] = useState<CheckInResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recentCheckIns, setRecentCheckIns] = useState<Array<{ name: string; time: string }>>([]);

  // Fetch events hosted by the user
  useEffect(() => {
    const fetchMyEvents = async () => {
      if (!user) return;

      try {
        // Get user's profile id
        const { data: profile } = await supabase
          .from("profiles")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!profile) {
          setLoadingEvents(false);
          return;
        }

        // Get events hosted by this profile
        const { data: events, error } = await supabase
          .from("events")
          .select("id, title")
          .eq("host_id", profile.id)
          .eq("status", "published");

        if (error) throw error;

        setMyEvents(events || []);
        if (events && events.length > 0) {
          setSelectedEventId(events[0].id);
        }
      } catch (error) {
        console.error("Error fetching events:", error);
        toast.error("Failed to load your events");
      } finally {
        setLoadingEvents(false);
      }
    };

    if (!authLoading) {
      fetchMyEvents();
    }
  }, [user, authLoading]);

  const handleScan = async (qrCode: string) => {
    if (isProcessing || !selectedEventId) return;

    setIsProcessing(true);
    setCheckInResult(null);

    try {
      console.log("Processing check-in for QR:", qrCode);

      // Find registration by QR code
      const { data: registration, error: regError } = await supabase
        .from("registrations")
        .select(`
          id,
          qr_code,
          checked_in,
          checked_in_at,
          event_id,
          user_id,
          ticket_id,
          profiles:user_id (name, email),
          tickets:ticket_id (name)
        `)
        .eq("qr_code", qrCode)
        .eq("event_id", selectedEventId)
        .maybeSingle();

      if (regError) {
        console.error("Error fetching registration:", regError);
        throw new Error("Failed to verify ticket");
      }

      if (!registration) {
        setCheckInResult({
          success: false,
          message: "Invalid QR code or ticket not found for this event",
        });
        toast.error("Invalid ticket");
        return;
      }

      if (registration.checked_in) {
        const checkInTime = registration.checked_in_at 
          ? new Date(registration.checked_in_at).toLocaleTimeString()
          : "earlier";
        
        setCheckInResult({
          success: false,
          message: `Already checked in at ${checkInTime}`,
          attendee: {
            name: registration.profiles?.name || "Unknown",
            email: registration.profiles?.email || "",
            ticketName: registration.tickets?.name || "General",
          },
        });
        toast.warning("Already checked in");
        return;
      }

      // Update registration to checked in
      const { error: updateError } = await supabase
        .from("registrations")
        .update({
          checked_in: true,
          checked_in_at: new Date().toISOString(),
        })
        .eq("id", registration.id);

      if (updateError) {
        console.error("Error updating registration:", updateError);
        throw new Error("Failed to check in");
      }

      const attendeeName = registration.profiles?.name || "Attendee";
      
      setCheckInResult({
        success: true,
        message: "Successfully checked in!",
        attendee: {
          name: attendeeName,
          email: registration.profiles?.email || "",
          ticketName: registration.tickets?.name || "General",
        },
      });

      // Add to recent check-ins
      setRecentCheckIns((prev) => [
        { name: attendeeName, time: new Date().toLocaleTimeString() },
        ...prev.slice(0, 4),
      ]);

      toast.success(`${attendeeName} checked in!`);
    } catch (error) {
      console.error("Check-in error:", error);
      setCheckInResult({
        success: false,
        message: error instanceof Error ? error.message : "Check-in failed",
      });
      toast.error("Check-in failed");
    } finally {
      setIsProcessing(false);
      // Clear result after 3 seconds
      setTimeout(() => setCheckInResult(null), 3000);
    }
  };

  if (authLoading || loadingEvents) {
    return (
      <Layout>
        <div className="container py-8 flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </Layout>
    );
  }

  if (!user) {
    return (
      <Layout>
        <div className="container py-8 text-center">
          <p className="text-muted-foreground">Please sign in to use the scanner.</p>
          <Button className="mt-4" onClick={() => navigate("/auth/login")}>
            Sign In
          </Button>
        </div>
      </Layout>
    );
  }

  if (myEvents.length === 0) {
    return (
      <Layout>
        <div className="container py-8">
          <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
          <Card className="max-w-md mx-auto text-center">
            <CardContent className="py-8">
              <p className="text-muted-foreground mb-4">
                You don't have any published events to scan check-ins for.
              </p>
              <Button onClick={() => navigate("/create-event")}>Create an Event</Button>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container py-8 max-w-2xl">
        <Button variant="ghost" onClick={() => navigate("/dashboard")} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <div className="mb-6">
          <h1 className="font-serif text-3xl font-bold text-foreground">QR Check-in Scanner</h1>
          <p className="mt-1 text-muted-foreground">
            Scan attendee QR codes to check them in
          </p>
        </div>

        {/* Event Selector */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Select Event</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedEventId} onValueChange={setSelectedEventId}>
              <SelectTrigger>
                <SelectValue placeholder="Select an event" />
              </SelectTrigger>
              <SelectContent>
                {myEvents.map((event) => (
                  <SelectItem key={event.id} value={event.id}>
                    {event.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Scanner */}
        <div className="mb-6">
          <QRScanner
            onScan={handleScan}
            onError={(error) => toast.error(error)}
          />
        </div>

        {/* Check-in Result */}
        {(checkInResult || isProcessing) && (
          <Card className={`mb-6 ${
            checkInResult?.success 
              ? "border-chart-2" 
              : checkInResult 
                ? "border-destructive" 
                : ""
          }`}>
            <CardContent className="py-6">
              {isProcessing ? (
                <div className="flex items-center justify-center gap-3">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span>Processing check-in...</span>
                </div>
              ) : checkInResult && (
                <div className="flex items-center gap-4">
                  {checkInResult.success ? (
                    <CheckCircle className="h-12 w-12 text-chart-2 flex-shrink-0" />
                  ) : (
                    <XCircle className="h-12 w-12 text-destructive flex-shrink-0" />
                  )}
                  <div>
                    <p className={`font-semibold ${
                      checkInResult.success ? "text-chart-2" : "text-destructive"
                    }`}>
                      {checkInResult.message}
                    </p>
                    {checkInResult.attendee && (
                      <div className="mt-2 text-sm text-muted-foreground">
                        <p><strong>{checkInResult.attendee.name}</strong></p>
                        <p>{checkInResult.attendee.email}</p>
                        <Badge variant="secondary" className="mt-1">
                          {checkInResult.attendee.ticketName}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Recent Check-ins */}
        {recentCheckIns.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Check-ins</CardTitle>
              <CardDescription>Last {recentCheckIns.length} attendees</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {recentCheckIns.map((checkIn, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between py-2 border-b border-border last:border-0"
                  >
                    <span className="font-medium">{checkIn.name}</span>
                    <span className="text-sm text-muted-foreground">{checkIn.time}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Scanner;
