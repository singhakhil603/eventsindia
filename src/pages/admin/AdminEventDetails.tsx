import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, ArrowLeft, MapPin, Calendar, User, Check, X, Download, UserCheck } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

interface Registration {
  id: string;
  created_at: string;
  checked_in: boolean;
  checked_in_at: string | null;
  payment_status: string;
  qr_code: string;
  user_id: string;
  user_name: string | null;
  user_email: string | null;
  ticket_name: string | null;
  ticket_price: number;
  payment_amount: number | null;
}

interface EventDetails {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string | null;
  location: string | null;
  location_type: string;
  meeting_link: string | null;
  status: string;
  category: string | null;
  host_name: string | null;
  host_email: string | null;
}

interface TicketStats {
  name: string;
  price: number;
  quantity: number | null;
  sold_count: number;
}

export default function AdminEventDetails() {
  const { id } = useParams<{ id: string }>();
  const { isAdminAuthenticated } = useAdminAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventDetails | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [tickets, setTickets] = useState<TicketStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdminAuthenticated) {
      navigate("/admin");
      return;
    }
    if (id) fetchEventDetails();
  }, [isAdminAuthenticated, id, navigate]);

  const fetchEventDetails = async () => {
    try {
      // Fetch event
      const { data: eventData, error: eventError } = await supabase
        .from("events")
        .select("*")
        .eq("id", id)
        .single();

      if (eventError) throw eventError;

      // Fetch host info - prioritize host_ref (hosts table) over host_id (profiles)
      let hostName = "Unknown";
      let hostEmail = null;

      if (eventData.host_ref) {
        const { data: hostData } = await supabase
          .from("hosts")
          .select(`
            profiles (name, email)
          `)
          .eq("id", eventData.host_ref)
          .maybeSingle();

        if (hostData?.profiles) {
          hostName = (hostData.profiles as any).name || "Unknown";
          hostEmail = (hostData.profiles as any).email || null;
        }
      } else if (eventData.host_id) {
        const { data: hostProfile } = await supabase
          .from("profiles")
          .select("name, email")
          .eq("id", eventData.host_id)
          .maybeSingle();

        if (hostProfile) {
          hostName = hostProfile.name || "Unknown";
          hostEmail = hostProfile.email || null;
        }
      }

      setEvent({
        ...eventData,
        host_name: hostName,
        host_email: hostEmail,
      });

      // Fetch tickets
      const { data: ticketsData } = await supabase
        .from("tickets")
        .select("name, price, quantity, sold_count")
        .eq("event_id", id);

      setTickets(ticketsData || []);

      // Fetch registrations using RPC function (bypasses RLS)
      const { data: regsData, error: regsError } = await supabase.rpc("get_event_registrations", {
        event_uuid: id,
      });

      if (regsError) {
        console.error("Error fetching registrations:", regsError);
      }

      if (regsData && regsData.length > 0) {
        // Get user profiles for registrations that have user_id
        const userIds = [...new Set(regsData.filter((r: any) => r.user_id).map((r: any) => r.user_id))];
        let profileMap = new Map<string, { name: string | null; email: string | null }>();
        
        if (userIds.length > 0) {
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, name, email")
            .in("id", userIds);

          profileMap = new Map(profiles?.map(p => [p.id, { name: p.name, email: p.email }]) || []);
        }

        // Get ticket info
        const ticketIds = [...new Set(regsData.filter((r: any) => r.ticket_id).map((r: any) => r.ticket_id))];
        let ticketMap = new Map<string, { name: string; price: number }>();
        
        if (ticketIds.length > 0) {
          const { data: ticketInfo } = await supabase
            .from("tickets")
            .select("id, name, price")
            .in("id", ticketIds);

          ticketMap = new Map(ticketInfo?.map(t => [t.id, { name: t.name, price: t.price }]) || []);
        }

        // Get payments using RPC function
        const regIds = regsData.map((r: any) => r.id);
        const { data: payments } = await supabase.rpc("get_registration_payments", {
          registration_ids: regIds,
        });

        const paymentMap = new Map(payments?.map((p: any) => [p.registration_id, { amount: p.amount, status: p.status }]) || []);

        const enrichedRegs: Registration[] = regsData.map((r: any) => {
          const profile = r.user_id ? profileMap.get(r.user_id) : null;
          const ticket = r.ticket_id ? ticketMap.get(r.ticket_id) : null;
          const payment = paymentMap.get(r.id);

          return {
            id: r.id,
            created_at: r.created_at,
            checked_in: r.checked_in,
            checked_in_at: r.checked_in_at,
            payment_status: r.payment_status,
            qr_code: r.qr_code,
            user_id: r.user_id,
            user_name: profile?.name || r.guest_name || null,
            user_email: profile?.email || r.guest_email || null,
            ticket_name: ticket?.name || "N/A",
            ticket_price: ticket?.price || 0,
            payment_amount: payment?.amount || null,
          };
        });

        setRegistrations(enrichedRegs);
      }
    } catch (error) {
      console.error("Error fetching event details:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualCheckIn = async (registrationId: string, currentStatus: boolean) => {
    setCheckingIn(registrationId);
    try {
      const newCheckedIn = !currentStatus;
      const checkinTime = newCheckedIn ? new Date().toISOString() : null;

      // Use RPC function to bypass RLS
      const { data, error } = await supabase.rpc("update_registration_checkin", {
        registration_uuid: registrationId,
        is_checked_in: newCheckedIn,
        checkin_time: checkinTime,
      });

      if (error) throw error;

      if (!data) {
        throw new Error("Registration not found");
      }

      // Update local state
      setRegistrations(prev =>
        prev.map(r =>
          r.id === registrationId
            ? { ...r, checked_in: newCheckedIn, checked_in_at: checkinTime }
            : r
        )
      );

      toast.success(newCheckedIn ? "Checked in successfully" : "Check-in reverted");
    } catch (error) {
      console.error("Error updating check-in:", error);
      toast.error("Failed to update check-in status");
    } finally {
      setCheckingIn(null);
    }
  };

  const exportToCSV = () => {
    const headers = [
      "Name",
      "Email",
      "Ticket Type",
      "Ticket Price",
      "Purchase Date",
      "Payment Status",
      "Checked In",
      "Check-in Time",
      "QR Code"
    ];

    const rows = registrations.map(reg => [
      reg.user_name || "Guest",
      reg.user_email || "N/A",
      reg.ticket_name || "N/A",
      `₹${reg.ticket_price}`,
      format(new Date(reg.created_at), "yyyy-MM-dd HH:mm"),
      reg.payment_status,
      reg.checked_in ? "Yes" : "No",
      reg.checked_in_at ? format(new Date(reg.checked_in_at), "yyyy-MM-dd HH:mm") : "N/A",
      reg.qr_code
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${event?.title || "event"}_registrations.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success("CSV exported successfully");
  };

  if (!isAdminAuthenticated) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen flex justify-center items-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center gap-4">
        <p className="text-muted-foreground">Event not found</p>
        <Button asChild>
          <Link to="/admin/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  const completedRegs = registrations.filter(r => r.payment_status === "completed");
  const checkedInCount = completedRegs.filter(r => r.checked_in).length;
  const attendanceRate = completedRegs.length > 0 ? Math.round((checkedInCount / completedRegs.length) * 100) : 0;
  const totalRevenue = completedRegs.reduce((sum, r) => sum + Number(r.payment_amount || 0), 0);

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
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold">{event.title}</h1>
              <p className="text-muted-foreground">{event.category}</p>
            </div>
            <Button onClick={exportToCSV} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Event Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Event Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{format(new Date(event.start_date), "PPP p")}</span>
                {event.end_date && <span> - {format(new Date(event.end_date), "PPP p")}</span>}
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{event.location_type === "online" ? event.meeting_link || "Online" : event.location || "TBD"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={event.status === "published" ? "default" : "secondary"}>{event.status}</Badge>
              </div>
              {event.description && <p className="text-sm text-muted-foreground">{event.description}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Host Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <span>{event.host_name}</span>
              </div>
              {event.host_email && <p className="text-sm text-muted-foreground">{event.host_email}</p>}
            </CardContent>
          </Card>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold">{completedRegs.length}</p>
              <p className="text-sm text-muted-foreground">Registrations</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold">{checkedInCount}</p>
              <p className="text-sm text-muted-foreground">Checked In</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold">{attendanceRate}%</p>
              <p className="text-sm text-muted-foreground">Attendance Rate</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-3xl font-bold">₹{totalRevenue.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Total Revenue</p>
            </CardContent>
          </Card>
        </div>

        {/* Ticket Types */}
        <Card>
          <CardHeader>
            <CardTitle>Ticket Types</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ticket Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Sold</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map((ticket, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{ticket.name}</TableCell>
                    <TableCell>₹{ticket.price}</TableCell>
                    <TableCell>{ticket.quantity || "Unlimited"}</TableCell>
                    <TableCell>{ticket.sold_count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Registrations Table */}
        <Card>
          <CardHeader>
            <CardTitle>Registrations ({registrations.length})</CardTitle>
            <CardDescription>All users who registered for this event</CardDescription>
          </CardHeader>
          <CardContent>
            {registrations.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No registrations yet</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Ticket</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Purchased</TableHead>
                      <TableHead>Payment</TableHead>
                      <TableHead>Attended</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registrations.map((reg) => (
                      <TableRow key={reg.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{reg.user_name || "Guest"}</p>
                            <p className="text-xs text-muted-foreground">{reg.user_email}</p>
                          </div>
                        </TableCell>
                        <TableCell>{reg.ticket_name}</TableCell>
                        <TableCell>₹{reg.ticket_price}</TableCell>
                        <TableCell>{format(new Date(reg.created_at), "PP")}</TableCell>
                        <TableCell>
                          <Badge variant={
                            reg.payment_status === "completed" ? "default" : 
                            reg.payment_status === "failed" ? "destructive" : 
                            "secondary"
                          }>
                            {reg.payment_status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {reg.checked_in ? (
                            <div className="flex items-center gap-1 text-green-600">
                              <Check className="h-4 w-4" />
                              <span className="text-xs">{reg.checked_in_at ? format(new Date(reg.checked_in_at), "p") : "Yes"}</span>
                            </div>
                          ) : (
                            <X className="h-4 w-4 text-muted-foreground" />
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant={reg.checked_in ? "outline" : "default"}
                              size="sm"
                              onClick={() => handleManualCheckIn(reg.id, reg.checked_in)}
                              disabled={checkingIn === reg.id || reg.payment_status !== "completed"}
                            >
                              {checkingIn === reg.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <>
                                  <UserCheck className="h-4 w-4 mr-1" />
                                  {reg.checked_in ? "Undo" : "Check In"}
                                </>
                              )}
                            </Button>
                          </div>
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
