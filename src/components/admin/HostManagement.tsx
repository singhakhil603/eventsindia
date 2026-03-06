import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Users, Loader2, X, Eye } from "lucide-react";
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
  selectedHostId?: string | null;
  onSelectHost?: (hostId: string | null) => void;
}

export default function HostManagement({ 
  hosts, 
  onHostsChange, 
  selectedHostId, 
  onSelectHost 
}: HostManagementProps) {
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

  const handleHostClick = (hostId: string) => {
    if (onSelectHost) {
      onSelectHost(selectedHostId === hostId ? null : hostId);
    }
  };

  const activeHosts = hosts.filter(h => h.status === "active");
  const selectedHost = selectedHostId ? hosts.find(h => h.id === selectedHostId) : null;

  return (
    <Card className="mb-8">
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
                {selectedHost && (
                  <span className="ml-2 text-primary">
                    • Viewing {selectedHost.profiles?.name || "host"}'s events
                  </span>
                )}
              </CardDescription>
            </div>
          </div>
          {selectedHostId && onSelectHost && (
            <Button variant="outline" size="sm" onClick={() => onSelectHost(null)}>
              <X className="h-4 w-4 mr-1" />
              Clear Filter
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {hosts.length === 0 ? (
          <p className="text-muted-foreground text-sm">No hosts registered yet</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {hosts.map((host) => (
              <div
                key={host.id}
                className={`flex items-center justify-between p-3 rounded-lg border bg-card cursor-pointer transition-all hover:shadow-md ${
                  selectedHostId === host.id ? "ring-2 ring-primary border-primary" : ""
                }`}
                onClick={() => handleHostClick(host.id)}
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
                  {selectedHostId === host.id && (
                    <Eye className="h-4 w-4 text-primary" />
                  )}
                  <Badge variant={host.status === "active" ? "default" : "secondary"}>
                    {host.status || "inactive"}
                  </Badge>
                  {togglingHost === host.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <div onClick={(e) => e.stopPropagation()}>
                      <Switch
                        checked={host.status === "active"}
                        onCheckedChange={() => handleToggleStatus(host.id, host.status)}
                      />
                    </div>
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
