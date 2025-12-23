import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { 
  Calendar, 
  MapPin, 
  Clock, 
  IndianRupee,
  ChevronLeft,
  Download,
  CheckCircle,
  Ticket,
  User,
  Loader2
} from "lucide-react";
import { calculatePlatformFee, calculateTotalAmount } from "@/lib/platformFees";

declare global {
  interface Window {
    Razorpay: any;
  }
}
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/layout/Layout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

interface EventData {
  id: string;
  title: string;
  description: string | null;
  banner_url: string | null;
  start_date: string;
  end_date: string | null;
  location: string | null;
  location_type: string;
  category: string | null;
}

interface TicketData {
  id: string;
  name: string;
  price: number;
  description: string | null;
  ticket_type: string;
  quantity: number | null;
  sold_count: number;
}

interface RegistrationData {
  id: string;
  qr_code: string;
  event_id: string;
  ticket_id: string | null;
  payment_status: string;
}

const EventRegistration = () => {
  const { id } = useParams();
  const { toast } = useToast();
  const { user } = useAuth();
  
  const [selectedTicket, setSelectedTicket] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingEvent, setIsLoadingEvent] = useState(true);
  const [registration, setRegistration] = useState<RegistrationData | null>(null);
  const [existingRegistration, setExistingRegistration] = useState<RegistrationData | null>(null);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);
  const [event, setEvent] = useState<EventData | null>(null);
  const [tickets, setTickets] = useState<TicketData[]>([]);

  // Fetch event and tickets from database
  useEffect(() => {
    const fetchEventData = async () => {
      if (!id) return;
      
      setIsLoadingEvent(true);
      
      // Fetch event
      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select("id, title, description, banner_url, start_date, end_date, location, location_type, category")
        .eq("id", id)
        .maybeSingle();
      
      if (eventError || !eventData) {
        console.error("Error fetching event:", eventError);
        setIsLoadingEvent(false);
        return;
      }
      
      setEvent(eventData);
      
      // Fetch tickets for this event
      const { data: ticketsData, error: ticketsError } = await supabase
        .from("tickets")
        .select("id, name, price, description, ticket_type, quantity, sold_count")
        .eq("event_id", id);
      
      if (ticketsError) {
        console.error("Error fetching tickets:", ticketsError);
      } else {
        setTickets(ticketsData || []);
      }
      
      setIsLoadingEvent(false);
    };
    
    fetchEventData();
  }, [id]);

  // Load Razorpay script
  useEffect(() => {
    if (document.getElementById("razorpay-script")) {
      setRazorpayLoaded(true);
      return;
    }
    
    const script = document.createElement("script");
    script.id = "razorpay-script";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => setRazorpayLoaded(true);
    document.body.appendChild(script);
  }, []);

  // Check for existing registration
  useEffect(() => {
    const checkExistingRegistration = async () => {
      if (!user || !id) return;
      
      const { data: profile } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      
      if (!profile) return;
      
      const { data: reg } = await supabase
        .from("registrations")
        .select("id, qr_code, event_id, ticket_id, payment_status")
        .eq("event_id", id)
        .eq("user_id", profile.id)
        .eq("payment_status", "completed")
        .maybeSingle();
      
      if (reg) {
        setExistingRegistration(reg);
      }
    };
    
    checkExistingRegistration();
  }, [user, id]);

  // Determine if event is free (has only free tickets or no paid tickets)
  const isFreeEvent = tickets.length === 0 || tickets.every(t => t.ticket_type === "free" || t.price === 0);

  if (isLoadingEvent) {
    return (
      <Layout>
        <div className="container flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!event) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <h1 className="text-2xl font-bold text-foreground">Event not found</h1>
          <p className="mt-2 text-muted-foreground">
            The event you're looking for doesn't exist or has been removed.
          </p>
          <Button asChild className="mt-4">
            <Link to="/events">Browse Events</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  const sendConfirmationEmail = async (reg: RegistrationData) => {
    if (!user || !event) return;
    
    try {
      const { error } = await supabase.functions.invoke("send-registration-email", {
        body: {
          registrationId: reg.id,
          eventId: event.id,
          eventTitle: event.title,
          eventDate: format(new Date(event.start_date), "EEEE, MMMM d, yyyy"),
          eventTime: format(new Date(event.start_date), "h:mm a"),
          eventLocation: event.location,
          qrCode: reg.qr_code,
          userEmail: user.email,
          userName: user.user_metadata?.name || user.email?.split("@")[0] || "Attendee",
        },
      });

      if (error) {
        console.error("Failed to send confirmation email:", error);
      } else {
        console.log("Confirmation email sent successfully");
      }
    } catch (error) {
      console.error("Error sending confirmation email:", error);
    }
  };

  const handleFreeRegistration = async () => {
    if (!user) {
      toast({
        title: "Please log in",
        description: "You need to be logged in to register for events.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    
    try {
      // Use edge function for secure server-side QR code generation
      const { data, error } = await supabase.functions.invoke("register-free-event", {
        body: {
          eventId: id,
          ticketId: selectedTicket || null,
        },
      });

      if (error) throw error;
      if (!data || !data.success) {
        throw new Error(data?.error || "Registration failed");
      }

      const reg: RegistrationData = {
        id: data.registrationId,
        qr_code: data.qrCode,
        event_id: data.eventId,
        ticket_id: data.ticketId,
        payment_status: "completed",
      };
      
      setRegistration(reg);
      
      // Send confirmation email
      await sendConfirmationEmail(reg);
      
      toast({
        title: "Registration successful!",
        description: "Your ticket has been generated and emailed to you.",
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      toast({
        title: "Registration failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePaidRegistration = async () => {
    if (!selectedTicket) {
      toast({
        title: "Select a ticket",
        description: "Please select a ticket type to continue.",
        variant: "destructive",
      });
      return;
    }

    if (!user) {
      toast({
        title: "Please log in",
        description: "You need to be logged in to purchase tickets.",
        variant: "destructive",
      });
      return;
    }

    if (!razorpayLoaded || !window.Razorpay) {
      toast({
        title: "Loading payment gateway",
        description: "Please wait a moment and try again.",
        variant: "destructive",
      });
      return;
    }

    const ticket = tickets.find(t => t.id === selectedTicket);
    if (!ticket) return;

    setIsLoading(true);

    try {
      // Get session token for auth
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Session expired. Please log in again.");
      }

      // Calculate total with platform fee
      const platformFee = calculatePlatformFee(ticket.price);
      const totalAmount = calculateTotalAmount(ticket.price);

      // Create Razorpay order via edge function
      const { data, error } = await supabase.functions.invoke("razorpay-create-order", {
        body: {
          ticketId: selectedTicket,
          eventId: id,
          ticketPrice: ticket.price,
          platformFee: platformFee,
          amount: totalAmount,
          currency: "INR",
        },
      });
      if (error) throw error;
      if (!data || !data.orderId) throw new Error("Failed to create payment order");

      // Open Razorpay checkout
      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: event?.title || "Event Registration",
        description: `${ticket.name} - ${event?.title}`,
        order_id: data.orderId,
        prefill: {
          name: data.prefill?.name || "",
          email: data.prefill?.email || user.email || "",
        },
        theme: {
          color: "#8B4513",
        },
        handler: async function (response: any) {
          // Verify payment on backend
          try {
            const { data: verifyData, error: verifyError } = await supabase.functions.invoke(
              "razorpay-verify-payment",
              {
                body: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  registration_id: data.registrationId,
                },
              }
            );

            if (verifyError) throw verifyError;

            if (verifyData?.success) {
              const regData: RegistrationData = {
                id: verifyData.registrationId,
                qr_code: verifyData.qrCode,
                event_id: verifyData.eventId,
                ticket_id: selectedTicket,
                payment_status: "completed",
              };
              setRegistration(regData);
              
              // Send confirmation email
              await sendConfirmationEmail(regData);

              toast({
                title: "Payment successful!",
                description: "Your ticket has been generated and emailed to you.",
              });
            } else {
              throw new Error("Payment verification failed");
            }
          } catch (err: any) {
            console.error("Verification error:", err);
            toast({
              title: "Payment verification issue",
              description: "Payment received but verification pending. Contact support if needed.",
              variant: "destructive",
            });
          }
        },
        modal: {
          ondismiss: function () {
            setIsLoading(false);
            toast({
              title: "Payment cancelled",
              description: "You cancelled the payment. No charges were made.",
            });
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on("payment.failed", function (response: any) {
        console.error("Payment failed:", response.error);
        setIsLoading(false);
        toast({
          title: "Payment failed",
          description: response.error?.description || "Something went wrong. Please try again.",
          variant: "destructive",
        });
      });

      razorpay.open();
    } catch (error: any) {
      console.error("Payment initiation error:", error);
      setIsLoading(false);
      toast({
        title: "Payment error",
        description: error.message || "Failed to initiate payment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const downloadQRCode = () => {
    const qrData = registration?.qr_code || existingRegistration?.qr_code;
    if (!qrData) return;
    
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
      downloadLink.download = `ticket-${event.title.replace(/\s+/g, "-").toLowerCase()}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    
    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  // Show existing registration / confirmation
  const currentRegistration = registration || existingRegistration;
  if (currentRegistration) {
    return (
      <Layout>
        <div className="container max-w-2xl py-8">
          <Card className="overflow-hidden">
            <div className="bg-primary p-6 text-center text-primary-foreground">
              <CheckCircle className="mx-auto mb-4 h-16 w-16" />
              <h1 className="text-2xl font-bold">Registration Confirmed!</h1>
              <p className="mt-2 opacity-90">Your ticket is ready</p>
            </div>
            
            <CardContent className="p-6">
              {/* Event Details */}
              <div className="mb-6 rounded-lg border border-border bg-muted/50 p-4">
                <h2 className="mb-3 font-serif text-xl font-bold text-foreground">
                  {event.title}
                </h2>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    <span>{format(new Date(event.start_date), "EEEE, MMMM d, yyyy")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>{format(new Date(event.start_date), "h:mm a")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>{event.location}</span>
                  </div>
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
                    value={currentRegistration.qr_code}
                    size={200}
                    level="H"
                    includeMargin
                    className="rounded-lg"
                  />
                </div>
                <p className="mt-3 font-mono text-xs text-muted-foreground">
                  {currentRegistration.qr_code}
                </p>
              </div>

              <Separator className="my-6" />

              {/* Actions */}
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button onClick={downloadQRCode} className="flex-1">
                  <Download className="mr-2 h-4 w-4" />
                  Download Ticket
                </Button>
                <Button variant="outline" asChild className="flex-1">
                  <Link to={`/events/${id}`}>
                    View Event Details
                  </Link>
                </Button>
              </div>

              <p className="mt-4 text-center text-xs text-muted-foreground">
                A confirmation email has been sent to your registered email address.
              </p>
            </CardContent>
          </Card>

          <div className="mt-6 text-center">
            <Button variant="link" asChild>
              <Link to="/events">
                <ChevronLeft className="mr-1 h-4 w-4" />
                Browse more events
              </Link>
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container max-w-4xl py-8">
        <Button variant="ghost" size="sm" asChild className="mb-6">
          <Link to={`/events/${id}`}>
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back to event
          </Link>
        </Button>

        <div className="grid gap-8 lg:grid-cols-5">
          {/* Registration Form */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-primary" />
                  Register for Event
                </CardTitle>
                <CardDescription>
                  Complete your registration for {event.title}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {!user ? (
                  <div className="rounded-lg border border-border bg-muted/50 p-6 text-center">
                    <User className="mx-auto mb-3 h-12 w-12 text-muted-foreground" />
                    <h3 className="mb-2 font-semibold text-foreground">Login Required</h3>
                    <p className="mb-4 text-sm text-muted-foreground">
                      Please log in to register for this event
                    </p>
                    <Button asChild>
                      <Link to="/auth/login">Log In</Link>
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* User Info */}
                    <div className="rounded-lg border border-border bg-muted/50 p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{user.email}</p>
                          <p className="text-sm text-muted-foreground">Logged in</p>
                        </div>
                      </div>
                    </div>

                    {/* Ticket Selection */}
                    {!isFreeEvent && tickets.length > 0 && (
                      <div>
                        <Label className="mb-3 block text-base font-medium">Select Ticket</Label>
                        <RadioGroup
                          value={selectedTicket}
                          onValueChange={setSelectedTicket}
                          className="space-y-3"
                        >
                          {tickets.map((ticket) => {
                            const remainingSeats = ticket.quantity !== null 
                              ? ticket.quantity - ticket.sold_count 
                              : null;
                            const isSoldOut = remainingSeats !== null && remainingSeats <= 0;
                            
                            return (
                              <div
                                key={ticket.id}
                                className={`relative flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                                  isSoldOut
                                    ? "border-border bg-muted/30 opacity-60 cursor-not-allowed"
                                    : selectedTicket === ticket.id
                                    ? "border-primary bg-primary/5"
                                    : "border-border hover:border-primary/50"
                                }`}
                              >
                                <RadioGroupItem 
                                  value={ticket.id} 
                                  id={ticket.id} 
                                  className="mt-1" 
                                  disabled={isSoldOut}
                                />
                                <Label htmlFor={ticket.id} className={`flex-1 ${isSoldOut ? "cursor-not-allowed" : "cursor-pointer"}`}>
                                  <div className="flex items-center justify-between">
                                    <span className="font-medium text-foreground">{ticket.name}</span>
                                    <span className="flex items-center font-semibold text-primary">
                                      <IndianRupee className="h-4 w-4" />
                                      {ticket.price.toLocaleString()}
                                    </span>
                                  </div>
                                  <p className="mt-1 text-sm text-muted-foreground">
                                    {ticket.description}
                                  </p>
                                  {remainingSeats !== null && (
                                    <p className={`mt-1 text-xs ${isSoldOut ? "text-destructive" : remainingSeats < 10 ? "text-amber-600" : "text-muted-foreground"}`}>
                                      {isSoldOut 
                                        ? "Sold out" 
                                        : `${remainingSeats} seat${remainingSeats === 1 ? "" : "s"} remaining`}
                                    </p>
                                  )}
                                </Label>
                              </div>
                            );
                          })}
                        </RadioGroup>
                      </div>
                    )}

                    {/* Register Button */}
                    {isFreeEvent ? (
                      <Button
                        size="lg"
                        className="w-full"
                        onClick={handleFreeRegistration}
                        disabled={isLoading}
                      >
                        {isLoading ? "Registering..." : "Complete Free Registration"}
                      </Button>
                    ) : (
                      <Button
                        size="lg"
                        className="w-full"
                        onClick={handlePaidRegistration}
                        disabled={!selectedTicket || isLoading || !razorpayLoaded}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Processing Payment...
                          </>
                        ) : (
                          "Proceed to Payment"
                        )}
                      </Button>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-2">
            <Card className="sticky top-20">
              <CardHeader>
                <CardTitle className="text-lg">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <img
                  src={event.banner_url || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80"}
                  alt={event.title}
                  className="aspect-video w-full rounded-lg object-cover"
                />
                
                <div>
                  <h3 className="font-semibold text-foreground">{event.title}</h3>
                  <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      <span>{format(new Date(event.start_date), "MMM d, yyyy")}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span>{format(new Date(event.start_date), "h:mm a")}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      <span className="line-clamp-1">{event.location}</span>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Ticket</span>
                    <span className="text-foreground">
                      {isFreeEvent ? (
                        <Badge variant="secondary">Free</Badge>
                      ) : selectedTicket ? (
                        tickets.find(t => t.id === selectedTicket)?.name || "-"
                      ) : (
                        "-"
                      )}
                    </span>
                  </div>
                  {!isFreeEvent && selectedTicket && (
                    <>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Ticket Price</span>
                        <span className="flex items-center text-foreground">
                          <IndianRupee className="h-3 w-3" />
                          {tickets.find(t => t.id === selectedTicket)?.price.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Platform Fee</span>
                        <span className="flex items-center text-foreground">
                          <IndianRupee className="h-3 w-3" />
                          {calculatePlatformFee(tickets.find(t => t.id === selectedTicket)?.price || 0).toLocaleString()}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <Separator />

                <div className="flex justify-between font-semibold">
                  <span className="text-foreground">Total</span>
                  <span className="flex items-center text-primary">
                    {isFreeEvent ? (
                      "Free"
                    ) : selectedTicket ? (
                      <>
                        <IndianRupee className="h-4 w-4" />
                        {calculateTotalAmount(tickets.find(t => t.id === selectedTicket)?.price || 0).toLocaleString()}
                      </>
                    ) : (
                      "-"
                    )}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default EventRegistration;
