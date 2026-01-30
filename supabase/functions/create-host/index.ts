import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { verify } from "https://deno.land/x/djwt@v2.8/mod.ts";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Hash password using the same algorithm as the database function
async function hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password + "eventplatform_salt_2024");
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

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

        // Check if a profile with this email already exists and is a host
        const { data: existingProfile } = await supabase
            .from("profiles")
            .select("id, role")
            .eq("email", email)
            .maybeSingle();

        if (existingProfile) {
            // Check if this profile already has a hosts entry
            const { data: existingHost } = await supabase
                .from("hosts")
                .select("id")
                .eq("profile_id", existingProfile.id)
                .maybeSingle();

            if (existingHost) {
                throw new Error(`A host with email ${email} already exists`);
            }
        }

        // Check if auth user already exists
        const { data: existingUsers } = await supabase.auth.admin.listUsers();
        const existingUser = existingUsers?.users?.find(u => u.email === email);

        let userId: string;

        if (existingUser) {
            userId = existingUser.id;
            console.log("Using existing auth user:", userId);
        } else {
            // Create new auth user
            const { data: userData, error: createError } = await supabase.auth.admin.createUser({
                email,
                password,
                email_confirm: true,
                user_metadata: { name },
            });

            if (createError) throw createError;
            if (!userData.user) throw new Error("User creation failed");
            userId = userData.user.id;
            console.log("Created new auth user:", userId);
        }

        // Wait briefly for trigger to create profile
        await new Promise(resolve => setTimeout(resolve, 500));

        // Upsert Profile with role = 'host' and all profile data
        const { data: profileData, error: profileError } = await supabase
            .from("profiles")
            .upsert({
                user_id: userId,
                name: name,
                bio: bio || null,
                phone: phone || null,
                email: email,
                role: "host",
            }, { onConflict: 'user_id' })
            .select("id")
            .single();

        if (profileError) {
            console.error("Profile upsert error:", profileError);
            throw profileError;
        }

        console.log("Profile upserted:", profileData.id);

        // Hash the password for storage in hosts table
        const hashedPassword = await hashPassword(password);

        // Insert into hosts table (lean: only profile_id, password, status)
        const { data: hostData, error: hostError } = await supabase
            .from("hosts")
            .insert({
                profile_id: profileData.id,
                password: hashedPassword,
                status: "active",
            })
            .select("id")
            .single();

        if (hostError) {
            console.error("Host insert error:", hostError);
            throw hostError;
        }

        console.log("Host created successfully:", hostData.id);

        return new Response(
            JSON.stringify({
                success: true,
                userId: userId,
                profileId: profileData.id,
                hostId: hostData.id,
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
