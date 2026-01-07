import { useParams, Link } from "react-router-dom";
import { Calendar, MapPin, Mail, Phone, ArrowLeft, Loader2 } from "lucide-react";
import { format } from "date-fns";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useHost, useHostEvents } from "@/hooks/useHosts";

const HostProfile = () => {
  const { id } = useParams();
  
  const { data: host, isLoading: hostLoading } = useHost(id || "");
  const { data: hostEvents, isLoading: eventsLoading } = useHostEvents(id || "");

  if (hostLoading || eventsLoading) {
    return (
      <Layout>
        <div className="container flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!host) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <h1 className="text-2xl font-bold text-foreground">Host not found</h1>
          <p className="mt-2 text-muted-foreground">
            The host profile you're looking for doesn't exist.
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
      <div className="container max-w-4xl py-8">
        <Button variant="ghost" size="sm" asChild className="mb-6">
          <Link to="/events">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Events
          </Link>
        </Button>

        {/* Host Info Card */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="flex flex-col items-center gap-4 text-center md:flex-row md:text-left">
              <Avatar className="h-24 w-24">
                <AvatarImage src={host.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${host.name}`} />
                <AvatarFallback className="text-2xl">
                  {host.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h1 className="font-serif text-2xl font-bold text-foreground md:text-3xl">
                  {host.name}
                </h1>
                <p className="mt-2 text-muted-foreground">{host.bio}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-4 text-sm text-muted-foreground md:justify-start">
                  <span className="flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    {host.email}
                  </span>
                  {host.phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="h-4 w-4" />
                      {host.phone}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Host's Events */}
        <div>
          <h2 className="mb-4 font-serif text-xl font-bold text-foreground">
            Events by {host.name} ({(hostEvents || []).length})
          </h2>
          
          {(hostEvents || []).length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No published events yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {(hostEvents || []).map((event) => {
                const lowestPrice = event.tickets.length > 0 
                  ? Math.min(...event.tickets.map(t => t.price)) 
                  : 0;
                const isFree = lowestPrice === 0;

                return (
                  <Card key={event.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex gap-4">
                        <img
                          src={event.banner_url || "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80"}
                          alt={event.title}
                          className="h-24 w-32 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <div className="flex items-start justify-between">
                            <div>
                              <Link 
                                to={`/events/${event.id}`}
                                className="font-semibold text-foreground hover:text-primary transition-colors"
                              >
                                {event.title}
                              </Link>
                              <div className="mt-1 flex flex-wrap gap-2">
                                <Badge variant="secondary">{event.category}</Badge>
                                {isFree && (
                                  <Badge className="bg-accent text-accent-foreground">Free</Badge>
                                )}
                              </div>
                            </div>
                            <Button size="sm" asChild>
                              <Link to={`/events/${event.id}`}>View</Link>
                            </Button>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              {format(new Date(event.start_date), "MMM d, yyyy")}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-4 w-4" />
                              {event.location_type === "virtual" ? "Online" : (event.location || "TBA").split(",")[0]}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default HostProfile;
