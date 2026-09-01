import { useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AdminAuthProvider } from "@/hooks/useAdminAuth";
import { trackPageView, registerSuperProperties } from "@/lib/mixpanel";
import Index from "./pages/Index";
import Events from "./pages/Events";
import EventDetails from "./pages/EventDetails";
import EventRegistration from "./pages/EventRegistration";
import HostProfile from "./pages/HostProfile";
import Scanner from "./pages/Scanner";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminEventDetails from "./pages/admin/AdminEventDetails";
import AdminCreateEvent from "./pages/admin/AdminCreateEvent";
import AdminCreateHost from "./pages/admin/AdminCreateHost";
import TicketConfirmation from "./pages/TicketConfirmation";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import RefundPolicy from "./pages/RefundPolicy";
import HostAgreement from "./pages/HostAgreement";
import ContactUs from "./pages/ContactUs";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const PageViewTracker = () => {
  const location = useLocation();

  useEffect(() => {
    trackPageView(location.pathname);
  }, [location.pathname]);

  return null;
};

const App = () => {
  useEffect(() => {
    registerSuperProperties({
      platform: "web",
      app: "gettogedr",
    });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AdminAuthProvider>
            <PageViewTracker />
            <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/events/:id/register" element={<EventRegistration />} />
            <Route path="/hosts/:id" element={<HostProfile />} />
            <Route path="/scanner" element={<Scanner />} />
            <Route path="/ticket/:registrationId" element={<TicketConfirmation />} />
            {/* Policy Pages */}
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/host-agreement" element={<HostAgreement />} />
            <Route path="/contact" element={<ContactUs />} />
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/events/:id" element={<AdminEventDetails />} />
            <Route path="/admin/create-event" element={<AdminCreateEvent />} />
            <Route path="/admin/create-host" element={<AdminCreateHost />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AdminAuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
