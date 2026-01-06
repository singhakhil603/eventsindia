import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, ArrowLeft, User, Mail, Phone, Calendar, Check, X } from "lucide-react";
import { format } from "date-fns";

interface UserProfile {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
}

interface UserRegistration {
  id: string;
  event_id: string;
  event_title: string;
  event_date: string;
  host_name: string;
  ticket_name: string;
  ticket_price: number;
  purchased_at: string;
  checked_in: boolean;
  payment_status: string;
}

interface HostStats {
  host_id: string;
  host_name: string;
  event_count: number;
}

export default function AdminUserDetails() {
  const { id } = useParams<{ id: string }>();
  const { isAdminAuthenticated } = useAdminAuth();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [registrations, setRegistrations] = useState<UserRegistration[]>([]);
  const [hostStats, setHostStats] = useState<HostStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isAdminAuthenticated) {
      navigate("/admin");
      return;
    }
    if (id) fetchUserDetails();
  }, [isAdminAuthenticated, id, navigate]);

  const fetchUserDetails = async () => {
    try {
      // Fetch user profile
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("id, name, email, phone, created_at")
        .eq("id", id)
        .single();

      if (error) throw error;
      setUser(profile);

      // Fetch user registrations
      const { data: regsData } = await supabase
        .from("registrations")
        .select("id, event_id, ticket_id, created_at, checked_in, payment_status")
        .eq("user_id", id)
        .order("created_at", { ascending: false });

      if (regsData && regsData.length > 0) {
        // Get event details
        const eventIds = [...new Set(regsData.map(r => r.event_id))];
        const { data: events } = await supabase
          .from("events")
          .select("id, title, start_date, host_id")
          .in("id", eventIds);

        const eventMap = new Map(events?.map(e => [e.id, e]) || []);

        // Get host profiles
        const hostIds = [...new Set(events?.map(e => e.host_id) || [])];
        const { data: hosts } = await supabase
          .from("profiles")
          .select("id, name")
          .in("id", hostIds);

        const hostMap = new Map(hosts?.map(h => [h.id, h.name]) || []);

        // Get ticket details
        const ticketIds = [...new Set(regsData.filter(r => r.ticket_id).map(r => r.ticket_id))];
        const { data: tickets } = await supabase
          .from("tickets")
          .select("id, name, price")
          .in("id", ticketIds);

        const ticketMap = new Map(tickets?.map(t => [t.id, { name: t.name, price: t.price }]) || []);

        const enrichedRegs: UserRegistration[] = regsData.map(r => {
          const event = eventMap.get(r.event_id);
          const ticket = r.ticket_id ? ticketMap.get(r.ticket_id) : null;
          const hostName = event ? hostMap.get(event.host_id) : null;

          return {
            id: r.id,
            event_id: r.event_id,
            event_title: event?.title || "Unknown Event",
            event_date: event?.start_date || "",
            host_name: hostName || "Unknown",
            ticket_name: ticket?.name || "N/A",
            ticket_price: ticket?.price || 0,
            purchased_at: r.created_at,
            checked_in: r.checked_in,
            payment_status: r.payment_status,
          };
        });

        setRegistrations(enrichedRegs);

        // Calculate host stats
        const hostCountMap = new Map<string, { name: string; count: number }>();
        enrichedRegs.forEach(reg => {
          const event = eventMap.get(reg.event_id);
          if (event) {
            const hostId = event.host_id;
            const existing = hostCountMap.get(hostId);
            if (existing) {
              existing.count++;
            } else {
              hostCountMap.set(hostId, { name: reg.host_name, count: 1 });
            }
          }
        });

        const stats: HostStats[] = Array.from(hostCountMap.entries()).map(([host_id, data]) => ({
          host_id,
          host_name: data.name,
          event_count: data.count,
        })).sort((a, b) => b.event_count - a.event_count);

        setHostStats(stats);
      }
    } catch (error) {
      console.error("Error fetching user details:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAdminAuthenticated) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen flex justify-center items-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center gap-4">
        <p className="text-muted-foreground">User not found</p>
        <Button asChild>
          <Link to="/admin/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  const completedRegs = registrations.filter(r => r.payment_status === "completed");
  const attendedEvents = completedRegs.filter(r => r.checked_in).length;
  const totalSpent = completedRegs.reduce((sum, r) => sum + r.ticket_price, 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" size="sm" asChild className="mb-2">
            <Link to="/admin/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">{user.name || "User"}</h1>
          <p className="text-muted-foreground">User Profile</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* User Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>User Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span>{user.name || "No name"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span>{user.email || "No email"}</span>
              </div>
              {user.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{user.phone}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>Joined {format(new Date(user.created_at), "PPP")}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold">{completedRegs.length}</p>
                  <p className="text-xs text-muted-foreground">Tickets Purchased</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">{attendedEvents}</p>
                  <p className="text-xs text-muted-foreground">Events Attended</p>
                </div>
                <div>
                  <p className="text-2xl font-bold">₹{totalSpent.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Total Spent</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Hosts This User Follows */}
        {hostStats.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Hosts Attended</CardTitle>
              <CardDescription>Hosts whose events this user has registered for</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {hostStats.map((host) => (
                  <Badge key={host.host_id} variant="outline" className="text-sm py-1 px-3">
                    {host.host_name} ({host.event_count} {host.event_count === 1 ? "event" : "events"})
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Registration History */}
        <Card>
          <CardHeader>
            <CardTitle>Registration History ({registrations.length})</CardTitle>
            <CardDescription>All events this user has registered for</CardDescription>
          </CardHeader>
          <CardContent>
            {registrations.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No registrations yet</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event</TableHead>
                      <TableHead>Host</TableHead>
                      <TableHead>Ticket</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Purchased</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>Attended</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registrations.map((reg) => (
                      <TableRow key={reg.id}>
                        <TableCell>
                          <Link to={`/admin/events/${reg.event_id}`} className="font-medium hover:underline">
                            {reg.event_title}
                          </Link>
                          {reg.event_date && (
                            <p className="text-xs text-muted-foreground">{format(new Date(reg.event_date), "PP")}</p>
                          )}
                        </TableCell>
                        <TableCell>{reg.host_name}</TableCell>
                        <TableCell>{reg.ticket_name}</TableCell>
                        <TableCell>₹{reg.ticket_price}</TableCell>
                        <TableCell>{format(new Date(reg.purchased_at), "PP")}</TableCell>
                        <TableCell>
                          <Badge variant={reg.payment_status === "completed" ? "default" : "secondary"}>
                            {reg.payment_status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {reg.checked_in ? (
                            <Check className="h-4 w-4 text-green-600" />
                          ) : (
                            <X className="h-4 w-4 text-muted-foreground" />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
