import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationEmailRequest {
  user_id: string;
  type: "grade" | "course_approved" | "new_assignment";
  title: string;
  message: string;
  metadata?: Record<string, unknown>;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { user_id, type, title, message, metadata }: NotificationEmailRequest = await req.json();

    console.log("Sending notification email:", { user_id, type, title });

    // Get user email from auth.users
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(user_id);

    if (userError || !userData?.user?.email) {
      console.error("Failed to get user email:", userError);
      return new Response(
        JSON.stringify({ error: "Failed to get user email" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const userEmail = userData.user.email;

    // Get user's full name from profiles
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("user_id", user_id)
      .single();

    const userName = profile?.full_name || "Student";

    // Email templates based on notification type
    const emailTemplates: Record<string, { subject: string; html: string }> = {
      grade: {
        subject: `📊 ${title}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #4f46e5;">Grade Notification</h1>
            <p>Hello ${userName},</p>
            <p>${message}</p>
            ${metadata?.points ? `<p style="font-size: 24px; font-weight: bold; color: #10b981;">Score: ${metadata.points} points</p>` : ""}
            <p>Log in to your dashboard to view the full feedback.</p>
            <p>Best regards,<br>The Learning Platform Team</p>
          </div>
        `,
      },
      course_approved: {
        subject: `✅ ${title}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #10b981;">Course Approved!</h1>
            <p>Hello ${userName},</p>
            <p>${message}</p>
            <p>Your course is now live and students can start enrolling.</p>
            <p>Best regards,<br>The Learning Platform Team</p>
          </div>
        `,
      },
      new_assignment: {
        subject: `📝 ${title}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #f59e0b;">New Assignment</h1>
            <p>Hello ${userName},</p>
            <p>${message}</p>
            ${metadata?.due_date ? `<p style="color: #ef4444; font-weight: bold;">Due Date: ${new Date(metadata.due_date as string).toLocaleDateString()}</p>` : ""}
            <p>Log in to your dashboard to view and submit the assignment.</p>
            <p>Best regards,<br>The Learning Platform Team</p>
          </div>
        `,
      },
    };

    const template = emailTemplates[type] || {
      subject: title,
      html: `<p>${message}</p>`,
    };

    const emailResponse = await resend.emails.send({
      from: "Learning Platform <onboarding@resend.dev>",
      to: [userEmail],
      subject: template.subject,
      html: template.html,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, emailResponse }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-notification-email function:", error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
