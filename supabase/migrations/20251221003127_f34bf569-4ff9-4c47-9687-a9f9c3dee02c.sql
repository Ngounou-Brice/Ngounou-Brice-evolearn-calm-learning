-- Fix function search path for notify_on_new_assignment
CREATE OR REPLACE FUNCTION public.notify_on_new_assignment()
RETURNS TRIGGER AS $$
DECLARE
  enrolled_student RECORD;
  course_title TEXT;
BEGIN
  -- Get course title
  SELECT title INTO course_title FROM public.courses WHERE id = NEW.course_id;

  -- Notify all enrolled students
  FOR enrolled_student IN
    SELECT student_id FROM public.enrollments WHERE course_id = NEW.course_id
  LOOP
    INSERT INTO public.notifications (user_id, type, title, message, metadata)
    VALUES (
      enrolled_student.student_id,
      'new_assignment',
      'New Assignment',
      'A new assignment "' || NEW.title || '" has been posted in "' || course_title || '"' ||
      CASE WHEN NEW.due_date IS NOT NULL THEN '. Due: ' || to_char(NEW.due_date, 'Mon DD, YYYY') ELSE '' END,
      jsonb_build_object('assignment_id', NEW.id, 'course_id', NEW.course_id, 'due_date', NEW.due_date)
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;