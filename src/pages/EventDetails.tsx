import { useParams, Link } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Users,
  Share2,
  Heart,
  Clock,
  IndianRupee,
  ExternalLink,
  ChevronLeft,
  Download,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/layout/Layout";
import { generateGoogleCalendarUrl, downloadICalFile } from "@/lib/calendar";
import { useEvent } from "@/hooks/useEvents";

const DEFAULT_BANNER = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80";

const EventDetails = () => {
  const { id } = useParams();
  const { toast } = useToast();

  const { data: event, isLoading } = useEvent(id || "");

  if (isLoading) {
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

  const handleShare = async () => {
    const eventUrl = window.location.href;
    const shareTitle = event.title;
    const shareText = `🎉 Come join us for ${shareTitle}!\n\n📅 ${format(new Date(event.start_date), "EEEE, MMMM d, yyyy 'at' h:mm a")}\n📍 ${event.location}\n\n`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: eventUrl,
        });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }

    const fullShareText = `${shareText}${eventUrl}`;
    navigator.clipboard.writeText(fullShareText);
    toast({
      title: "Link copied!",
      description: "Event details have been copied to your clipboard.",
    });
  };

  const handleAddToGoogleCalendar = () => {
    const url = generateGoogleCalendarUrl({
      title: event.title,
      description: event.description || "",
      startDate: event.start_date,
      endDate: event.end_date,
      location: event.location || "",
    });
    window.open(url, "_blank");
  };

  const handleDownloadIcal = () => {
    downloadICalFile({
      id: event.id,
      title: event.title,
      description: event.description || "",
      startDate: event.start_date,
      endDate: event.end_date,
      location: event.location || "",
    });
    toast({
      title: "Downloaded!",
      description: "Calendar file has been downloaded.",
    });
  };

  const isFree = event.tickets.every(t => t.ticket_type === "free" || t.price === 0);
  const lowestPrice = event.tickets.length > 0 ? Math.min(...event.tickets.map(t => t.price)) : 0;
  const totalAttendees = event.tickets.reduce((sum, t) => sum + t.sold_count, 0);
  const isPastEvent = new Date(event.end_date || event.start_date) < new Date();

  return (
    <Layout>
      {/* Hero Banner */}
      <div className="relative h-[300px] md:h-[400px] bg-muted">
        <img
          src={event.banner_url || DEFAULT_BANNER}
          alt={event.title}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = DEFAULT_BANNER;
          }}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />

        <div className="absolute left-0 top-0 p-4">
          <Button variant="secondary" size="sm" asChild>
            <Link to="/events">
              <ChevronLeft className="mr-1 h-4 w-4" />
              Back
            </Link>
          </Button>
        </div>
      </div>

      <div className="container relative -mt-24 pb-16">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <Card className="mb-6">
              <CardContent className="p-6">
                <div className="mb-4 flex flex-wrap gap-2">
                  <Badge variant="secondary">{event.category}</Badge>
                  <Badge variant={event.location_type === "virtual" ? "outline" : "secondary"}>
                    {event.location_type === "virtual"
                      ? "Online Event"
                      : event.location_type === "hybrid"
                        ? "Hybrid"
                        : "In-Person"}
                  </Badge>
                  {isFree && (
                    <Badge className="bg-accent text-accent-foreground">Free</Badge>
                  )}
                </div>

                <h1 className="mb-4 font-serif text-2xl font-bold text-foreground md:text-3xl lg:text-4xl">
                  {event.title}
                </h1>

                <div className="mb-6 flex flex-wrap items-center gap-4 text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-primary" />
                    <span>{format(new Date(event.start_date), "EEEE, MMMM d, yyyy")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    <span>{format(new Date(event.start_date), "h:mm a")}</span>
                  </div>
                </div>

                <div className="mb-6 flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-5 w-5 text-primary" />
                  <span>{event.location || "TBA"}</span>
                  {event.location_type !== "virtual" && event.location && (
                    <Button variant="link" size="sm" className="h-auto p-0 text-primary">
                      <ExternalLink className="mr-1 h-3 w-3" />
                      View Map
                    </Button>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button variant="outline" size="sm" onClick={handleShare}>
                    <Share2 className="mr-2 h-4 w-4" />
                    Share
                  </Button>
                  <Button variant="outline" size="sm">
                    <Heart className="mr-2 h-4 w-4" />
                    Save
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Calendar className="mr-2 h-4 w-4" />
                        Add to Calendar
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onClick={handleAddToGoogleCalendar}>
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Google Calendar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleDownloadIcal}>
                        <Download className="mr-2 h-4 w-4" />
                        Download .ics (Apple/Outlook)
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>

            {/* About Section */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>About This Event</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {event.description}
                </p>
              </CardContent>
            </Card>

            {/* Host Section */}
            {event.host && (
              <Card>
                <CardHeader>
                  <CardTitle>Hosted By</CardTitle>
                </CardHeader>
                <CardContent>
                  <Link
                    to={`/hosts/${event.host.id}`}
                    className="flex items-center gap-4 transition-colors hover:opacity-80"
                  >
                    <Avatar className="h-16 w-16">
                      <AvatarImage src={event.host.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${event.host.name}`} />
                      <AvatarFallback>{event.host.name.slice(0, 2).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-semibold text-foreground">{event.host.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        Event Host • View Profile
                      </p>
                    </div>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar - Tickets */}
          <div className="lg:col-span-1">
            <Card className="sticky top-20">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Tickets</span>
                  <div className="flex items-center gap-1 text-sm font-normal text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>{totalAttendees} attending</span>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isFree ? (
                  <div className="rounded-lg border border-accent bg-accent/50 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-semibold text-foreground">Free Registration</h4>
                        <p className="text-sm text-muted-foreground">Open to everyone</p>
                      </div>
                      <Badge className="bg-accent text-accent-foreground">Free</Badge>
                    </div>
                  </div>
                ) : (
                  event.tickets.map((ticket) => {
                    const remainingSeats = ticket.quantity !== null
                      ? ticket.quantity - ticket.sold_count
                      : null;
                    const isSoldOut = remainingSeats !== null && remainingSeats <= 0;

                    return (
                      <div
                        key={ticket.id}
                        className={`rounded-lg border p-4 transition-colors ${isSoldOut
                            ? "border-border bg-muted/30 opacity-60"
                            : "border-border hover:border-primary"
                          }`}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <h4 className="font-semibold text-foreground">{ticket.name}</h4>
                          <div className="flex items-center font-semibold text-primary">
                            {ticket.price === 0 ? (
                              <span>Free</span>
                            ) : (
                              <>
                                <IndianRupee className="h-4 w-4" />
                                {ticket.price.toLocaleString()}
                              </>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground">{ticket.description}</p>
                        {remainingSeats !== null && (
                          <p className={`mt-2 text-xs ${isSoldOut ? "text-destructive" : remainingSeats < 10 ? "text-amber-600" : "text-muted-foreground"}`}>
                            {isSoldOut
                              ? "Sold out"
                              : `${remainingSeats} seat${remainingSeats === 1 ? "" : "s"} remaining`}
                          </p>
                        )}
                      </div>
                    );
                  })
                )}

                <Separator />

                {isPastEvent ? (
                  <Button size="lg" className="w-full" disabled>
                    Event Ended
                  </Button>
                ) : (
                  <Button size="lg" className="w-full" asChild>
                    <Link to={`/events/${id}/register`}>
                      {isFree ? "Register Now" : "Get Tickets"}
                    </Link>
                  </Button>
                )}

                <p className="text-center text-xs text-muted-foreground">
                  Secure checkout powered by Razorpay
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default EventDetails;
