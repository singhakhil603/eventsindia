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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Layout from "@/components/layout/Layout";
import { mockEvents } from "@/data/mockEvents";

const Dashboard = () => {
  const stats = [
    {
      title: "Total Events",
      value: "12",
      change: "+2 this month",
      icon: Calendar,
      color: "bg-primary/10 text-primary",
    },
    {
      title: "Total Registrations",
      value: "1,847",
      change: "+124 this week",
      icon: Users,
      color: "bg-accent text-accent-foreground",
    },
    {
      title: "Tickets Sold",
      value: "₹2,34,500",
      change: "+12% vs last month",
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

  const recentEvents = mockEvents.slice(0, 3);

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
          {stats.map((stat) => (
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
                <div className="space-y-4">
                  {recentEvents.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-center gap-4 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                    >
                      <img
                        src={event.bannerUrl}
                        alt={event.title}
                        className="h-16 w-24 rounded-md object-cover"
                      />
                      <div className="flex-1">
                        <h4 className="font-medium text-foreground">{event.title}</h4>
                        <p className="text-sm text-muted-foreground">
                          {event.attendeeCount} registrations
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">Published</Badge>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/dashboard/events/${event.id}`}>
                            Manage
                          </Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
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
                  <Link to="/dashboard/scanner">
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
