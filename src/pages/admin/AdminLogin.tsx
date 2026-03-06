import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Lock, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function AdminLogin() {
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { adminLogin } = useAdminAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const success = await adminLogin(password);

    if (success) {
      toast.success("Access granted");
      navigate("/admin/dashboard");
    } else {
      toast.error("Invalid password");
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
            <Lock className="h-6 w-6 text-primary" />
          </div>
          <CardTitle>Admin Access</CardTitle>
          <CardDescription>Login to manage events</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="master" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="master">Master Admin</TabsTrigger>
              <TabsTrigger value="host">Host Login</TabsTrigger>
            </TabsList>

            <TabsContent value="master">
              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  type="password"
                  placeholder="Admin Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    "Access Dashboard"
                  )}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="host">
              <HostLoginForm />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

function HostLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { hostLogin } = useAdminAuth();
  const navigate = useNavigate();

  const handleHostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const { success, error } = await hostLogin(email, password);

    if (success) {
      toast.success("Host login successful");
      navigate("/admin/dashboard");
    } else {
      toast.error(error || "Login failed");
    }

    setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleHostSubmit} className="space-y-4">
        <div className="space-y-2">
          <Input
            type="email"
            placeholder="Host Email (Optional for legacy)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Logging in...
            </>
          ) : (
            "Login as Host"
          )}
        </Button>
      </form>
      
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Or</span>
        </div>
      </div>
      
      <div className="text-center space-y-3">
        <p className="text-sm text-muted-foreground">
          Want to host events on Togedr?
        </p>
        <Button variant="outline" className="w-full" asChild>
          <a href="https://forms.gle/xMNz9DhktcEkxTEu7" target="_blank" rel="noopener noreferrer">
            Become a Host
          </a>
        </Button>
      </div>
    </div>
  );
}
