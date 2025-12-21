import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-COURSE-CHECKOUT] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? ""
  );

  try {
    logStep("Function started");

    const { courseId } = await req.json();
    if (!courseId) throw new Error("Course ID is required");
    logStep("Course ID received", { courseId });

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get user profile for name
    const { data: profile } = await supabaseClient
      .from("profiles")
      .select("full_name")
      .eq("user_id", user.id)
      .single();

    // Fetch course details
    const { data: course, error: courseError } = await supabaseClient
      .from("courses")
      .select("id, title, price, is_free")
      .eq("id", courseId)
      .single();

    if (courseError || !course) {
      throw new Error("Course not found");
    }
    logStep("Course fetched", { courseId: course.id, title: course.title, price: course.price });

    if (course.is_free || (course.price || 0) === 0) {
      throw new Error("This course is free - no payment required");
    }

    // Check if already enrolled
    const { data: existingEnrollment } = await supabaseClient
      .from("enrollments")
      .select("id")
      .eq("course_id", courseId)
      .eq("student_id", user.id)
      .maybeSingle();

    if (existingEnrollment) {
      throw new Error("You are already enrolled in this course");
    }

    // Create Flutterwave payment
    const flutterwaveSecretKey = Deno.env.get("FLUTTERWAVE_SECRET_KEY");
    if (!flutterwaveSecretKey) {
      throw new Error("Payment system not configured");
    }

    const origin = req.headers.get("origin") || "http://localhost:5173";
    const txRef = `course_${courseId}_${user.id}_${Date.now()}`;
    
    // Price is stored in XOF (Franc CFA)
    const amount = course.price || 0;

    const paymentPayload = {
      tx_ref: txRef,
      amount: amount,
      currency: "XOF",
      redirect_url: `${origin}/payment-success?course_id=${courseId}&tx_ref=${txRef}`,
      customer: {
        email: user.email,
        name: profile?.full_name || user.email.split("@")[0],
      },
      customizations: {
        title: "Izilearn Course",
        description: `Enrollment in ${course.title}`,
      },
      payment_options: "mobilemoney",
      meta: {
        course_id: courseId,
        user_id: user.id,
      },
    };

    logStep("Creating Flutterwave payment", { txRef, amount, currency: "XOF" });

    const flutterwaveResponse = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${flutterwaveSecretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paymentPayload),
    });

    const flutterwaveData = await flutterwaveResponse.json();
    
    if (flutterwaveData.status !== "success") {
      logStep("Flutterwave error", flutterwaveData);
      throw new Error(flutterwaveData.message || "Failed to create payment");
    }

    logStep("Payment link created", { link: flutterwaveData.data.link });

    return new Response(JSON.stringify({ url: flutterwaveData.data.link }), {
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
