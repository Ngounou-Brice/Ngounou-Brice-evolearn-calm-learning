-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can only view their own notifications
CREATE POLICY "Users can view their own notifications"
ON public.notifications FOR SELECT
USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update their own notifications"
ON public.notifications FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own notifications
CREATE POLICY "Users can delete their own notifications"
ON public.notifications FOR DELETE
USING (auth.uid() = user_id);

-- System can insert notifications (via trigger/function)
CREATE POLICY "System can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Function to create notification when grade is added
CREATE OR REPLACE FUNCTION public.notify_on_grade()
RETURNS TRIGGER AS $$
DECLARE
  student_id UUID;
  assignment_title TEXT;
BEGIN
  -- Get student_id from submission
  SELECT s.student_id, a.title INTO student_id, assignment_title
  FROM public.submissions s
  JOIN public.assignments a ON a.id = s.assignment_id
  WHERE s.id = NEW.submission_id;

  -- Create notification
  INSERT INTO public.notifications (user_id, type, title, message, metadata)
  VALUES (
    student_id,
    'grade',
    'New Grade Received',
    'Your submission for "' || assignment_title || '" has been graded: ' || NEW.points || ' points',
    jsonb_build_object('submission_id', NEW.submission_id, 'points', NEW.points)
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for grade notifications
CREATE TRIGGER on_grade_insert
AFTER INSERT ON public.grades
FOR EACH ROW EXECUTE FUNCTION public.notify_on_grade();

-- Function to notify teacher when course is approved
CREATE OR REPLACE FUNCTION public.notify_on_course_approval()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status != 'approved' AND NEW.status = 'approved' THEN
    INSERT INTO public.notifications (user_id, type, title, message, metadata)
    VALUES (
      NEW.teacher_id,
      'course_approved',
      'Course Approved!',
      'Your course "' || NEW.title || '" has been approved and is now available to students.',
      jsonb_build_object('course_id', NEW.id)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger for course approval notifications
CREATE TRIGGER on_course_approval
AFTER UPDATE ON public.courses
FOR EACH ROW EXECUTE FUNCTION public.notify_on_course_approval();

-- Function to notify students when new assignment is created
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

-- Trigger for new assignment notifications
CREATE TRIGGER on_assignment_insert
AFTER INSERT ON public.assignments
FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_assignment();