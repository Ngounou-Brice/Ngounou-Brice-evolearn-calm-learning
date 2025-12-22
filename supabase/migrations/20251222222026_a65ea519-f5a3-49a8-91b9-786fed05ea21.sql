-- Fix 1: Restrict profiles SELECT to authenticated users only
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

CREATE POLICY "Profiles viewable by authenticated users"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- Fix 2 & 3: Restrict notifications INSERT to prevent abuse
-- Remove the permissive INSERT policy
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;

-- Create a restrictive policy that only allows service_role to insert
-- Triggers with SECURITY DEFINER will still work as they bypass RLS
CREATE POLICY "Only system can insert notifications"
ON public.notifications
FOR INSERT
TO service_role
WITH CHECK (true);

-- Alternative: Allow authenticated users to insert ONLY their own notifications
-- This is a fallback for any edge cases where direct insert is needed
CREATE POLICY "Users can create their own notifications"
ON public.notifications
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);