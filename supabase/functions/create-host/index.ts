import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { verify } from "https://deno.land/x/djwt@v2.8/mod.ts";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response(null, { headers: corsHeaders });
    }

    try {
        const authHeader = req.headers.get("Authorization");
        if (!authHeader) {
            throw new Error("Missing Authorization header");
        }

        const token = authHeader.replace("Bearer ", "");
        const jwtSecret = Deno.env.get("JWT_SECRET") || Deno.env.get("SUPABASE_JWT_SECRET");

        if (!jwtSecret) {
            throw new Error("JWT_SECRET environment variable is not set. Please configure it using: supabase secrets set JWT_SECRET=your_jwt_secret");
        }

        // Verify JWT
        const encoder = new TextEncoder();
        const keyData = encoder.encode(jwtSecret);
        const key = await crypto.subtle.importKey(
            "raw",
            keyData,
            { name: "HMAC", hash: "SHA-256" },
            true,
            ["verify"]
        );

        const payload = await verify(token, key);

        // Check if requester is Admin
        if (payload.app_role !== "admin") {
            throw new Error("Unauthorized: Admin access required");
        }

        // Parse Body
        const { email, password, name, bio, phone } = await req.json();

        if (!email || !password || !name) {
            throw new Error("Missing required fields: email, password, name");
        }

        // Initialize Supabase Admin Client
        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        // Create User
        const { data: userData, error: createError } = await supabase.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: { name },
        });

        if (createError) throw createError;
        if (!userData.user) throw new Error("User creation failed");

        // Profile creation is handled by trigger (usually), but we need to update it with role='host'
        // wait a bit for trigger? Or just Upsert?
        // Trigger `handle_new_user` inserts basic profile.
        // We should Update it.

        const userId = userData.user.id;

        // Update Profile with Role and Details
        const { error: profileError } = await supabase
            .from("profiles")
            .update({
                role: "host",
                name: name,
                bio: bio,
                phone: phone,
            })
            .eq("user_id", userId);

        if (profileError) throw profileError;

        return new Response(
            JSON.stringify({
                success: true,
                user: userData.user,
                message: "Host created successfully"
            }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        console.error("Create Host Error:", errorMessage);
        return new Response(
            JSON.stringify({ success: false, error: errorMessage }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
});
