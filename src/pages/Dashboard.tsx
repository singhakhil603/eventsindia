import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Ticket,
  Users,
  TrendingUp,
  Plus,
  ChevronRight,
  QrCode,
  BarChart3,
  Loader2,
  Edit,
  BarChart2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Layout from "@/components/layout/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface UserEvent {
  id: string;
  title: string;
  banner_url: string | null;
  status: string;
  start_date: string;
}

const Dashboard = () => {
  const { user } = useAuth();
  const [recentEvents, setRecentEvents] = useState<UserEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [registrationCounts, setRegistrationCounts] = useState<Record<string, number>>({});
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalRegistrations: 0,
    totalRevenue: 0,
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) {
        setIsLoading(false);
        return;
      }
      
      setIsLoading(true);
      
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
      
      // Fetch user's events
      const { data: eventsData, error } = await supabase
        .from("events")
        .select("id, title, banner_url, status, start_date")
        .eq("host_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(3);
      
      if (error) {
        console.error("Error fetching events:", error);
      } else {
        setRecentEvents(eventsData || []);
        
        // Get registration counts for each event
        if (eventsData && eventsData.length > 0) {
          const eventIds = eventsData.map(e => e.id);
          const counts: Record<string, number> = {};
          
          for (const eventId of eventIds) {
            const { count } = await supabase
              .from("registrations")
              .select("*", { count: "exact", head: true })
              .eq("event_id", eventId)
              .eq("payment_status", "completed");
            counts[eventId] = count || 0;
          }
          setRegistrationCounts(counts);
        }
      }
      
      // Get total events count
      const { count: eventCount } = await supabase
        .from("events")
        .select("*", { count: "exact", head: true })
        .eq("host_id", profile.id);
      
      // Get total registrations for user's events
      const { data: userEvents } = await supabase
        .from("events")
        .select("id")
        .eq("host_id", profile.id);
      
      let totalRegs = 0;
      let totalRev = 0;
      
      if (userEvents && userEvents.length > 0) {
        const eventIds = userEvents.map(e => e.id);
        
        const { count: regCount } = await supabase
          .from("registrations")
          .select("*", { count: "exact", head: true })
          .in("event_id", eventIds)
          .eq("payment_status", "completed");
        
        totalRegs = regCount || 0;
        
        // Get total revenue from payments
        const { data: payments } = await supabase
          .from("payments")
          .select("amount, registration_id")
          .eq("status", "captured");
        
        if (payments) {
          // Filter payments for user's events
          const { data: regs } = await supabase
            .from("registrations")
            .select("id")
            .in("event_id", eventIds);
          
          if (regs) {
            const regIds = new Set(regs.map(r => r.id));
            totalRev = payments
              .filter(p => regIds.has(p.registration_id))
              .reduce((sum, p) => sum + Number(p.amount), 0);
          }
        }
      }
      
      setStats({
        totalEvents: eventCount || 0,
        totalRegistrations: totalRegs,
        totalRevenue: totalRev,
      });
      
      setIsLoading(false);
    };
    
    fetchDashboardData();
  }, [user]);

  const statCards = [
    {
      title: "Total Events",
      value: stats.totalEvents.toString(),
      change: "Your created events",
      icon: Calendar,
      color: "bg-primary/10 text-primary",
    },
    {
      title: "Total Registrations",
      value: stats.totalRegistrations.toLocaleString(),
      change: "Across all events",
      icon: Users,
      color: "bg-accent text-accent-foreground",
    },
    {
      title: "Total Revenue",
      value: `₹${stats.totalRevenue.toLocaleString()}`,
      change: "From ticket sales",
      icon: Ticket,
      color: "bg-chart-2/20 text-chart-2",
    },
    {
      title: "Check-in Rate",
      value: "87%",
      change: "Average",
      icon: TrendingUp,
      color: "bg-chart-3/20 text-chart-3",
    },
  ];

  if (!user) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <h1 className="text-2xl font-bold text-foreground">Please log in</h1>
          <p className="mt-2 text-muted-foreground">
            You need to be logged in to view your dashboard.
          </p>
          <Button asChild className="mt-4">
            <Link to="/auth/login">Log In</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container py-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-serif text-3xl font-bold text-foreground">Dashboard</h1>
            <p className="mt-1 text-muted-foreground">
              Welcome back! Here's an overview of your events.
            </p>
          </div>
          <Button asChild>
            <Link to="/create-event">
              <Plus className="mr-2 h-4 w-4" />
              Create Event
            </Link>
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.title}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="mt-1 text-2xl font-bold text-foreground">{stat.value}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{stat.change}</p>
                  </div>
                  <div className={`rounded-full p-3 ${stat.color}`}>
                    <stat.icon className="h-6 w-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Recent Events */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Your Events</CardTitle>
                  <CardDescription>Manage your created events</CardDescription>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/dashboard/my-events">
                    View All
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : recentEvents.length > 0 ? (
                  <div className="space-y-4">
                    {recentEvents.map((event) => (
                      <div
                        key={event.id}
                        className="flex items-center gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                      >
                        <img
                          src={event.banner_url || "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80"}
                          alt={event.title}
                          className="h-16 w-24 rounded-md object-cover"
                        />
                        <div className="flex-1">
                          <h4 className="font-medium text-foreground">{event.title}</h4>
                          <p className="text-sm text-muted-foreground">
                            {registrationCounts[event.id] || 0} registrations
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={event.status === "published" ? "secondary" : "outline"}>
                            {event.status.charAt(0).toUpperCase() + event.status.slice(1)}
                          </Badge>
                          <Button variant="outline" size="icon" asChild title="Analytics">
                            <Link to={`/events/${event.id}/analytics`}>
                              <BarChart2 className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button variant="outline" size="icon" asChild title="Edit">
                            <Link to={`/events/${event.id}/edit`}>
                              <Edit className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button variant="ghost" size="sm" asChild>
                            <Link to={`/events/${event.id}`}>
                              View
                            </Link>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center">
                    <p className="text-muted-foreground">You haven't created any events yet.</p>
                    <Button asChild className="mt-4">
                      <Link to="/create-event">Create Your First Event</Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/dashboard/my-tickets">
                    <Ticket className="mr-2 h-4 w-4" />
                    My Tickets
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/scanner">
                    <QrCode className="mr-2 h-4 w-4" />
                    QR Scanner
                  </Link>
                </Button>
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link to="/dashboard/analytics">
                    <BarChart3 className="mr-2 h-4 w-4" />
                    Analytics
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-primary text-primary-foreground">
              <CardContent className="p-6">
                <h3 className="mb-2 text-lg font-semibold">Need Help?</h3>
                <p className="mb-4 text-sm text-primary-foreground/80">
                  Check out our guide to make the most of EventHub India.
                </p>
                <Button variant="secondary" size="sm">
                  View Guide
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
