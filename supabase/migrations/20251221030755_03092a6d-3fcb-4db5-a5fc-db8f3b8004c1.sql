-- Drop the existing restrictive enrollment policy
DROP POLICY IF EXISTS "Students can enroll themselves" ON public.enrollments;

-- Create a new policy that allows any authenticated user to enroll
CREATE POLICY "Authenticated users can enroll themselves"
ON public.enrollments
FOR INSERT
WITH CHECK (auth.uid() = student_id);