import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { BookOpen, Clock, Users, Play, CheckCircle, ArrowLeft, DollarSign, Loader2, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Course {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  preview_video_url: string | null;
  category: string | null;
  price: number | null;
  is_free: boolean | null;
  teacher_id: string;
  status: string;
  created_at: string;
}

interface Lesson {
  id: string;
  title: string;
  order_index: number;
}

interface Profile {
  full_name: string | null;
  avatar_url: string | null;
}

const CoursePreview = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [instructor, setInstructor] = useState<Profile | null>(null);
  const [enrollmentCount, setEnrollmentCount] = useState(0);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnrolling, setIsEnrolling] = useState(false);

  useEffect(() => {
    if (courseId) {
      fetchCourseData();
    }
  }, [courseId, user]);

  const fetchCourseData = async () => {
    setIsLoading(true);
    
    // Fetch course
    const { data: courseData, error: courseError } = await supabase
      .from('courses')
      .select('*')
      .eq('id', courseId)
      .single();

    if (courseError || !courseData) {
      toast({ title: 'Error', description: 'Course not found', variant: 'destructive' });
      navigate('/');
      return;
    }

    setCourse(courseData);

    // Fetch instructor profile
    const { data: profileData } = await supabase
      .from('profiles')
      .select('full_name, avatar_url')
      .eq('user_id', courseData.teacher_id)
      .single();
    
    setInstructor(profileData);

    // Fetch lessons (just titles for preview)
    const { data: lessonsData } = await supabase
      .from('lessons')
      .select('id, title, order_index')
      .eq('course_id', courseId)
      .order('order_index', { ascending: true });
    
    setLessons(lessonsData || []);

    // Fetch enrollment count
    const { count } = await supabase
      .from('enrollments')
      .select('*', { count: 'exact', head: true })
      .eq('course_id', courseId);
    
    setEnrollmentCount(count || 0);

    // Check if current user is enrolled
    if (user) {
      const { data: enrollmentData } = await supabase
        .from('enrollments')
        .select('id')
        .eq('course_id', courseId)
        .eq('student_id', user.id)
        .maybeSingle();
      
      setIsEnrolled(!!enrollmentData);
    }

    setIsLoading(false);
  };

  const handleEnroll = async () => {
    if (!user) {
      toast({ title: 'Login Required', description: 'Please log in to enroll in courses', variant: 'destructive' });
      navigate('/auth');
      return;
    }

    if (!course) return;

    setIsEnrolling(true);

    // For free courses, enroll immediately
    if (course.is_free || (course.price || 0) === 0) {
      const { error } = await supabase
        .from('enrollments')
        .insert({
          course_id: course.id,
          student_id: user.id,
        });

      if (error) {
        if (error.code === '23505') {
          toast({ title: 'Already Enrolled', description: 'You are already enrolled in this course' });
          setIsEnrolled(true);
        } else {
          toast({ title: 'Error', description: 'Failed to enroll. Please try again.', variant: 'destructive' });
        }
      } else {
        toast({ title: 'Success!', description: 'You have successfully enrolled in this course' });
        setIsEnrolled(true);
        setEnrollmentCount(prev => prev + 1);
      }
    } else {
      // For paid courses - create Stripe checkout session
      try {
        const { data, error } = await supabase.functions.invoke('create-course-checkout', {
          body: { courseId: course.id },
        });

        if (error) {
          toast({ title: 'Error', description: error.message || 'Failed to start checkout', variant: 'destructive' });
        } else if (data?.url) {
          window.location.href = data.url;
        }
      } catch (err) {
        console.error('Checkout error:', err);
        toast({ title: 'Error', description: 'Failed to start checkout. Please try again.', variant: 'destructive' });
      }
    }

    setIsEnrolling(false);
  };

  const goToLearning = () => {
    navigate(`/course/${courseId}/learn`);
  };

  const getVideoEmbedUrl = (url: string) => {
    // Handle YouTube URLs
    const youtubeMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}`;
    }
    // Handle Vimeo URLs
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
    // Return as-is for direct video URLs
    return url;
  };

  if (isLoading || authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Course not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Video Preview */}
            {course.preview_video_url ? (
              <div className="aspect-video bg-muted rounded-xl overflow-hidden">
                <iframe
                  src={getVideoEmbedUrl(course.preview_video_url)}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : course.thumbnail_url ? (
              <div className="aspect-video bg-muted rounded-xl overflow-hidden">
                <img
                  src={course.thumbnail_url}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="aspect-video bg-muted rounded-xl flex items-center justify-center">
                <BookOpen className="w-16 h-16 text-muted-foreground" />
              </div>
            )}

            {/* Course Info */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                {course.category && (
                  <Badge variant="secondary">{course.category}</Badge>
                )}
                {course.is_free || (course.price || 0) === 0 ? (
                  <Badge className="bg-success text-success-foreground">Gratuit</Badge>
                ) : (
                  <Badge variant="outline">{course.price?.toLocaleString()} FCFA</Badge>
                )}
              </div>
              <h1 className="text-3xl font-bold mb-4">{course.title}</h1>
              <p className="text-muted-foreground text-lg leading-relaxed">
                {course.description || 'No description available'}
              </p>
            </div>

            {/* Instructor */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Instructor</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  {instructor?.avatar_url ? (
                    <img src={instructor.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <User className="w-6 h-6 text-primary" />
                  )}
                </div>
                <div>
                  <p className="font-semibold">{instructor?.full_name || 'Instructor'}</p>
                  <p className="text-sm text-muted-foreground">Course Creator</p>
                </div>
              </CardContent>
            </Card>

            {/* Course Content Preview */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Course Content</CardTitle>
                <CardDescription>{lessons.length} lessons</CardDescription>
              </CardHeader>
              <CardContent>
                {lessons.length === 0 ? (
                  <p className="text-muted-foreground">No lessons available yet</p>
                ) : (
                  <div className="space-y-2">
                    {lessons.map((lesson, index) => (
                      <div key={lesson.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                        <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-medium flex items-center justify-center">
                          {index + 1}
                        </span>
                        <span className="text-sm font-medium">{lesson.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardContent className="p-6 space-y-6">
                {/* Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <Users className="w-5 h-5 mx-auto text-primary mb-1" />
                    <p className="text-lg font-semibold">{enrollmentCount}</p>
                    <p className="text-xs text-muted-foreground">Students</p>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <BookOpen className="w-5 h-5 mx-auto text-primary mb-1" />
                    <p className="text-lg font-semibold">{lessons.length}</p>
                    <p className="text-xs text-muted-foreground">Lessons</p>
                  </div>
                </div>

                <Separator />

                {/* Price */}
                <div className="text-center">
                  {course.is_free || (course.price || 0) === 0 ? (
                    <p className="text-3xl font-bold text-success">Gratuit</p>
                  ) : (
                    <p className="text-3xl font-bold">{course.price?.toLocaleString()} FCFA</p>
                  )}
                </div>

                {/* CTA Button */}
                {isEnrolled ? (
                  <Button onClick={goToLearning} className="w-full gap-2" size="lg">
                    <Play className="w-4 h-4" />
                    Continue Learning
                  </Button>
                ) : (
                  <Button 
                    onClick={handleEnroll} 
                    className="w-full gap-2" 
                    size="lg"
                    disabled={isEnrolling}
                  >
                    {isEnrolling ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Enrolling...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        Enroll Now
                      </>
                    )}
                  </Button>
                )}

                {isEnrolled && (
                  <div className="flex items-center justify-center gap-2 text-success">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm font-medium">You're enrolled!</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CoursePreview;
