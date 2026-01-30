import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { create, getNumericDate } from "https://deno.land/x/djwt@v2.8/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { password } = await req.json();
    const adminPassword = Deno.env.get("ADMIN_PASSWORD");
    const jwtSecret = Deno.env.get("JWT_SECRET") || Deno.env.get("SUPABASE_JWT_SECRET");

    if (!jwtSecret) {
      throw new Error("JWT Secret not configured");
    }

    // Convert secret to key for djwt
    // Note: SUPABASE_JWT_SECRET is usually a string, we need to handle it
    // For HS256, we can use the string directly if properly encoded, or CryptoKey
    // A simple way for Deno is using crypto.subtle.importKey
    const encoder = new TextEncoder();
    const keyData = encoder.encode(jwtSecret);
    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      true,
      ["sign", "verify"]
    );

    // 1. Check Master Admin Password
    if (adminPassword && password === adminPassword) {
      console.log("Admin login successful - full access");

      const jwt = await create({ alg: "HS256", typ: "JWT" }, {
        sub: "00000000-0000-0000-0000-000000000000", // Special ID for super admin
        role: "authenticated",
        app_role: "admin",
        exp: getNumericDate(60 * 60 * 24), // 24 hours
      }, key);

      return new Response(
        JSON.stringify({
          success: true,
          role: "admin",
          access_token: jwt
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Check Host Password using secure function (bypasses RLS)
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Use the security definer function to verify passwords securely
    const { data: hostPasswordResult, error } = await supabase
      .rpc("verify_host_password", { input_password: password });

    if (error) {
      console.error("Error checking host password:", error);
      throw error;
    }

    // The function returns an array of results
    const hostPassword = hostPasswordResult && hostPasswordResult.length > 0 
      ? hostPasswordResult[0] 
      : null;

    if (hostPassword) {
      // Logic: Prefer host_id (Profile) but fallback to hosts_id (Standalone)
      const effectiveHostId = hostPassword.host_id || hostPassword.hosts_id;

      console.log("Host login successful for:", effectiveHostId);

      const jwt = await create({ alg: "HS256", typ: "JWT" }, {
        sub: effectiveHostId,
        role: "authenticated",
        app_role: "host",
        host_id: effectiveHostId,
        exp: getNumericDate(60 * 60 * 24), // 24 hours
      }, key);

      return new Response(
        JSON.stringify({
          success: true,
          role: "host",
          hostId: effectiveHostId,
          access_token: jwt
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Invalid password attempt");
    return new Response(
      JSON.stringify({ success: false, error: "Invalid password" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Admin verify error:", errorMessage);
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
