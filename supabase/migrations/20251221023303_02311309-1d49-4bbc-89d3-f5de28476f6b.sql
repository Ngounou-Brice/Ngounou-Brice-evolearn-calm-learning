-- Add new columns to courses table
ALTER TABLE public.courses 
ADD COLUMN IF NOT EXISTS category text DEFAULT 'General',
ADD COLUMN IF NOT EXISTS preview_video_url text,
ADD COLUMN IF NOT EXISTS price numeric(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_free boolean DEFAULT true;

-- Create comments table for Q&A section
CREATE TABLE IF NOT EXISTS public.comments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id uuid REFERENCES public.lessons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  parent_id uuid REFERENCES public.comments(id) ON DELETE CASCADE,
  message text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

-- RLS policies for comments
-- Enrolled students and course teacher can view comments
CREATE POLICY "Comments viewable by enrolled students and teacher" 
ON public.comments FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.enrollments 
    WHERE enrollments.course_id = comments.course_id 
    AND enrollments.student_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.courses 
    WHERE courses.id = comments.course_id 
    AND courses.teacher_id = auth.uid()
  )
  OR has_role(auth.uid(), 'admin'::app_role)
);

-- Enrolled students and teachers can create comments
CREATE POLICY "Enrolled users can create comments" 
ON public.comments FOR INSERT 
WITH CHECK (
  auth.uid() = user_id
  AND (
    EXISTS (
      SELECT 1 FROM public.enrollments 
      WHERE enrollments.course_id = comments.course_id 
      AND enrollments.student_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.courses 
      WHERE courses.id = comments.course_id 
      AND courses.teacher_id = auth.uid()
    )
  )
);

-- Users can update their own comments
CREATE POLICY "Users can update own comments" 
ON public.comments FOR UPDATE 
USING (auth.uid() = user_id);

-- Users can delete their own comments
CREATE POLICY "Users can delete own comments" 
ON public.comments FOR DELETE 
USING (auth.uid() = user_id);

-- Enable realtime for comments
ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;

-- Create trigger for updated_at
CREATE TRIGGER update_comments_updated_at
BEFORE UPDATE ON public.comments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();