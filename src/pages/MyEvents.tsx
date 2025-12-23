import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
  Calendar,
  Plus,
  ChevronLeft,
  Loader2,
  Edit,
  BarChart2,
  Eye,
  Search,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Layout from "@/components/layout/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface UserEvent {
  id: string;
  title: string;
  banner_url: string | null;
  status: string;
  start_date: string;
  category: string | null;
  location_type: string;
}

const MyEvents = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<UserEvent[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<UserEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [registrationCounts, setRegistrationCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const fetchEvents = async () => {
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

      // Fetch all user's events
      const { data: eventsData, error } = await supabase
        .from("events")
        .select("id, title, banner_url, status, start_date, category, location_type")
        .eq("host_id", profile.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching events:", error);
      } else {
        setEvents(eventsData || []);
        setFilteredEvents(eventsData || []);

        // Get registration counts for each event
        if (eventsData && eventsData.length > 0) {
          const counts: Record<string, number> = {};
          for (const event of eventsData) {
            const { count } = await supabase
              .from("registrations")
              .select("*", { count: "exact", head: true })
              .eq("event_id", event.id)
              .eq("payment_status", "completed");
            counts[event.id] = count || 0;
          }
          setRegistrationCounts(counts);
        }
      }

      setIsLoading(false);
    };

    fetchEvents();
  }, [user]);

  // Filter events based on search and status
  useEffect(() => {
    let filtered = events;

    if (searchQuery) {
      filtered = filtered.filter(event =>
        event.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(event => event.status === statusFilter);
    }

    setFilteredEvents(filtered);
  }, [searchQuery, statusFilter, events]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "published":
        return "bg-chart-2/20 text-chart-2";
      case "draft":
        return "bg-muted text-muted-foreground";
      case "cancelled":
        return "bg-destructive/20 text-destructive";
      default:
        return "";
    }
  };

  if (!user) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
          <h1 className="mt-4 text-2xl font-bold text-foreground">Sign in to view your events</h1>
          <p className="mt-2 text-muted-foreground">
            You need to be logged in to see your events.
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
        <Button variant="ghost" size="sm" asChild className="mb-6">
          <Link to="/dashboard">
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-serif text-3xl font-bold text-foreground">My Events</h1>
            <p className="mt-2 text-muted-foreground">
              Manage all your created events
            </p>
          </div>
          <Button asChild>
            <Link to="/create-event">
              <Plus className="mr-2 h-4 w-4" />
              Create Event
            </Link>
          </Button>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search events..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredEvents.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <Calendar className="mx-auto h-12 w-12 text-muted-foreground" />
              <h2 className="mt-4 text-xl font-semibold text-foreground">
                {events.length === 0 ? "No events yet" : "No matching events"}
              </h2>
              <p className="mt-2 text-muted-foreground">
                {events.length === 0
                  ? "Create your first event to get started!"
                  : "Try adjusting your search or filters."}
              </p>
              {events.length === 0 && (
                <Button asChild className="mt-4">
                  <Link to="/create-event">Create Event</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((event) => (
              <Card key={event.id} className="overflow-hidden">
                <div className="relative h-32">
                  <img
                    src={event.banner_url || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80"}
                    alt={event.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
                  <Badge className={`absolute bottom-2 left-3 ${getStatusColor(event.status)}`}>
                    {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                  </Badge>
                </div>
                <CardHeader className="pb-2">
                  <CardTitle className="line-clamp-1 text-lg">{event.title}</CardTitle>
                  <CardDescription>
                    {format(new Date(event.start_date), "PPP")} • {registrationCounts[event.id] || 0} registrations
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" asChild className="flex-1">
                      <Link to={`/events/${event.id}`}>
                        <Eye className="mr-1 h-4 w-4" />
                        View
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild className="flex-1">
                      <Link to={`/events/${event.id}/edit`}>
                        <Edit className="mr-1 h-4 w-4" />
                        Edit
                      </Link>
                    </Button>
                    <Button variant="outline" size="icon" asChild>
                      <Link to={`/events/${event.id}/analytics`}>
                        <BarChart2 className="h-4 w-4" />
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

export default MyEvents;
