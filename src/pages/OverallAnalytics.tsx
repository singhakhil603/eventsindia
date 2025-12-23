import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format, subDays, eachDayOfInterval, startOfDay } from "date-fns";
import {
  ChevronLeft,
  Loader2,
  Users,
  Calendar,
  IndianRupee,
  TrendingUp,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import Layout from "@/components/layout/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface OverviewData {
  date: string;
  registrations: number;
  revenue: number;
}

interface EventPerformance {
  name: string;
  registrations: number;
  revenue: number;
}

const chartConfig = {
  registrations: {
    label: "Registrations",
    color: "hsl(var(--chart-1))",
  },
  revenue: {
    label: "Revenue",
    color: "hsl(var(--chart-2))",
  },
} satisfies ChartConfig;

const OverallAnalytics = () => {
  const { user } = useAuth();
  
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalRegistrations: 0,
    totalRevenue: 0,
    totalCheckedIn: 0,
    overallCheckInRate: 0,
  });
  const [overviewData, setOverviewData] = useState<OverviewData[]>([]);
  const [eventPerformance, setEventPerformance] = useState<EventPerformance[]>([]);

  useEffect(() => {
    const fetchAnalytics = async () => {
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

      // Get all user's events
      const { data: events } = await supabase
        .from("events")
        .select("id, title")
        .eq("host_id", profile.id);

      if (!events || events.length === 0) {
        setStats({
          totalEvents: 0,
          totalRegistrations: 0,
          totalRevenue: 0,
          totalCheckedIn: 0,
          overallCheckInRate: 0,
        });
        setIsLoading(false);
        return;
      }

      const eventIds = events.map(e => e.id);

      // Get all registrations for user's events
      const { data: registrations } = await supabase
        .from("registrations")
        .select("id, created_at, checked_in, event_id, ticket_id, payment_status")
        .in("event_id", eventIds)
        .eq("payment_status", "completed");

      const regs = registrations || [];
      const checkedInCount = regs.filter(r => r.checked_in).length;

      // Get revenue from payments
      const regIds = regs.map(r => r.id);
      let totalRevenue = 0;

      if (regIds.length > 0) {
        const { data: payments } = await supabase
          .from("payments")
          .select("amount")
          .in("registration_id", regIds)
          .eq("status", "captured");

        totalRevenue = (payments || []).reduce((sum, p) => sum + Number(p.amount), 0);
      }

      // Calculate event performance
      const performance: EventPerformance[] = [];
      for (const event of events) {
        const eventRegs = regs.filter(r => r.event_id === event.id);
        let eventRevenue = 0;

        // Get tickets for this event to calculate revenue
        const { data: tickets } = await supabase
          .from("tickets")
          .select("id, price")
          .eq("event_id", event.id);

        eventRegs.forEach(reg => {
          const ticket = tickets?.find(t => t.id === reg.ticket_id);
          if (ticket) {
            eventRevenue += Number(ticket.price);
          }
        });

        performance.push({
          name: event.title.length > 20 ? event.title.slice(0, 20) + "..." : event.title,
          registrations: eventRegs.length,
          revenue: eventRevenue,
        });
      }

      // Sort by registrations and take top 5
      performance.sort((a, b) => b.registrations - a.registrations);
      setEventPerformance(performance.slice(0, 5));

      // Calculate overview trend (last 30 days)
      const last30Days = eachDayOfInterval({
        start: subDays(new Date(), 29),
        end: new Date(),
      });

      const trendData = last30Days.map(day => {
        const dayStart = startOfDay(day);
        const dayRegs = regs.filter(r => {
          const regDate = startOfDay(new Date(r.created_at));
          return regDate.getTime() === dayStart.getTime();
        });

        return {
          date: format(day, "MMM d"),
          registrations: dayRegs.length,
          revenue: 0, // Simplified for overview
        };
      });

      setOverviewData(trendData);

      setStats({
        totalEvents: events.length,
        totalRegistrations: regs.length,
        totalRevenue,
        totalCheckedIn: checkedInCount,
        overallCheckInRate: regs.length > 0 ? Math.round((checkedInCount / regs.length) * 100) : 0,
      });

      setIsLoading(false);
    };

    fetchAnalytics();
  }, [user]);

  const pieData = [
    { name: "Checked In", value: stats.totalCheckedIn, color: "hsl(var(--chart-2))" },
    { name: "Not Checked In", value: stats.totalRegistrations - stats.totalCheckedIn, color: "hsl(var(--chart-4))" },
  ];

  if (!user) {
    return (
      <Layout>
        <div className="container py-16 text-center">
          <h1 className="text-2xl font-bold text-foreground">Please log in</h1>
          <p className="mt-2 text-muted-foreground">
            You need to be logged in to view analytics.
          </p>
          <Button asChild className="mt-4">
            <Link to="/auth/login">Log In</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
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

        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-foreground">Analytics Overview</h1>
          <p className="mt-2 text-muted-foreground">
            Performance metrics across all your events
          </p>
        </div>

        {/* Stats Grid */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Events</p>
                  <p className="mt-1 text-2xl font-bold text-foreground">{stats.totalEvents}</p>
                </div>
                <div className="rounded-full bg-primary/10 p-3">
                  <Calendar className="h-5 w-5 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Registrations</p>
                  <p className="mt-1 text-2xl font-bold text-foreground">{stats.totalRegistrations}</p>
                </div>
                <div className="rounded-full bg-chart-1/20 p-3">
                  <Users className="h-5 w-5 text-chart-1" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Revenue</p>
                  <p className="mt-1 text-2xl font-bold text-foreground">₹{stats.totalRevenue.toLocaleString()}</p>
                </div>
                <div className="rounded-full bg-chart-2/20 p-3">
                  <IndianRupee className="h-5 w-5 text-chart-2" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Checked In</p>
                  <p className="mt-1 text-2xl font-bold text-foreground">{stats.totalCheckedIn}</p>
                </div>
                <div className="rounded-full bg-chart-3/20 p-3">
                  <CheckCircle2 className="h-5 w-5 text-chart-3" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Check-in Rate</p>
                  <p className="mt-1 text-2xl font-bold text-foreground">{stats.overallCheckInRate}%</p>
                </div>
                <div className="rounded-full bg-chart-4/20 p-3">
                  <TrendingUp className="h-5 w-5 text-chart-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Registration Trend */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Registration Trend</CardTitle>
              <CardDescription>Daily registrations over the last 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.totalRegistrations > 0 ? (
                <ChartContainer config={chartConfig} className="h-[300px] w-full">
                  <AreaChart data={overviewData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      tickLine={{ stroke: "hsl(var(--border))" }}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                      tickLine={{ stroke: "hsl(var(--border))" }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Area
                      type="monotone"
                      dataKey="registrations"
                      stroke="hsl(var(--chart-1))"
                      fill="hsl(var(--chart-1))"
                      fillOpacity={0.3}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ChartContainer>
              ) : (
                <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                  No registration data yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Events */}
          <Card>
            <CardHeader>
              <CardTitle>Top Events</CardTitle>
              <CardDescription>Events by registration count</CardDescription>
            </CardHeader>
            <CardContent>
              {eventPerformance.length > 0 ? (
                <ChartContainer config={chartConfig} className="h-[250px] w-full">
                  <BarChart data={eventPerformance} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis type="number" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                    <YAxis
                      dataKey="name"
                      type="category"
                      width={100}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="registrations" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartContainer>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-muted-foreground">
                  No events yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* Check-in Overview */}
          <Card>
            <CardHeader>
              <CardTitle>Check-in Overview</CardTitle>
              <CardDescription>Overall attendee check-in status</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.totalRegistrations > 0 ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-center">
                    <div className="relative h-[180px] w-[180px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={55}
                            outerRadius={75}
                            paddingAngle={2}
                            dataKey="value"
                          >
                            {pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-2xl font-bold text-foreground">{stats.overallCheckInRate}%</span>
                        <span className="text-xs text-muted-foreground">Checked In</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-chart-2" />
                        <span>Checked In</span>
                      </div>
                      <span className="font-medium">{stats.totalCheckedIn}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-chart-4" />
                        <span>Not Checked In</span>
                      </div>
                      <span className="font-medium">{stats.totalRegistrations - stats.totalCheckedIn}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-muted-foreground">
                  No registrations yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
};

export default OverallAnalytics;
