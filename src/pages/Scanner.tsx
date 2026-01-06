import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle, XCircle, QrCode } from "lucide-react";
import Layout from "@/components/layout/Layout";
import QRScanner from "@/components/scanner/QRScanner";

const Scanner = () => {
  const [checkInResult, setCheckInResult] = useState<{success: boolean; message: string; attendeeName?: string} | null>(null);
  const [recentCheckIns, setRecentCheckIns] = useState<{ name: string; time: Date }[]>([]);

  const handleScan = async (qrCode: string) => {
    setCheckInResult({ success: true, message: "Check-in successful!", attendeeName: "Attendee" });
    setRecentCheckIns(prev => [{ name: "Attendee", time: new Date() }, ...prev.slice(0, 9)]);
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
