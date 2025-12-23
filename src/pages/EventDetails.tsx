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
  CalendarPlus,
  ChevronLeft
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import Layout from "@/components/layout/Layout";
import { mockEvents } from "@/data/mockEvents";

const EventDetails = () => {
  const { id } = useParams();
  const { toast } = useToast();
  
  const event = mockEvents.find((e) => e.id === id);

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

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: "Link copied!",
      description: "Event link has been copied to your clipboard.",
    });
  };

  const handleAddToCalendar = () => {
    toast({
      title: "Added to calendar",
      description: "Event has been added to your calendar.",
    });
  };

  const tickets = [
    { id: "1", name: "General Admission", price: event.price, description: "Standard entry to the event" },
    { id: "2", name: "VIP Access", price: event.price * 2, description: "Premium seating, meet & greet, exclusive merchandise" },
  ];

  return (
    <Layout>
      {/* Hero Banner */}
      <div className="relative h-[300px] md:h-[400px]">
        <img
          src={event.bannerUrl}
          alt={event.title}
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
                  <Badge variant={event.locationType === "virtual" ? "outline" : "secondary"}>
                    {event.locationType === "virtual"
                      ? "Online Event"
                      : event.locationType === "hybrid"
                      ? "Hybrid"
                      : "In-Person"}
                  </Badge>
                  {event.isFree && (
                    <Badge className="bg-accent text-accent-foreground">Free</Badge>
                  )}
                </div>

                <h1 className="mb-4 font-serif text-2xl font-bold text-foreground md:text-3xl lg:text-4xl">
                  {event.title}
                </h1>

                <div className="mb-6 flex flex-wrap items-center gap-4 text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-primary" />
                    <span>{format(event.startDate, "EEEE, MMMM d, yyyy")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    <span>{format(event.startDate, "h:mm a")}</span>
                  </div>
                </div>

                <div className="mb-6 flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-5 w-5 text-primary" />
                  <span>{event.location}</span>
                  {event.locationType !== "virtual" && (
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
                  <Button variant="outline" size="sm" onClick={handleAddToCalendar}>
                    <CalendarPlus className="mr-2 h-4 w-4" />
                    Add to Calendar
                  </Button>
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
                  {"\n\n"}
                  Join us for an incredible experience that you won't want to miss. This event brings together the best in the industry for a day of learning, networking, and entertainment.
                  {"\n\n"}
                  What to expect:
                  {"\n"}• Amazing performances and presentations
                  {"\n"}• Networking opportunities with industry leaders
                  {"\n"}• Exclusive merchandise and giveaways
                  {"\n"}• Food and beverages available on-site
                  {"\n\n"}
                  Don't miss out on this extraordinary event. Get your tickets now!
                </p>
              </CardContent>
            </Card>

            {/* Host Section */}
            <Card>
              <CardHeader>
                <CardTitle>Hosted By</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src="https://api.dicebear.com/7.x/initials/svg?seed=EH" />
                    <AvatarFallback>EH</AvatarFallback>
                  </Avatar>
                  <div>
                    <h4 className="font-semibold text-foreground">EventHub Productions</h4>
                    <p className="text-sm text-muted-foreground">
                      Premium event organizer with 100+ successful events
                    </p>
                    <Button variant="link" size="sm" className="h-auto p-0 text-primary">
                      View Profile
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Tickets */}
          <div className="lg:col-span-1">
            <Card className="sticky top-20">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Tickets</span>
                  <div className="flex items-center gap-1 text-sm font-normal text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>{event.attendeeCount} attending</span>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {event.isFree ? (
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
                  tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="rounded-lg border border-border p-4 transition-colors hover:border-primary"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="font-semibold text-foreground">{ticket.name}</h4>
                        <div className="flex items-center font-semibold text-primary">
                          <IndianRupee className="h-4 w-4" />
                          {ticket.price.toLocaleString()}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">{ticket.description}</p>
                    </div>
                  ))
                )}

                <Separator />

                <Button size="lg" className="w-full" asChild>
                  <Link to={`/events/${id}/register`}>
                    {event.isFree ? "Register Now" : "Get Tickets"}
                  </Link>
                </Button>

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
