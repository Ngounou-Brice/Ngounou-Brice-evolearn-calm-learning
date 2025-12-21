-- Drop and recreate the admin update policy for courses to ensure it works correctly
DROP POLICY IF EXISTS "Admins can update any course" ON public.courses;

CREATE POLICY "Admins can update any course"
ON public.courses
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);