-- Add storage policies for the lesson-content bucket to allow teachers to upload files

-- Policy to allow authenticated users to upload files to their own folder
CREATE POLICY "Teachers can upload to lesson-content"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'lesson-content' AND
  (storage.foldername(name))[1] IN ('thumbnails', 'preview-videos', 'lessons') AND
  (storage.foldername(name))[2] = auth.uid()::text
);

-- Policy to allow users to update their own files
CREATE POLICY "Users can update own files in lesson-content"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'lesson-content' AND
  (storage.foldername(name))[2] = auth.uid()::text
);

-- Policy to allow users to delete their own files
CREATE POLICY "Users can delete own files in lesson-content"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'lesson-content' AND
  (storage.foldername(name))[2] = auth.uid()::text
);

-- Policy to allow anyone to read files (since bucket is public)
CREATE POLICY "Anyone can read lesson-content"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'lesson-content');