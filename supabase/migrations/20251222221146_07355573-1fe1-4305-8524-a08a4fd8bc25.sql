-- Single Admin Constraint: Prevent more than one admin account
-- Create function to check admin limit
CREATE OR REPLACE FUNCTION public.check_admin_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role = 'admin'::app_role THEN
    IF (SELECT COUNT(*) FROM public.user_roles WHERE role = 'admin'::app_role) >= 1 THEN
      RAISE EXCEPTION 'Only one administrator is allowed in the system';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger to enforce single admin
DROP TRIGGER IF EXISTS enforce_single_admin ON public.user_roles;
CREATE TRIGGER enforce_single_admin
BEFORE INSERT ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.check_admin_limit();

-- Function to check if admin exists (for frontend use)
CREATE OR REPLACE FUNCTION public.admin_exists()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin'::app_role)
$$;

-- Course Rating System: Create ratings table
CREATE TABLE IF NOT EXISTS public.course_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(course_id, student_id)
);

-- Enable RLS on course_ratings
ALTER TABLE public.course_ratings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for course_ratings
CREATE POLICY "Anyone can view ratings" ON public.course_ratings
FOR SELECT USING (true);

CREATE POLICY "Enrolled students can rate courses" ON public.course_ratings
FOR INSERT WITH CHECK (
  auth.uid() = student_id AND
  EXISTS (SELECT 1 FROM public.enrollments WHERE course_id = course_ratings.course_id AND student_id = auth.uid())
);

CREATE POLICY "Students can update their own ratings" ON public.course_ratings
FOR UPDATE USING (auth.uid() = student_id);

CREATE POLICY "Students can delete their own ratings" ON public.course_ratings
FOR DELETE USING (auth.uid() = student_id);

-- Enable realtime for comments
ALTER TABLE public.comments REPLICA IDENTITY FULL;

-- Admin notification trigger for new course submissions
CREATE OR REPLACE FUNCTION public.notify_admin_on_course_upload()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_user_id UUID;
  teacher_name TEXT;
  notification_title TEXT;
  notification_message TEXT;
BEGIN
  -- Get admin user_id
  SELECT user_id INTO admin_user_id FROM public.user_roles WHERE role = 'admin'::app_role LIMIT 1;
  
  -- Get teacher name
  SELECT full_name INTO teacher_name FROM public.profiles WHERE user_id = NEW.teacher_id;
  
  IF admin_user_id IS NOT NULL THEN
    notification_title := 'New Course Submitted for Review';
    notification_message := 'Teacher "' || COALESCE(teacher_name, 'Unknown') || '" has submitted a new course: "' || NEW.title || '" for approval.';
    
    -- Create in-app notification for admin
    INSERT INTO public.notifications (user_id, type, title, message, metadata)
    VALUES (
      admin_user_id,
      'course_pending',
      notification_title,
      notification_message,
      jsonb_build_object('course_id', NEW.id, 'teacher_id', NEW.teacher_id)
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for admin notification on course upload
DROP TRIGGER IF EXISTS notify_admin_on_new_course ON public.courses;
CREATE TRIGGER notify_admin_on_new_course
AFTER INSERT ON public.courses
FOR EACH ROW
WHEN (NEW.status = 'pending')
EXECUTE FUNCTION public.notify_admin_on_course_upload();