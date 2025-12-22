import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[VERIFY-FLUTTERWAVE-PAYMENT] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    logStep("Function started");

    const { txRef, transactionId, courseId } = await req.json();
    
    if (!txRef && !transactionId) {
      throw new Error("Transaction reference or ID is required");
    }

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    
    const user = userData.user;
    if (!user) throw new Error("User not authenticated");
    logStep("User authenticated", { userId: user.id });

    const flutterwaveSecretKey = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
    if (!flutterwaveSecretKey) {
      throw new Error("Payment system not configured");
    }

    // Verify payment with Flutterwave
    let verifyUrl = "";
    if (transactionId) {
      verifyUrl = `https://api.flutterwave.com/v3/transactions/${transactionId}/verify`;
    } else {
      verifyUrl = `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${txRef}`;
    }

    logStep("Verifying payment", { txRef, transactionId });

    const verifyResponse = await fetch(verifyUrl, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${flutterwaveSecretKey}`,
      },
    });

    const verifyData = await verifyResponse.json();
    logStep("Verification response", { status: verifyData.status, paymentStatus: verifyData.data?.status });

    if (verifyData.status !== "success" || verifyData.data?.status !== "successful") {
      return new Response(JSON.stringify({ 
        verified: false, 
        status: verifyData.data?.status || "failed",
        message: "Payment not verified" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Payment verified - SECURITY: Only trust payment metadata, not client input
    const meta = verifyData.data.meta;
    
    // Extract course_id and user_id ONLY from payment metadata
    const verifiedCourseId = meta?.course_id;
    const verifiedUserId = meta?.user_id;

    // Validate that payment metadata exists
    if (!verifiedCourseId) {
      logStep("SECURITY: Missing course_id in payment metadata");
      return new Response(JSON.stringify({ 
        verified: true, 
        enrolled: false,
        status: "successful",
        message: "Payment verified but course enrollment failed - missing payment metadata" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // SECURITY: Verify the authenticated user matches the payment owner
    if (verifiedUserId && verifiedUserId !== user.id) {
      logStep("SECURITY: User mismatch", { paymentUserId: verifiedUserId, authUserId: user.id });
      return new Response(JSON.stringify({ 
        verified: false,
        status: "unauthorized",
        message: "This payment belongs to a different user" 
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 403,
      });
    }

    // Use authenticated user's ID for enrollment (fallback if metadata missing)
    const enrollUserId = verifiedUserId || user.id;

    // Check if already enrolled
    const { data: existingEnrollment } = await supabaseAdmin
      .from("enrollments")
      .select("id")
      .eq("course_id", verifiedCourseId)
      .eq("student_id", enrollUserId)
      .maybeSingle();

    if (!existingEnrollment) {
      const { error: enrollError } = await supabaseAdmin
        .from("enrollments")
        .insert({
          course_id: verifiedCourseId,
          student_id: enrollUserId,
        });

      if (enrollError && !enrollError.message.includes("duplicate")) {
        logStep("Enrollment error", { error: enrollError.message });
      } else {
        logStep("Enrollment created", { courseId: verifiedCourseId, userId: enrollUserId });
      }
    }

    return new Response(JSON.stringify({ 
      verified: true, 
      status: "successful",
      enrolled: true 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
