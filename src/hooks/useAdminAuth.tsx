import { createContext, useContext, useState, ReactNode, useEffect } from "react";

interface AdminAuthContextType {
  isAdminAuthenticated: boolean;
  adminRole: "admin" | "host" | null;
  hostId: string | null;
  adminLogin: (password: string) => Promise<boolean>;
  hostLogin: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  adminLogout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

const ADMIN_SESSION_KEY = "admin_session";
const ADMIN_ROLE_KEY = "admin_role";
const ADMIN_HOST_ID_KEY = "admin_host_id";
const ADMIN_TOKEN_KEY = "admin_access_token"; // New key

import { supabase } from "@/integrations/supabase/client"; // Import global client

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminRole, setAdminRole] = useState<"admin" | "host" | null>(null);
  const [hostId, setHostId] = useState<string | null>(null);

  useEffect(() => {
    // Check for existing admin session
    const session = sessionStorage.getItem(ADMIN_SESSION_KEY);
    const role = sessionStorage.getItem(ADMIN_ROLE_KEY) as "admin" | "host" | null;
    const storedHostId = sessionStorage.getItem(ADMIN_HOST_ID_KEY);
    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY);

    if (session === "authenticated" && token) {
      setIsAdminAuthenticated(true);
      setAdminRole(role);
      setHostId(storedHostId);

      // Restore Supabase session
      supabase.auth.setSession({
        access_token: token,
        refresh_token: token, // Using access token as dummy refresh (won't work for refresh but keeps session alive for duration)
      }).catch(console.error);
    }
  }, []);

  const adminLogin = async (password: string): Promise<boolean> => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-verify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ password }),
        }
      );

      const data = await response.json();

      if (data.success && data.access_token) {
        setIsAdminAuthenticated(true);
        setAdminRole(data.role);
        setHostId(data.hostId);

        sessionStorage.setItem(ADMIN_SESSION_KEY, "authenticated");
        sessionStorage.setItem(ADMIN_ROLE_KEY, data.role);
        sessionStorage.setItem(ADMIN_TOKEN_KEY, data.access_token);

        if (data.hostId) {
          sessionStorage.setItem(ADMIN_HOST_ID_KEY, data.hostId);
        }

        // Set Supabase session
        await supabase.auth.setSession({
          access_token: data.access_token,
          refresh_token: data.access_token,
        });

        return true;
      }
      return false;
    } catch (error) {
      console.error("Admin login error:", error);
      return false;
    }
  };

  const hostLogin = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // Use admin-verify edge function to get custom JWT with app_role claim
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-verify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ email, password, login_type: "email" }),
        }
      );

      const data = await response.json();

      if (!data.success) {
        return { success: false, error: data.error || "Login failed" };
      }

      setIsAdminAuthenticated(true);
      setAdminRole("host");
      setHostId(data.hostId);

      sessionStorage.setItem(ADMIN_SESSION_KEY, "authenticated");
      sessionStorage.setItem(ADMIN_ROLE_KEY, "host");
      sessionStorage.setItem(ADMIN_HOST_ID_KEY, data.hostId);
      sessionStorage.setItem(ADMIN_TOKEN_KEY, data.access_token);

      // Set Supabase session with custom JWT
      await supabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.access_token,
      });

      return { success: true };
    } catch (error: any) {
      console.error("Host login error:", error);
      return { success: false, error: error.message };
    }
  };

  const adminLogout = async () => {
    setIsAdminAuthenticated(false);
    setAdminRole(null);
    setHostId(null);

    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    sessionStorage.removeItem(ADMIN_ROLE_KEY);
    sessionStorage.removeItem(ADMIN_HOST_ID_KEY);
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);

    await supabase.auth.signOut();
  };

  return (
    <AdminAuthContext.Provider value={{ isAdminAuthenticated, adminRole, hostId, adminLogin, hostLogin, adminLogout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error("useAdminAuth must be used within an AdminAuthProvider");
  }
  return context;
}
