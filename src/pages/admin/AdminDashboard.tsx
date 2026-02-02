import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Loader2, LogOut, Calendar, Users, DollarSign, TrendingUp, Eye, KeyRound, UserPlus } from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import HostManagement from "@/components/admin/HostManagement";

interface EventWithStats {
  id: string;
  title: string;
  start_date: string;
  end_date: string | null;
  location: string | null;
  location_type: string;
  status: string;
  category: string | null;
  host_id: string;
  host_name: string | null;
  total_registrations: number;
  checked_in_count: number;
  total_revenue: number;
}

interface HostProfile {
  id: string;
  profile_id: string;
  status: string | null;
  profiles: {
    name: string | null;
    email: string | null;
  } | null;
}

interface AllHostsData {
  id: string;
  profile_id: string;
  status: string | null;
  profiles: {
    name: string | null;
    email: string | null;
  } | null;
}

export default function AdminDashboard() {
  const { isAdminAuthenticated, adminLogout, adminRole, hostId } = useAdminAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventWithStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hosts, setHosts] = useState<HostProfile[]>([]);
  const [allHosts, setAllHosts] = useState<AllHostsData[]>([]);
  const [selectedHostId, setSelectedHostId] = useState<string>("");
  const [filterHostId, setFilterHostId] = useState<string | null>(null);
  const [newHostPassword, setNewHostPassword] = useState("");
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    if (!isAdminAuthenticated) {
      navigate("/admin");
      return;
    }
    fetchEvents();
    if (adminRole === "admin") {
      fetchHosts();
      fetchAllHosts();
    }
  }, [isAdminAuthenticated, navigate, adminRole]);

  const fetchHosts = async () => {
    // Fetch active hosts with joined profile data (for password dialog)
    const { data: hostsData } = await supabase
      .from("hosts")
      .select(`
        id, profile_id, status,
        profiles!inner (name, email)
      `)
      .eq("status", "active");

    setHosts((hostsData as HostProfile[]) || []);
  };

  const fetchAllHosts = async () => {
    // Fetch ALL hosts (active and inactive) for host management
    const { data: hostsData } = await supabase
      .from("hosts")
      .select(`
        id, profile_id, status,
        profiles!inner (name, email)
      `);

    setAllHosts((hostsData as AllHostsData[]) || []);
  };

  const fetchEvents = async () => {
    try {
      // Fetch events - filter by host_id if logged in as host
      let eventsQuery = supabase
        .from("events")
        .select(`
          id, title, start_date, end_date, location, location_type, status, category,
          host_id, host_ref
        `)
        .order("start_date", { ascending: false });

      if (adminRole === "host" && hostId) {
        // Support both user hosts (host_id) and standalone hosts (host_ref)
        eventsQuery = eventsQuery.or(`host_id.eq.${hostId},host_ref.eq.${hostId}`);
      }

      const { data: eventsData, error: eventsError } = await eventsQuery;

      if (eventsError) throw eventsError;

      // Get names for all hosts (canonical profiles and legacy standalone)
      const directProfileIds = [...new Set(eventsData?.filter(e => e.host_id).map(e => e.host_id) || [])];
      const legacyHostRefs = [...new Set(eventsData?.filter(e => e.host_ref).map(e => e.host_ref) || [])];

      // Map to store hostname by ID (can be profile ID or host ID)
      const nameMap = new Map<string, string>();

      // 1. Resolve from direct profile IDs (host_id)
      if (directProfileIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, name")
          .in("id", directProfileIds);
        profiles?.forEach(p => p.name && nameMap.set(p.id, p.name));
      }

      // 2. Resolve from host_ref (hosts table joined with profiles)
      if (legacyHostRefs.length > 0) {
        const { data: hostsWithProfiles } = await supabase
          .from("hosts")
          .select(`
            id,
            profiles (name)
          `)
          .in("id", legacyHostRefs);

        hostsWithProfiles?.forEach(h => {
          if (h.profiles && (h.profiles as any).name) {
            nameMap.set(h.id, (h.profiles as any).name);
          }
        });
      }

      // Get registrations for each event
      const { data: registrations } = await supabase
        .from("registrations")
        .select("event_id, checked_in, payment_status");

      // Get payments
      const { data: payments } = await supabase
        .from("payments")
        .select("registration_id, amount, status");

      // Get registration IDs for payment mapping
      const { data: regData } = await supabase
        .from("registrations")
        .select("id, event_id");

      // Build stats per event
      const eventStats = eventsData?.map(event => {
        const eventRegs = registrations?.filter(r => r.event_id === event.id && r.payment_status === "completed") || [];
        const checkedIn = eventRegs.filter(r => r.checked_in).length;

        // Calculate revenue - use payment status from payments table
        const eventRegIds = regData?.filter(r => r.event_id === event.id).map(r => r.id) || [];
        const eventPayments = payments?.filter(p => eventRegIds.includes(p.registration_id) && (p.status === "captured" || p.status === "created")) || [];
        const revenue = eventPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

        // Resolve host name: prioritize host_ref match, then host_id match
        const hostName = (event.host_ref ? nameMap.get(event.host_ref) : null) ||
          (event.host_id ? nameMap.get(event.host_id) : null) ||
          "Unknown";

        return {
          ...event,
          host_name: hostName,
          total_registrations: eventRegs.length,
          checked_in_count: checkedIn,
          total_revenue: revenue,
        };
      }) || [];

      setEvents(eventStats);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    adminLogout();
    navigate("/admin");
  };

  const handleSetHostPassword = async () => {
    if (!selectedHostId || !newHostPassword) {
      toast.error("Please select a host and enter a password");
      return;
    }

    setIsSavingPassword(true);
    try {
      // Hash the password before storing
      const encoder = new TextEncoder();
      const data = encoder.encode(newHostPassword + "eventplatform_salt_2024");
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashedPassword = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");

      // Update password directly in the hosts table
      const { error } = await supabase
        .from("hosts")
        .update({ password: hashedPassword })
        .eq("id", selectedHostId);

      if (error) throw error;

      toast.success("Host password set successfully");
      setIsPasswordDialogOpen(false);
      setSelectedHostId("");
      setNewHostPassword("");
    } catch (error) {
      console.error("Error setting host password:", error);
      toast.error("Failed to set host password");
    } finally {
      setIsSavingPassword(false);
    }
  };

  const now = new Date();
  
  // Filter events by selected host
  const filteredEvents = filterHostId 
    ? events.filter(e => e.host_id === filterHostId || (e as any).host_ref === filterHostId)
    : events;
  
  const upcomingEvents = filteredEvents.filter(e => new Date(e.start_date) > now);
  const currentEvents = filteredEvents.filter(e => {
    const start = new Date(e.start_date);
    const end = e.end_date ? new Date(e.end_date) : start;
    return start <= now && end >= now;
  });
  const pastEvents = filteredEvents.filter(e => {
    const end = e.end_date ? new Date(e.end_date) : new Date(e.start_date);
    return end < now;
  });

  const totalRevenue = filteredEvents.reduce((sum, e) => sum + e.total_revenue, 0);
  const totalRegistrations = filteredEvents.reduce((sum, e) => sum + e.total_registrations, 0);
  const totalCheckedIn = filteredEvents.reduce((sum, e) => sum + e.checked_in_count, 0);

  if (!isAdminAuthenticated) return null;

  const EventCard = ({ event }: { event: EventWithStats }) => {
    const attendanceRate = event.total_registrations > 0
      ? Math.round((event.checked_in_count / event.total_registrations) * 100)
      : 0;

    return (
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <CardTitle className="text-lg">{event.title}</CardTitle>
              <CardDescription>
                {format(new Date(event.start_date), "PPP")} • {event.host_name}
              </CardDescription>
            </div>
            <Badge variant={event.status === "published" ? "default" : "secondary"}>
              {event.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center">
              <p className="text-2xl font-bold">{event.total_registrations}</p>
              <p className="text-xs text-muted-foreground">Registrations</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{attendanceRate}%</p>
              <p className="text-xs text-muted-foreground">Attendance</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">₹{event.total_revenue.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Revenue</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="w-full" asChild>
            <Link to={`/admin/events/${event.id}`}>
              <Eye className="h-4 w-4 mr-2" />
              View Details
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold">Admin Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              {adminRole === "admin" ? "Full Access" : "Host View"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" asChild>
              <Link to="/admin/create-event">
                <Calendar className="h-4 w-4 mr-2" />
                Create Event
              </Link>
            </Button>
            {adminRole === "admin" && (
              <Button size="sm" variant="outline" asChild>
                <Link to="/admin/create-host">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add Host
                </Link>
              </Button>
            )}
            {adminRole === "admin" && (
              <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <KeyRound className="h-4 w-4 mr-2" />
                    Set Host Password
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Set Host Password</DialogTitle>
                    <DialogDescription>
                      Create a password for a host to access only their events
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="host">Select Host</Label>
                      <Select value={selectedHostId} onValueChange={setSelectedHostId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a host" />
                        </SelectTrigger>
                        <SelectContent>
                          {hosts.map((host) => (
                            <SelectItem key={host.id} value={host.id}>
                              {(host as any).profiles?.name || (host as any).profiles?.email || "Unknown Host"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="text"
                        placeholder="Enter password for this host"
                        value={newHostPassword}
                        onChange={(e) => setNewHostPassword(e.target.value)}
                      />
                    </div>
                    <Button
                      onClick={handleSetHostPassword}
                      className="w-full"
                      disabled={isSavingPassword}
                    >
                      {isSavingPassword ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Set Password"
                      )}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Calendar className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{filteredEvents.length}</p>
                      <p className="text-sm text-muted-foreground">{filterHostId ? "Host Events" : "Total Events"}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-green-500/10 rounded-lg">
                      <Users className="h-6 w-6 text-green-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{totalRegistrations}</p>
                      <p className="text-sm text-muted-foreground">Total Registrations</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-blue-500/10 rounded-lg">
                      <TrendingUp className="h-6 w-6 text-blue-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{totalCheckedIn}</p>
                      <p className="text-sm text-muted-foreground">Total Attended</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-yellow-500/10 rounded-lg">
                      <DollarSign className="h-6 w-6 text-yellow-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold">₹{totalRevenue.toLocaleString()}</p>
                      <p className="text-sm text-muted-foreground">Total Revenue</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Host Management Section - Admin Only */}
            {adminRole === "admin" && (
              <HostManagement 
                hosts={allHosts} 
                onHostsChange={() => {
                  fetchHosts();
                  fetchAllHosts();
                }}
                selectedHostId={filterHostId}
                onSelectHost={setFilterHostId}
              />
            )}

            {/* Events Tabs */}
            <Tabs defaultValue="upcoming" className="space-y-4">
              <TabsList>
                <TabsTrigger value="upcoming">Upcoming ({upcomingEvents.length})</TabsTrigger>
                <TabsTrigger value="current">Current ({currentEvents.length})</TabsTrigger>
                <TabsTrigger value="past">Past ({pastEvents.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="upcoming">
                {upcomingEvents.length === 0 ? (
                  <Card><CardContent className="py-8 text-center text-muted-foreground">No upcoming events</CardContent></Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {upcomingEvents.map(event => <EventCard key={event.id} event={event} />)}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="current">
                {currentEvents.length === 0 ? (
                  <Card><CardContent className="py-8 text-center text-muted-foreground">No current events</CardContent></Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {currentEvents.map(event => <EventCard key={event.id} event={event} />)}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="past">
                {pastEvents.length === 0 ? (
                  <Card><CardContent className="py-8 text-center text-muted-foreground">No past events</CardContent></Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pastEvents.map(event => <EventCard key={event.id} event={event} />)}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </main>
    </div>
  );
}
