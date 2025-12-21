-- Update notify_on_grade to also trigger email
CREATE OR REPLACE FUNCTION public.notify_on_grade()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  student_id UUID;
  assignment_title TEXT;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  -- Get student_id from submission
  SELECT s.student_id, a.title INTO student_id, assignment_title
  FROM public.submissions s
  JOIN public.assignments a ON a.id = s.assignment_id
  WHERE s.id = NEW.submission_id;

  notification_title := 'New Grade Received';
  notification_message := 'Your submission for "' || assignment_title || '" has been graded: ' || NEW.points || ' points';

  -- Create in-app notification
  INSERT INTO public.notifications (user_id, type, title, message, metadata)
  VALUES (
    student_id,
    'grade',
    notification_title,
    notification_message,
    jsonb_build_object('submission_id', NEW.submission_id, 'points', NEW.points)
  );

  -- Trigger email notification via edge function
  PERFORM net.http_post(
    url := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-notification-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := jsonb_build_object(
      'user_id', student_id,
      'type', 'grade',
      'title', notification_title,
      'message', notification_message,
      'metadata', jsonb_build_object('points', NEW.points)
    )
  );

  RETURN NEW;
END;
$function$;

-- Update notify_on_course_approval to also trigger email
CREATE OR REPLACE FUNCTION public.notify_on_course_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  IF OLD.status != 'approved' AND NEW.status = 'approved' THEN
    notification_title := 'Course Approved!';
    notification_message := 'Your course "' || NEW.title || '" has been approved and is now available to students.';

    -- Create in-app notification
    INSERT INTO public.notifications (user_id, type, title, message, metadata)
    VALUES (
      NEW.teacher_id,
      'course_approved',
      notification_title,
      notification_message,
      jsonb_build_object('course_id', NEW.id)
    );

    -- Trigger email notification via edge function
    PERFORM net.http_post(
      url := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-notification-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
      ),
      body := jsonb_build_object(
        'user_id', NEW.teacher_id,
        'type', 'course_approved',
        'title', notification_title,
        'message', notification_message,
        'metadata', jsonb_build_object('course_id', NEW.id)
      )
    );
  END IF;
  RETURN NEW;
END;
$function$;

-- Update notify_on_new_assignment to also trigger email
CREATE OR REPLACE FUNCTION public.notify_on_new_assignment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  enrolled_student RECORD;
  course_title TEXT;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  -- Get course title
  SELECT title INTO course_title FROM public.courses WHERE id = NEW.course_id;

  notification_title := 'New Assignment';
  notification_message := 'A new assignment "' || NEW.title || '" has been posted in "' || course_title || '"' ||
    CASE WHEN NEW.due_date IS NOT NULL THEN '. Due: ' || to_char(NEW.due_date, 'Mon DD, YYYY') ELSE '' END;

  -- Notify all enrolled students
  FOR enrolled_student IN
    SELECT student_id FROM public.enrollments WHERE course_id = NEW.course_id
  LOOP
    -- Create in-app notification
    INSERT INTO public.notifications (user_id, type, title, message, metadata)
    VALUES (
      enrolled_student.student_id,
      'new_assignment',
      notification_title,
      notification_message,
      jsonb_build_object('assignment_id', NEW.id, 'course_id', NEW.course_id, 'due_date', NEW.due_date)
    );

    -- Trigger email notification via edge function
    PERFORM net.http_post(
      url := current_setting('app.settings.supabase_url', true) || '/functions/v1/send-notification-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
      ),
      body := jsonb_build_object(
        'user_id', enrolled_student.student_id,
        'type', 'new_assignment',
        'title', notification_title,
        'message', notification_message,
        'metadata', jsonb_build_object('due_date', NEW.due_date)
      )
    );
  END LOOP;

  RETURN NEW;
END;
$function$;