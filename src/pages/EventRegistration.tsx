import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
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
  Phone,
  Mail,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/layout/Layout";
import { useEvent } from "@/hooks/useEvents";
import { supabase } from "@/integrations/supabase/client";
import { track, identify, setPeople } from "@/lib/mixpanel";

interface RegistrationData {
  id: string;
  qr_code: string;
  event_id: string;
  ticket_id: string | null;
  name: string;
  email: string;
  phone: string;
}

const EventRegistration = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [selectedTicket, setSelectedTicket] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [registration, setRegistration] = useState<RegistrationData | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [formErrors, setFormErrors] = useState<{ name?: string; email?: string; phone?: string }>({});

  const { data: event, isLoading: eventLoading } = useEvent(id || "");

  if (eventLoading) {
    return (
      <Layout>
        <div className="container flex justify-center py-16">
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

  const isFreeEvent = event.tickets.every(t => t.ticket_type === "free" || t.price === 0);

  const validateForm = (): boolean => {
    const errors: typeof formErrors = {};

    if (!name.trim()) {
      errors.name = "Name is required";
    }

    if (!email.trim()) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = "Please enter a valid email";
    }

    if (!phone.trim()) {
      errors.phone = "Phone number is required";
    } else if (!/^[0-9]{10}$/.test(phone.replace(/\D/g, ''))) {
      errors.phone = "Please enter a valid 10-digit phone number";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleRegistration = async () => {
    if (!validateForm()) return;


    if (!isFreeEvent && !selectedTicket) {
      toast({
        title: "Select a ticket",
        description: "Please select a ticket type to continue.",
        variant: "destructive",
      });
      return;
    }

    const ticketId = selectedTicket || event.tickets[0]?.id || null;
    const selectedTicketData = event.tickets.find(t => t.id === ticketId);

    track("Registration Started", {
      event_id: event.id,
      event_title: event.title,
      ticket_id: ticketId,
      ticket_name: selectedTicketData?.name,
      ticket_price: selectedTicketData?.price,
      is_free: isFreeEvent,
    });

    identify(email.trim().toLowerCase());
    setPeople({
      $email: email.trim().toLowerCase(),
      $name: name.trim(),
      phone: phone.trim(),
    });

    setIsLoading(true);

    try {
      // Load Razorpay script first if needed
      if (!isFreeEvent) {
        const res = await loadRazorpayScript();
        if (!res) {
          throw new Error("Razorpay SDK failed to load. Are you online?");
        }
      }

      // Call edge function for free event registration
      if (isFreeEvent) {
        const { data, error } = await supabase.functions.invoke('register-free-event', {
          body: {
            eventId: event.id,
            ticketId,
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
          },
        });

        if (error) throw error;

        setRegistration({
          id: data.registrationId,
          qr_code: data.qrCode,
          event_id: event.id,
          ticket_id: ticketId,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
        });

        track("Free Registration Completed", {
          event_id: event.id,
          event_title: event.title,
          ticket_id: ticketId,
          ticket_name: selectedTicketData?.name,
          registration_id: data.registrationId,
        });
      } else {
        // For paid events - create order and redirect to payment
        if (!selectedTicketData) {
          throw new Error("Ticket not found");
        }

        const ticketPrice = Number(selectedTicketData.price);

        track("Payment Initiated", {
          event_id: event.id,
          event_title: event.title,
          ticket_id: ticketId,
          ticket_name: selectedTicketData.name,
          ticket_price: ticketPrice,
          currency: "INR",
        });

        const { data, error } = await supabase.functions.invoke('razorpay-create-order', {
          body: {
            eventId: event.id,
            ticketId,
            amount: ticketPrice,
            currency: 'INR',
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
          },
        });

        if (error) throw error;

        // Open Razorpay checkout
        const options = {
          key: data.keyId,
          amount: data.amount,
          currency: data.currency,
          name: event.title,
          description: `Ticket for ${event.title}`,
          order_id: data.orderId,
          handler: async (response: any) => {
            try {
              // Verify payment
              const { data: verifyData, error: verifyError } = await supabase.functions.invoke('razorpay-verify-payment', {
                body: {
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  registration_id: data.registrationId,
                },
              });

              if (verifyError) throw verifyError;

              track("Payment Completed", {
                event_id: event.id,
                event_title: event.title,
                ticket_id: ticketId,
                ticket_name: selectedTicketData?.name,
                ticket_price: selectedTicketData?.price,
                registration_id: data.registrationId,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
              });

              setRegistration({
                id: data.registrationId,
                qr_code: verifyData.qrCode,
                event_id: event.id,
                ticket_id: ticketId,
                name: name.trim(),
                email: email.trim().toLowerCase(),
                phone: phone.trim(),
              });

              toast({
                title: "Payment successful!",
                description: "Your ticket has been generated.",
                action: (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/ticket/${data.registrationId}`)}
                  >
                    View Ticket
                  </Button>
                ),
              });
            } catch (verifyErr: any) {
              console.error("Payment verification error:", verifyErr);
              track("Payment Failed", {
                event_id: event.id,
                event_title: event.title,
                ticket_id: ticketId,
                ticket_name: selectedTicketData?.name,
                error: verifyErr.message || "Verification failed",
                stage: "verification",
              });
              toast({
                title: "Payment verification failed",
                description: "Please contact support with your payment details.",
                variant: "destructive",
              });
            }
          },
          modal: {
            ondismiss: () => {
              track("Payment Cancelled", {
                event_id: event.id,
                event_title: event.title,
                ticket_id: ticketId,
                ticket_name: selectedTicketData?.name,
              });
              toast({
                title: "Payment cancelled",
                description: "Your ticket has not been reserved.",
                variant: "destructive",
              });
              setIsLoading(false);
            },
          },
          prefill: {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            contact: phone.trim(),
          },
          theme: { color: '#E85D04' },
        };

        const razorpay = new (window as any).Razorpay(options);
        razorpay.open();
        return; // Don't show success toast yet for paid events
      }

      toast({
        title: "Registration successful!",
        description: "Your ticket has been generated. Check your email for confirmation.",
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      track("Registration Failed", {
        event_id: event.id,
        event_title: event.title,
        ticket_id: ticketId,
        ticket_name: selectedTicketData?.name,
        is_free: isFreeEvent,
        error: error.message || "Unknown error",
      });
      toast({
        title: "Registration failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const downloadQRCode = () => {
    if (!registration?.qr_code) return;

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

  // Show confirmation after registration
  if (registration) {
    const selectedTicketData = event.tickets.find(t => t.id === registration.ticket_id);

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
              {/* Attendee Info */}
              <div className="mb-6 rounded-lg border border-border bg-muted/50 p-4">
                <h3 className="mb-2 font-semibold text-foreground">Attendee Details</h3>
                <div className="space-y-1 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span>{registration.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    <span>{registration.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    <span>{registration.phone}</span>
                  </div>
                </div>
              </div>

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
                    value={registration.qr_code}
                    size={200}
                    level="H"
                    includeMargin
                  />
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  Registration ID: {registration.qr_code}
                </p>
              </div>

              {/* Ticket Info */}
              {selectedTicketData && (
                <div className="mb-6 flex items-center justify-between rounded-lg border border-border p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                      <Ticket className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground">{selectedTicketData.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {selectedTicketData.price === 0 ? "Free" : `₹${selectedTicketData.price}`}
                      </p>
                    </div>
                  </div>
                  <Badge>Confirmed</Badge>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col gap-3">
                <Button onClick={downloadQRCode} variant="outline" className="w-full">
                  <Download className="mr-2 h-4 w-4" />
                  Download Ticket
                </Button>
                <Button asChild className="w-full">
                  <Link to="/events">Browse More Events</Link>
                </Button>
              </div>

              <p className="mt-4 text-center text-xs text-muted-foreground">
                A confirmation email has been sent to {registration.email}
              </p>
            </CardContent>
          </Card>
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
            Back to Event
          </Link>
        </Button>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Registration Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Register for Event</CardTitle>
                <CardDescription>
                  Enter your details to complete registration
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Personal Information */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name *</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="name"
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (formErrors.name) setFormErrors(prev => ({ ...prev, name: undefined }));
                        }}
                        className={`pl-10 ${formErrors.name ? "border-destructive" : ""}`}
                      />
                    </div>
                    {formErrors.name && (
                      <p className="text-sm text-destructive">{formErrors.name}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address *</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (formErrors.email) setFormErrors(prev => ({ ...prev, email: undefined }));
                        }}
                        className={`pl-10 ${formErrors.email ? "border-destructive" : ""}`}
                      />
                    </div>
                    {formErrors.email && (
                      <p className="text-sm text-destructive">{formErrors.email}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number *</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="10-digit mobile number"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (formErrors.phone) setFormErrors(prev => ({ ...prev, phone: undefined }));
                        }}
                        className={`pl-10 ${formErrors.phone ? "border-destructive" : ""}`}
                      />
                    </div>
                    {formErrors.phone && (
                      <p className="text-sm text-destructive">{formErrors.phone}</p>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Ticket Selection (for paid events) */}
                {!isFreeEvent && (
                  <div className="space-y-4">
                    <Label>Select Ticket Type *</Label>
                    <RadioGroup
                      value={selectedTicket}
                      onValueChange={setSelectedTicket}
                      className="space-y-3"
                    >
                      {event.tickets.map((ticket) => {
                        const remainingSeats = ticket.quantity !== null
                          ? ticket.quantity - ticket.sold_count
                          : null;
                        const isSoldOut = remainingSeats !== null && remainingSeats <= 0;

                        return (
                          <Label
                            key={ticket.id}
                            htmlFor={ticket.id}
                            className={`flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors ${selectedTicket === ticket.id
                              ? "border-primary bg-primary/5"
                              : isSoldOut
                                ? "border-border bg-muted/30 opacity-60 cursor-not-allowed"
                                : "border-border hover:border-primary"
                              }`}
                          >
                            <div className="flex items-center gap-3">
                              <RadioGroupItem
                                value={ticket.id}
                                id={ticket.id}
                                disabled={isSoldOut}
                              />
                              <div>
                                <p className="font-medium text-foreground">{ticket.name}</p>
                                <p className="text-sm text-muted-foreground">{ticket.description}</p>
                                {remainingSeats !== null && !isSoldOut && (
                                  <p className={`text-xs ${remainingSeats < 10 ? "text-amber-600" : "text-muted-foreground"}`}>
                                    {remainingSeats} seats remaining
                                  </p>
                                )}
                                {isSoldOut && (
                                  <p className="text-xs text-destructive">Sold out</p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center font-semibold text-primary">
                              {ticket.price === 0 ? (
                                "Free"
                              ) : (
                                <>
                                  <IndianRupee className="h-4 w-4" />
                                  {ticket.price.toLocaleString()}
                                </>
                              )}
                            </div>
                          </Label>
                        );
                      })}
                    </RadioGroup>
                  </div>
                )}

                <Button
                  size="lg"
                  className="w-full"
                  onClick={handleRegistration}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing...
                    </>
                  ) : isFreeEvent ? (
                    "Complete Registration"
                  ) : (
                    "Proceed to Payment"
                  )}
                </Button>

                <p className="text-center text-xs text-muted-foreground">
                  By registering, you agree to our Terms of Service and Privacy Policy
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-20">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="aspect-video overflow-hidden rounded-lg">
                  <img
                    src={event.banner_url || "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80"}
                    alt={event.title}
                    className="h-full w-full object-cover"
                  />
                </div>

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
                      <span className="truncate">{event.location}</span>
                    </div>
                  </div>
                </div>

                <Separator />

                {selectedTicket && !isFreeEvent && (
                  <>
                    {(() => {
                      const ticket = event.tickets.find(t => t.id === selectedTicket);
                      if (!ticket) return null;
                      return (
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">{ticket.name}</span>
                            <span className="font-medium">₹{ticket.price.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between font-semibold">
                            <span>Total</span>
                            <span className="text-primary">₹{ticket.price.toLocaleString()}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </>
                )}

                {isFreeEvent && (
                  <div className="rounded-lg bg-accent/50 p-3 text-center">
                    <Badge className="bg-accent text-accent-foreground">Free Event</Badge>
                    <p className="mt-2 text-sm text-muted-foreground">
                      No payment required
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default EventRegistration;
