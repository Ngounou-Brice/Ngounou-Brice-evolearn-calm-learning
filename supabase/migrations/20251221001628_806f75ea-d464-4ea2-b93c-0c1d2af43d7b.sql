-- Create storage bucket for lesson content (videos and PDFs)
INSERT INTO storage.buckets (id, name, public)
VALUES ('lesson-content', 'lesson-content', true)
ON CONFLICT (id) DO NOTHING;

-- Allow teachers to upload lesson content
CREATE POLICY "Teachers can upload lesson content"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'lesson-content' 
  AND EXISTS (
    SELECT 1 FROM courses 
    WHERE courses.teacher_id = auth.uid()
    AND courses.id::text = (storage.foldername(name))[1]
  )
);

-- Allow teachers to update their lesson content
CREATE POLICY "Teachers can update lesson content"
ON storage.objects
FOR UPDATE
USING (
  bucket_id = 'lesson-content' 
  AND EXISTS (
    SELECT 1 FROM courses 
    WHERE courses.teacher_id = auth.uid()
    AND courses.id::text = (storage.foldername(name))[1]
  )
);

-- Allow teachers to delete their lesson content
CREATE POLICY "Teachers can delete lesson content"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'lesson-content' 
  AND EXISTS (
    SELECT 1 FROM courses 
    WHERE courses.teacher_id = auth.uid()
    AND courses.id::text = (storage.foldername(name))[1]
  )
);

-- Allow public read access to lesson content
CREATE POLICY "Lesson content is publicly readable"
ON storage.objects
FOR SELECT
USING (bucket_id = 'lesson-content');