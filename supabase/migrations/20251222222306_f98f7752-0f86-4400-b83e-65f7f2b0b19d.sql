-- Fix 1: Remove the overly permissive service_role policy for notifications
DROP POLICY IF EXISTS "Only system can insert notifications" ON public.notifications;

-- Fix 2: Restrict profiles to authenticated users only (the previous migration might not have applied correctly)
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Profiles viewable by authenticated users" ON public.profiles;

CREATE POLICY "Profiles viewable by authenticated users"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- Fix 3: Restrict course_ratings to hide student identities from anonymous users
DROP POLICY IF EXISTS "Anyone can view ratings" ON public.course_ratings;

CREATE POLICY "Ratings viewable by authenticated users"
ON public.course_ratings
FOR SELECT
TO authenticated
USING (true);

-- Fix 4: Restrict lessons to enrolled students, teachers, or admins
DROP POLICY IF EXISTS "Lessons viewable if course is approved or user is teacher/admin" ON public.lessons;

CREATE POLICY "Lessons viewable by enrolled students, teachers, or admins"
ON public.lessons
FOR SELECT
TO authenticated
USING (
  -- Teacher of the course
  EXISTS (
    SELECT 1 FROM courses
    WHERE courses.id = lessons.course_id
    AND courses.teacher_id = auth.uid()
  )
  OR
  -- Admin
  has_role(auth.uid(), 'admin')
  OR
  -- Enrolled student (for approved courses)
  EXISTS (
    SELECT 1 FROM enrollments e
    JOIN courses c ON c.id = e.course_id
    WHERE e.course_id = lessons.course_id
    AND e.student_id = auth.uid()
    AND c.status = 'approved'
  )
);