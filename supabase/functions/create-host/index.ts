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
        const jwtSecret = Deno.env.get("JWT_SECRET");

        if (!jwtSecret || jwtSecret.trim().length === 0) {
            throw new Error("JWT_SECRET is not configured or is empty. Please set it in Cloud secrets.");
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

        // Check if user already exists
        const { data: existingUsers } = await supabase.auth.admin.listUsers();
        const existingUser = existingUsers?.users?.find(u => u.email === email);

        let userId: string;

        if (existingUser) {
            // User already exists - check if already a host
            const { data: existingProfile } = await supabase
                .from("profiles")
                .select("id, name")
                .eq("user_id", existingUser.id)
                .single();

            if (existingProfile && existingProfile.name) {
                throw new Error(`A host with email ${email} already exists`);
            }

            // User exists but profile incomplete - update it
            userId = existingUser.id;
            console.log("Updating existing user to host:", userId);
        } else {
            // Create new user
            const { data: userData, error: createError } = await supabase.auth.admin.createUser({
                email,
                password,
                email_confirm: true,
                user_metadata: { name },
            });

            if (createError) throw createError;
            if (!userData.user) throw new Error("User creation failed");
            userId = userData.user.id;
        }

        // Wait briefly for trigger to create profile
        await new Promise(resolve => setTimeout(resolve, 500));

        // Upsert Profile with Host Details
        const { error: profileError } = await supabase
            .from("profiles")
            .upsert({
                user_id: userId,
                name: name,
                bio: bio,
                phone: phone,
                email: email,
            }, { onConflict: 'user_id' });

        if (profileError) throw profileError;

        return new Response(
            JSON.stringify({
                success: true,
                userId: userId,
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
