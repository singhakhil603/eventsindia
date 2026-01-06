import { createContext, useContext, useState, ReactNode, useEffect } from "react";

interface AdminAuthContextType {
  isAdminAuthenticated: boolean;
  adminRole: "admin" | "host" | null;
  hostId: string | null;
  adminLogin: (password: string) => Promise<boolean>;
  adminLogout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

const ADMIN_SESSION_KEY = "admin_session";
const ADMIN_ROLE_KEY = "admin_role";
const ADMIN_HOST_ID_KEY = "admin_host_id";

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminRole, setAdminRole] = useState<"admin" | "host" | null>(null);
  const [hostId, setHostId] = useState<string | null>(null);

  useEffect(() => {
    // Check for existing admin session
    const session = sessionStorage.getItem(ADMIN_SESSION_KEY);
    const role = sessionStorage.getItem(ADMIN_ROLE_KEY) as "admin" | "host" | null;
    const storedHostId = sessionStorage.getItem(ADMIN_HOST_ID_KEY);
    
    if (session === "authenticated") {
      setIsAdminAuthenticated(true);
      setAdminRole(role);
      setHostId(storedHostId);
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
      
      if (data.success) {
        setIsAdminAuthenticated(true);
        setAdminRole(data.role);
        setHostId(data.hostId);
        sessionStorage.setItem(ADMIN_SESSION_KEY, "authenticated");
        sessionStorage.setItem(ADMIN_ROLE_KEY, data.role);
        if (data.hostId) {
          sessionStorage.setItem(ADMIN_HOST_ID_KEY, data.hostId);
        }
        return true;
      }
      return false;
    } catch (error) {
      console.error("Admin login error:", error);
      return false;
    }
  };

  const adminLogout = () => {
    setIsAdminAuthenticated(false);
    setAdminRole(null);
    setHostId(null);
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    sessionStorage.removeItem(ADMIN_ROLE_KEY);
    sessionStorage.removeItem(ADMIN_HOST_ID_KEY);
  };

  return (
    <AdminAuthContext.Provider value={{ isAdminAuthenticated, adminRole, hostId, adminLogin, adminLogout }}>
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
