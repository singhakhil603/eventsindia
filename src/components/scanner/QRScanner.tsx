import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Camera, CameraOff, RotateCcw } from "lucide-react";

interface QRScannerProps {
  onScan: (data: string) => void;
  onError?: (error: string) => void;
}

const QRScanner = ({ onScan, onError }: QRScannerProps) => {
  const [isScanning, setIsScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const startScanner = async () => {
    if (!containerRef.current) return;

    try {
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText) => {
          console.log("QR Code scanned:", decodedText);
          onScan(decodedText);
          // Don't stop scanner automatically - let host scan multiple
        },
        (errorMessage) => {
          // Ignore frequent scan errors
        }
      );

      setIsScanning(true);
      setHasPermission(true);
    } catch (err) {
      console.error("Error starting scanner:", err);
      setHasPermission(false);
      onError?.("Camera permission denied or not available");
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch (err) {
        console.error("Error stopping scanner:", err);
      }
    }
    setIsScanning(false);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="relative aspect-square w-full max-w-md mx-auto bg-muted">
          <div id="qr-reader" ref={containerRef} className="w-full h-full" />
          
          {!isScanning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-muted">
              <Camera className="h-16 w-16 text-muted-foreground" />
              <p className="text-muted-foreground text-center px-4">
                {hasPermission === false
                  ? "Camera permission denied. Please enable camera access."
                  : "Click to start scanning QR codes"}
              </p>
              <Button onClick={startScanner}>
                <Camera className="mr-2 h-4 w-4" />
                Start Scanner
              </Button>
            </div>
          )}
        </div>

        {isScanning && (
          <div className="p-4 flex justify-center gap-2">
            <Button variant="outline" onClick={stopScanner}>
              <CameraOff className="mr-2 h-4 w-4" />
              Stop Scanner
            </Button>
            <Button variant="outline" onClick={() => { stopScanner(); setTimeout(startScanner, 100); }}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default QRScanner;
