import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { BookOpen, Plus, Users, FileText, Loader2, MoreHorizontal, Trash2, Upload, Image, Video, DollarSign } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';

interface Course {
  id: string;
  title: string;
  description: string | null;
  status: string;
  created_at: string;
  category: string | null;
  price: number | null;
  is_free: boolean | null;
  thumbnail_url: string | null;
  preview_video_url: string | null;
  enrollmentCount?: number;
  assignmentCount?: number;
}

interface NewCourse {
  title: string;
  description: string;
  category: string;
  is_free: boolean;
  price: string;
}

const CATEGORIES = [
  'General',
  'Technology',
  'Business',
  'Arts & Design',
  'Science',
  'Mathematics',
  'Language',
  'Health & Fitness',
  'Personal Development',
];

export const TeacherCourses = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newCourse, setNewCourse] = useState<NewCourse>({
    title: '',
    description: '',
    category: 'General',
    is_free: true,
    price: '0',
  });
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [previewVideoFile, setPreviewVideoFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<string>('');
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const fetchCourses = async () => {
    if (!user) return;
    setIsLoading(true);
    
    const { data, error } = await supabase
      .from('courses')
      .select('*')
      .eq('teacher_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching courses:', error);
      toast({ title: 'Error', description: 'Failed to load courses', variant: 'destructive' });
      setIsLoading(false);
      return;
    }

    const coursesWithCounts = await Promise.all(
      data.map(async (course) => {
        const { count: enrollmentCount } = await supabase
          .from('enrollments')
          .select('*', { count: 'exact', head: true })
          .eq('course_id', course.id);

        const { count: assignmentCount } = await supabase
          .from('assignments')
          .select('*', { count: 'exact', head: true })
          .eq('course_id', course.id);

        return {
          ...course,
          enrollmentCount: enrollmentCount || 0,
          assignmentCount: assignmentCount || 0,
        };
      })
    );

    setCourses(coursesWithCounts);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchCourses();
  }, [user]);

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast({ title: 'Error', description: 'Please select an image file', variant: 'destructive' });
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: 'Error', description: 'Image must be less than 5MB', variant: 'destructive' });
        return;
      }
      setThumbnailFile(file);
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('video/')) {
        toast({ title: 'Error', description: 'Please select a video file', variant: 'destructive' });
        return;
      }
      if (file.size > 100 * 1024 * 1024) {
        toast({ title: 'Error', description: 'Video must be less than 100MB', variant: 'destructive' });
        return;
      }
      setPreviewVideoFile(file);
    }
  };

  const uploadFile = async (file: File, bucket: string, path: string): Promise<string | null> => {
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: true });
    if (error) {
      console.error('Upload error:', error);
      return null;
    }
    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(path);
    return urlData.publicUrl;
  };

  const createCourse = async () => {
    if (!user || !newCourse.title.trim()) return;

    setIsCreating(true);
    let thumbnailUrl: string | null = null;
    let previewVideoUrl: string | null = null;

    try {
      // Upload thumbnail if provided
      if (thumbnailFile) {
        setUploadProgress('Uploading thumbnail...');
        const ext = thumbnailFile.name.split('.').pop();
        const path = `thumbnails/${user.id}/${Date.now()}.${ext}`;
        thumbnailUrl = await uploadFile(thumbnailFile, 'lesson-content', path);
        if (!thumbnailUrl) {
          throw new Error('Failed to upload thumbnail');
        }
      }

      // Upload preview video if provided
      if (previewVideoFile) {
        setUploadProgress('Uploading preview video...');
        const ext = previewVideoFile.name.split('.').pop();
        const path = `preview-videos/${user.id}/${Date.now()}.${ext}`;
        previewVideoUrl = await uploadFile(previewVideoFile, 'lesson-content', path);
        if (!previewVideoUrl) {
          throw new Error('Failed to upload preview video');
        }
      }

      setUploadProgress('Creating course...');
      const { data, error } = await supabase
        .from('courses')
        .insert({
          title: newCourse.title.trim(),
          description: newCourse.description.trim() || null,
          category: newCourse.category,
          is_free: newCourse.is_free,
          price: newCourse.is_free ? 0 : parseFloat(newCourse.price) || 0,
          thumbnail_url: thumbnailUrl,
          preview_video_url: previewVideoUrl,
          teacher_id: user.id,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;

      setCourses(prev => [{ ...data, enrollmentCount: 0, assignmentCount: 0 }, ...prev]);
      resetForm();
      setIsDialogOpen(false);
      toast({ title: 'Success', description: 'Course created and submitted for approval' });
    } catch (error) {
      console.error('Error creating course:', error);
      toast({ title: 'Error', description: 'Failed to create course', variant: 'destructive' });
    } finally {
      setIsCreating(false);
      setUploadProgress('');
    }
  };

  const resetForm = () => {
    setNewCourse({ title: '', description: '', category: 'General', is_free: true, price: '0' });
    setThumbnailFile(null);
    setPreviewVideoFile(null);
    setThumbnailPreview(null);
  };

  const deleteCourse = async (courseId: string) => {
    const { error } = await supabase.from('courses').delete().eq('id', courseId);
    
    if (error) {
      toast({ title: 'Error', description: 'Failed to delete course', variant: 'destructive' });
    } else {
      setCourses(prev => prev.filter(c => c.id !== courseId));
      toast({ title: 'Success', description: 'Course deleted' });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge variant="default" className="bg-success text-success-foreground">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'pending':
      default:
        return <Badge variant="secondary">Pending Approval</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">My Courses</h2>
          <p className="text-muted-foreground">Manage your courses and content</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Course
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Course</DialogTitle>
              <DialogDescription>
                Your course will be submitted for admin approval before becoming visible to students.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 mt-4">
              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Course Title *</Label>
                <Input
                  id="title"
                  value={newCourse.title}
                  onChange={(e) => setNewCourse(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Introduction to Psychology"
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newCourse.description}
                  onChange={(e) => setNewCourse(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe what students will learn..."
                  rows={3}
                />
              </div>

              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={newCourse.category}
                  onValueChange={(value) => setNewCourse(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Pricing */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Free Course</Label>
                    <p className="text-sm text-muted-foreground">Toggle off to set a price</p>
                  </div>
                  <Switch
                    checked={newCourse.is_free}
                    onCheckedChange={(checked) => setNewCourse(prev => ({ ...prev, is_free: checked, price: checked ? '0' : prev.price }))}
                  />
                </div>
                {!newCourse.is_free && (
                  <div className="space-y-2">
                    <Label htmlFor="price">Price (USD)</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="price"
                        type="number"
                        min="0"
                        step="0.01"
                        value={newCourse.price}
                        onChange={(e) => setNewCourse(prev => ({ ...prev, price: e.target.value }))}
                        className="pl-10"
                        placeholder="29.99"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Thumbnail Upload */}
              <div className="space-y-2">
                <Label>Thumbnail Image</Label>
                <input
                  ref={thumbnailInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailChange}
                  className="hidden"
                />
                {thumbnailPreview ? (
                  <div className="relative">
                    <img src={thumbnailPreview} alt="Thumbnail preview" className="w-full h-40 object-cover rounded-lg border" />
                    <Button
                      variant="secondary"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={() => { setThumbnailFile(null); setThumbnailPreview(null); }}
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <div
                    onClick={() => thumbnailInputRef.current?.click()}
                    className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                  >
                    <Image className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Click to upload thumbnail</p>
                    <p className="text-xs text-muted-foreground mt-1">Max 5MB, JPG/PNG/WebP</p>
                  </div>
                )}
              </div>

              {/* Preview Video Upload */}
              <div className="space-y-2">
                <Label>Preview Video</Label>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleVideoChange}
                  className="hidden"
                />
                {previewVideoFile ? (
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <Video className="w-8 h-8 text-primary" />
                      <div>
                        <p className="font-medium text-sm">{previewVideoFile.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(previewVideoFile.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setPreviewVideoFile(null)}>
                      Remove
                    </Button>
                  </div>
                ) : (
                  <div
                    onClick={() => videoInputRef.current?.click()}
                    className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                  >
                    <Video className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">Click to upload preview video</p>
                    <p className="text-xs text-muted-foreground mt-1">Max 100MB, MP4/WebM</p>
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <Button onClick={createCourse} disabled={isCreating || !newCourse.title.trim()} className="w-full">
                {isCreating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {uploadProgress || 'Creating...'}
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Create Course
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {courses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No courses yet</h3>
            <p className="text-muted-foreground mb-4">Create your first course to get started</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Course
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {courses.map((course, index) => (
            <Card 
              key={course.id}
              className="animate-fade-up overflow-hidden"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <CardContent className="p-0">
                <div className="flex">
                  {/* Thumbnail */}
                  <div className="w-48 h-32 flex-shrink-0 bg-muted">
                    {course.thumbnail_url ? (
                      <img src={course.thumbnail_url} alt={course.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BookOpen className="w-10 h-10 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  {/* Content */}
                  <div className="flex-1 p-4 flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold text-lg">{course.title}</h3>
                        {getStatusBadge(course.status)}
                        <Badge variant="outline">{course.category || 'General'}</Badge>
                        {course.is_free ? (
                          <Badge variant="secondary">Free</Badge>
                        ) : (
                          <Badge variant="default">${course.price}</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-1">
                        {course.description || 'No description'}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {course.enrollmentCount} students
                        </span>
                        <span className="flex items-center gap-1">
                          <FileText className="w-4 h-4" />
                          {course.assignmentCount} assignments
                        </span>
                        {course.preview_video_url && (
                          <span className="flex items-center gap-1 text-primary">
                            <Video className="w-4 h-4" />
                            Has preview
                          </span>
                        )}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem className="text-destructive" onClick={() => deleteCourse(course.id)}>
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Course
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};