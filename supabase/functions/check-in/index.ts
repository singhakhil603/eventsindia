import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
    if (req.method === "OPTIONS") {
        return new Response(null, { headers: corsHeaders });
    }

    try {
        const { qrCode } = await req.json();

        if (!qrCode) {
            throw new Error("QR Code is required");
        }

        const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
        const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        // 1. Fetch registration details
        // We need to fetch guest details OR user profile details
        const { data: registration, error: fetchError } = await supabase
            .from("registrations")
            .select(`
                id,
                event_id,
                checked_in,
                checked_in_at,
                guest_name,
                user_id,
                events!inner (
                    title
                )
            `)
            .eq("qr_code", qrCode)
            .single() as { data: {
                id: string;
                event_id: string;
                checked_in: boolean;
                checked_in_at: string | null;
                guest_name: string | null;
                user_id: string | null;
                events: { title: string };
            } | null; error: any };

        if (fetchError || !registration) {
            return new Response(
                JSON.stringify({ success: false, message: "Invalid QR Code" }),
                { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // 2. Check if already checked in
        if (registration.checked_in) {
            return new Response(
                JSON.stringify({
                    success: false,
                    message: "Already checked in",
                    checkedInAt: registration.checked_in_at,
                    attendeeName: registration.guest_name || "Guest" // Fallback if name resolution fails below
                }),
                { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
        }

        // 3. Resolve Attendee Name
        let attendeeName = registration.guest_name;
        if (!attendeeName && registration.user_id) {
            const { data: profile } = await supabase
                .from("profiles")
                .select("name, email")
                .eq("id", registration.user_id) // user_id in registrations IS the profile uuid?
                // Wait, schema says: user_id UUID REFERENCES public.profiles(id)
                // YES.
                .single();

            if (profile) {
                attendeeName = profile.name || profile.email;
            }
        }

        // 4. Mark as Checked In
        const { error: updateError } = await supabase
            .from("registrations")
            .update({
                checked_in: true,
                checked_in_at: new Date().toISOString(),
            })
            .eq("id", registration.id);

        if (updateError) throw updateError;

        return new Response(
            JSON.stringify({
                success: true,
                message: "Check-in Successful",
                attendeeName: attendeeName || "Guest",
                eventName: registration.events?.title,
            }),
            { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        console.error("Check-in error:", errorMessage);
        return new Response(
            JSON.stringify({ success: false, message: errorMessage }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
});
