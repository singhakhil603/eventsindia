import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { format, subDays, eachDayOfInterval, startOfDay } from "date-fns";
import {
  ChevronLeft,
  Loader2,
  Users,
  TrendingUp,
  IndianRupee,
  CheckCircle2,
  Calendar,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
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
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import Layout from "@/components/layout/Layout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface RegistrationData {
  date: string;
  registrations: number;
  revenue: number;
}

interface TicketSalesData {
  name: string;
  sold: number;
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

const EventAnalytics = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  
  const [isLoading, setIsLoading] = useState(true);
  const [eventTitle, setEventTitle] = useState("");
  const [stats, setStats] = useState({
    totalRegistrations: 0,
    totalRevenue: 0,
    checkedIn: 0,
    checkInRate: 0,
  });
  const [registrationTrend, setRegistrationTrend] = useState<RegistrationData[]>([]);
  const [ticketSales, setTicketSales] = useState<TicketSalesData[]>([]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!id || !user) {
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

      // Verify user owns this event
      const { data: event, error: eventError } = await supabase
        .from("events")
        .select("id, title, host_id")
        .eq("id", id)
        .eq("host_id", profile.id)
        .maybeSingle();

      if (eventError || !event) {
        setIsLoading(false);
        return;
      }

      setEventTitle(event.title);

      // Fetch registrations with check-in status
      const { data: registrations, error: regError } = await supabase
        .from("registrations")
        .select("id, created_at, checked_in, ticket_id, payment_status")
        .eq("event_id", id)
        .eq("payment_status", "completed");

      if (regError) {
        console.error("Error fetching registrations:", regError);
        setIsLoading(false);
        return;
      }

      const regs = registrations || [];
      const checkedInCount = regs.filter(r => r.checked_in).length;
      
      // Fetch payments for revenue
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

      // Fetch tickets for sales breakdown
      const { data: tickets } = await supabase
        .from("tickets")
        .select("id, name, sold_count, price")
        .eq("event_id", id);

      const ticketSalesData = (tickets || []).map(t => ({
        name: t.name,
        sold: t.sold_count,
        revenue: t.sold_count * Number(t.price),
      }));

      setTicketSales(ticketSalesData);

      // Calculate registration trend (last 14 days)
      const last14Days = eachDayOfInterval({
        start: subDays(new Date(), 13),
        end: new Date(),
      });

      const trendData = last14Days.map(day => {
        const dayStart = startOfDay(day);
        const dayRegs = regs.filter(r => {
          const regDate = startOfDay(new Date(r.created_at));
          return regDate.getTime() === dayStart.getTime();
        });

        // Calculate revenue for this day
        let dayRevenue = 0;
        dayRegs.forEach(reg => {
          const ticket = tickets?.find(t => t.id === reg.ticket_id);
          if (ticket) {
            dayRevenue += Number(ticket.price);
          }
        });

        return {
          date: format(day, "MMM d"),
          registrations: dayRegs.length,
          revenue: dayRevenue,
        };
      });

      setRegistrationTrend(trendData);

      setStats({
        totalRegistrations: regs.length,
        totalRevenue,
        checkedIn: checkedInCount,
        checkInRate: regs.length > 0 ? Math.round((checkedInCount / regs.length) * 100) : 0,
      });

      setIsLoading(false);
    };

    fetchAnalytics();
  }, [id, user]);

  const pieData = [
    { name: "Checked In", value: stats.checkedIn, color: "hsl(var(--chart-2))" },
    { name: "Not Checked In", value: stats.totalRegistrations - stats.checkedIn, color: "hsl(var(--chart-4))" },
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
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <BarChart3 className="h-5 w-5" />
            <span>Event Analytics</span>
          </div>
          <h1 className="font-serif text-3xl font-bold text-foreground">{eventTitle}</h1>
        </div>

        {/* Stats Grid */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Registrations</p>
                  <p className="mt-1 text-3xl font-bold text-foreground">{stats.totalRegistrations}</p>
                </div>
                <div className="rounded-full bg-primary/10 p-3">
                  <Users className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="mt-1 text-3xl font-bold text-foreground">₹{stats.totalRevenue.toLocaleString()}</p>
                </div>
                <div className="rounded-full bg-chart-2/20 p-3">
                  <IndianRupee className="h-6 w-6 text-chart-2" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Checked In</p>
                  <p className="mt-1 text-3xl font-bold text-foreground">{stats.checkedIn}</p>
                </div>
                <div className="rounded-full bg-chart-3/20 p-3">
                  <CheckCircle2 className="h-6 w-6 text-chart-3" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Check-in Rate</p>
                  <p className="mt-1 text-3xl font-bold text-foreground">{stats.checkInRate}%</p>
                </div>
                <div className="rounded-full bg-chart-4/20 p-3">
                  <TrendingUp className="h-6 w-6 text-chart-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Registration Trend Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Registration Trend</CardTitle>
              <CardDescription>Daily registrations over the last 14 days</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px] w-full">
                <AreaChart data={registrationTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    tickLine={{ stroke: "hsl(var(--border))" }}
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
            </CardContent>
          </Card>

          {/* Revenue Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Revenue by Ticket</CardTitle>
              <CardDescription>Breakdown of revenue per ticket type</CardDescription>
            </CardHeader>
            <CardContent>
              {ticketSales.length > 0 ? (
                <ChartContainer config={chartConfig} className="h-[250px] w-full">
                  <BarChart data={ticketSales}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    />
                    <YAxis 
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar 
                      dataKey="revenue" 
                      fill="hsl(var(--chart-2))" 
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ChartContainer>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-muted-foreground">
                  No ticket sales data yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* Check-in Rate */}
          <Card>
            <CardHeader>
              <CardTitle>Check-in Status</CardTitle>
              <CardDescription>Attendee check-in breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.totalRegistrations > 0 ? (
                <div className="space-y-6">
                  <div className="flex items-center justify-center">
                    <div className="relative h-[200px] w-[200px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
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
                        <span className="text-3xl font-bold text-foreground">{stats.checkInRate}%</span>
                        <span className="text-sm text-muted-foreground">Checked In</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-chart-2" />
                        <span>Checked In</span>
                      </div>
                      <span className="font-medium">{stats.checkedIn}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-3 rounded-full bg-chart-4" />
                        <span>Not Checked In</span>
                      </div>
                      <span className="font-medium">{stats.totalRegistrations - stats.checkedIn}</span>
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

        {/* Ticket Sales Table */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Ticket Sales Summary</CardTitle>
            <CardDescription>Overview of all ticket types</CardDescription>
          </CardHeader>
          <CardContent>
            {ticketSales.length > 0 ? (
              <div className="space-y-4">
                {ticketSales.map((ticket, index) => (
                  <div key={index} className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div>
                      <h4 className="font-medium text-foreground">{ticket.name}</h4>
                      <p className="text-sm text-muted-foreground">{ticket.sold} sold</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-foreground">₹{ticket.revenue.toLocaleString()}</p>
                      <p className="text-sm text-muted-foreground">Revenue</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                No tickets configured for this event
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default EventAnalytics;
