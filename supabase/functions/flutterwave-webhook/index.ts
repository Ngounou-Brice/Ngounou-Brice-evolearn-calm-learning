import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[FLUTTERWAVE-WEBHOOK] ${step}${detailsStr}`);
};

serve(async (req) => {
  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    logStep("Webhook received");

    // Verify webhook signature
    const secretHash = Deno.env.get("FLUTTERWAVE_WEBHOOK_SECRET");
    const signature = req.headers.get("verif-hash");

    if (!secretHash || signature !== secretHash) {
      logStep("Invalid webhook signature");
      return new Response("Invalid signature", { status: 401 });
    }

    const payload = await req.json();
    logStep("Payload received", { event: payload.event, txRef: payload.data?.tx_ref });

    if (payload.event !== "charge.completed" || payload.data?.status !== "successful") {
      logStep("Ignoring non-successful event", { event: payload.event, status: payload.data?.status });
      return new Response(JSON.stringify({ received: true }), {
        headers: { "Content-Type": "application/json" },
        status: 200,
      });
    }

    const txRef = payload.data.tx_ref;
    const meta = payload.data.meta;

    // Extract course_id and user_id from tx_ref or meta
    let courseId = meta?.course_id;
    let userId = meta?.user_id;

    if (!courseId || !userId) {
      // Try to parse from tx_ref format: course_{courseId}_{userId}_{timestamp}
      const parts = txRef.split("_");
      if (parts.length >= 3 && parts[0] === "course") {
        courseId = parts[1];
        userId = parts[2];
      }
    }

    if (!courseId || !userId) {
      logStep("ERROR", { message: "Missing course_id or user_id", txRef, meta });
      return new Response("Missing metadata", { status: 400 });
    }

    logStep("Processing enrollment", { courseId, userId });

    // Check if already enrolled
    const { data: existingEnrollment } = await supabaseAdmin
      .from("enrollments")
      .select("id")
      .eq("course_id", courseId)
      .eq("student_id", userId)
      .maybeSingle();

    if (existingEnrollment) {
      logStep("User already enrolled", { courseId, userId });
      return new Response(JSON.stringify({ received: true, status: "already_enrolled" }), {
        headers: { "Content-Type": "application/json" },
        status: 200,
      });
    }

    // Create enrollment
    const { error: enrollError } = await supabaseAdmin
      .from("enrollments")
      .insert({
        course_id: courseId,
        student_id: userId,
      });

    if (enrollError) {
      logStep("ERROR", { message: `Failed to create enrollment: ${enrollError.message}` });
      return new Response(`Enrollment error: ${enrollError.message}`, { status: 500 });
    }

    logStep("Enrollment created successfully", { courseId, userId });

    return new Response(JSON.stringify({ received: true, status: "enrolled" }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { "Content-Type": "application/json" },
      status: 500,
    });
  }
});
