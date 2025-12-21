import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STRIPE-WEBHOOK] ${step}${detailsStr}`);
};

serve(async (req) => {
  const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
    apiVersion: "2025-08-27.basil",
  });

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  try {
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      logStep("ERROR", { message: "No Stripe signature found" });
      return new Response("No signature", { status: 400 });
    }

    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    if (!webhookSecret) {
      logStep("ERROR", { message: "STRIPE_WEBHOOK_SECRET not configured" });
      return new Response("Webhook secret not configured", { status: 500 });
    }

    let event: Stripe.Event;
    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
    } catch (err) {
      logStep("ERROR", { message: `Webhook signature verification failed: ${err}` });
      return new Response(`Webhook Error: ${err}`, { status: 400 });
    }

    logStep("Event received", { type: event.type, id: event.id });

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      logStep("Checkout session completed", { sessionId: session.id });

      const courseId = session.metadata?.course_id;
      const userId = session.metadata?.user_id;

      if (!courseId || !userId) {
        logStep("ERROR", { message: "Missing metadata", courseId, userId });
        return new Response("Missing metadata", { status: 400 });
      }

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
    }

    // Handle other event types if needed
    logStep("Unhandled event type", { type: event.type });
    return new Response(JSON.stringify({ received: true }), {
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
