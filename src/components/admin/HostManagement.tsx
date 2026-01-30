import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Users, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Host {
  id: string;
  profile_id: string;
  status: string | null;
  profiles: {
    name: string | null;
    email: string | null;
  } | null;
}

interface HostManagementProps {
  hosts: Host[];
  onHostsChange: () => void;
}

export default function HostManagement({ hosts, onHostsChange }: HostManagementProps) {
  const [togglingHost, setTogglingHost] = useState<string | null>(null);

  const handleToggleStatus = async (hostId: string, currentStatus: string | null) => {
    setTogglingHost(hostId);
    const newStatus = currentStatus === "active" ? "inactive" : "active";

    try {
      const { error } = await supabase
        .from("hosts")
        .update({ status: newStatus })
        .eq("id", hostId);

      if (error) throw error;

      toast.success(`Host ${newStatus === "active" ? "activated" : "deactivated"} successfully`);
      onHostsChange();
    } catch (error) {
      console.error("Error toggling host status:", error);
      toast.error("Failed to update host status");
    } finally {
      setTogglingHost(null);
    }
  };

  const activeHosts = hosts.filter(h => h.status === "active");
  const inactiveHosts = hosts.filter(h => h.status !== "active");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-purple-500/10 rounded-lg">
              <Users className="h-6 w-6 text-purple-500" />
            </div>
            <div>
              <CardTitle>Host Management</CardTitle>
              <CardDescription>
                {hosts.length} total hosts • {activeHosts.length} active
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {hosts.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hosts registered yet</p>
        ) : (
          <div className="space-y-3">
            {hosts.map((host) => (
              <div
                key={host.id}
                className="flex items-center justify-between p-3 rounded-lg border bg-card"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                    <span className="text-sm font-medium">
                      {(host.profiles?.name || host.profiles?.email || "?").charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">
                      {host.profiles?.name || "Unnamed Host"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {host.profiles?.email || "No email"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={host.status === "active" ? "default" : "secondary"}>
                    {host.status || "inactive"}
                  </Badge>
                  {togglingHost === host.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Switch
                      checked={host.status === "active"}
                      onCheckedChange={() => handleToggleStatus(host.id, host.status)}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
