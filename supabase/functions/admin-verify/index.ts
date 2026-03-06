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
    const { password, email, login_type } = await req.json();
    const adminPassword = Deno.env.get("ADMIN_PASSWORD");
    const jwtSecret = Deno.env.get("JWT_SECRET") || Deno.env.get("SUPABASE_JWT_SECRET");

    if (!jwtSecret) {
      throw new Error("JWT Secret not configured");
    }

    const encoder = new TextEncoder();
    const keyData = encoder.encode(jwtSecret);
    const key = await crypto.subtle.importKey(
      "raw",
      keyData,
      { name: "HMAC", hash: "SHA-256" },
      true,
      ["sign", "verify"]
    );

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Check Master Admin Password (password-only login)
    if (!email && adminPassword && password === adminPassword) {
      console.log("Admin login successful - full access");

      const jwt = await create({ alg: "HS256", typ: "JWT" }, {
        sub: "00000000-0000-0000-0000-000000000000",
        role: "authenticated",
        app_role: "admin",
        exp: getNumericDate(60 * 60 * 24),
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

    // 2. Email + Password login for hosts (Supabase Auth)
    if (email && password && login_type === "email") {
      // Verify credentials with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError || !authData.user) {
        console.log("Invalid email/password");
        return new Response(
          JSON.stringify({ success: false, error: authError?.message || "Invalid credentials" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Get profile and check if they're a host
      const { data: profile } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("user_id", authData.user.id)
        .single();

      if (!profile || profile.role !== "host") {
        return new Response(
          JSON.stringify({ success: false, error: "Unauthorized: Not a host account" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Check if there's a corresponding host entry
      const { data: hostData } = await supabase
        .from("hosts")
        .select("id, status")
        .eq("profile_id", profile.id)
        .single();

      if (!hostData || hostData.status !== "active") {
        return new Response(
          JSON.stringify({ success: false, error: "Host account is not active" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log("Host email login successful for:", hostData.id);

      // Create custom JWT with app_role claim
      const jwt = await create({ alg: "HS256", typ: "JWT" }, {
        sub: hostData.id, // Use host ID (for RLS matching on host_ref)
        role: "authenticated",
        app_role: "host",
        host_id: hostData.id,
        profile_id: profile.id,
        exp: getNumericDate(60 * 60 * 24),
      }, key);

      return new Response(
        JSON.stringify({
          success: true,
          role: "host",
          hostId: hostData.id,
          access_token: jwt
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Password-only login for hosts (legacy)
    if (password && !email) {
      const { data: hostPasswordResult, error } = await supabase
        .rpc("verify_host_password", { input_password: password });

      if (error) {
        console.error("Error checking host password:", error);
        throw error;
      }

      const hostPassword = hostPasswordResult && hostPasswordResult.length > 0 
        ? hostPasswordResult[0] 
        : null;

      if (hostPassword) {
        const effectiveHostId = hostPassword.host_id || hostPassword.hosts_id;
        console.log("Host password login successful for:", effectiveHostId);

        const jwt = await create({ alg: "HS256", typ: "JWT" }, {
          sub: effectiveHostId,
          role: "authenticated",
          app_role: "host",
          host_id: effectiveHostId,
          exp: getNumericDate(60 * 60 * 24),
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
    }

    console.log("Invalid password attempt");
    return new Response(
      JSON.stringify({ success: false, error: "Invalid credentials" }),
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
