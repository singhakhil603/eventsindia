import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle, XCircle, QrCode } from "lucide-react";
import Layout from "@/components/layout/Layout";
import QRScanner from "@/components/scanner/QRScanner";
import { track } from "@/lib/mixpanel";

const Scanner = () => {
  const [checkInResult, setCheckInResult] = useState<{ success: boolean; message: string; attendeeName?: string } | null>(null);
  const [recentCheckIns, setRecentCheckIns] = useState<{ name: string; time: Date }[]>([]);

  const { toast } = useToast();
  // Using global supabase client is fine here as this page is for Host scanning
  // But wait, the Host needs to appear "authenticated" for RLS if we query tables manually
  // The 'check-in' edge function uses service role key so it bypasses RLS
  // So the host just needs the Anon key or their Admin JWT.
  // Since we use functions.invoke, it sends the current session token automatically.

  const handleScan = async (qrCode: string) => {
    try {
      const { data, error } = await supabase.functions.invoke("check-in", {
        body: { qrCode }
      });

      if (error) throw error;

      if (!data.success) {
        throw new Error(data.message);
      }

      setCheckInResult({
        success: true,
        message: data.message,
        attendeeName: data.attendeeName
      });
      setRecentCheckIns(prev => [{ name: data.attendeeName || "Guest", time: new Date() }, ...prev.slice(0, 9)]);
      track("Attendee Checked In", {
        attendee_name: data.attendeeName,
        qr_code: qrCode,
        scanner: "host_mobile",
      });
      toast({
        title: "Check-in Successful",
        description: `Welcome, ${data.attendeeName}!`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Scan failed";
      setCheckInResult({
        success: false,
        message: message
      });
      track("Check-in Failed", {
        qr_code: qrCode,
        error: message,
        scanner: "host_mobile",
      });
      toast({
        variant: "destructive",
        title: "Check-in Failed",
        description: message,
      });
    }
  };

  return (
    <Layout>
      <div className="container max-w-2xl py-8">
        <Button variant="ghost" size="sm" asChild className="mb-6">
          <Link to="/"><ArrowLeft className="mr-2 h-4 w-4" />Back</Link>
        </Button>
        <h1 className="mb-6 text-center font-serif text-3xl font-bold">QR Scanner</h1>
        <Card className="mb-6">
          <CardHeader><CardTitle className="flex items-center gap-2"><QrCode className="h-5 w-5" />Scan QR Code</CardTitle></CardHeader>
          <CardContent><QRScanner onScan={handleScan} /></CardContent>
        </Card>
        {checkInResult && (
          <Card className={`mb-6 border-2 ${checkInResult.success ? "border-green-500" : "border-destructive"}`}>
            <CardContent className="pt-6 flex items-center gap-4">
              {checkInResult.success ? <CheckCircle className="h-12 w-12 text-green-500" /> : <XCircle className="h-12 w-12 text-destructive" />}
              <div><h3 className="text-lg font-semibold">{checkInResult.message}</h3>{checkInResult.attendeeName && <p className="text-muted-foreground">{checkInResult.attendeeName}</p>}</div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Scanner;
