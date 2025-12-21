import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useRequireAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  BookOpen, Play, ArrowLeft, CheckCircle, FileText, Video, 
  Loader2, ChevronLeft, ChevronRight, MessageSquare 
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { CourseComments } from '@/components/CourseComments';

interface Lesson {
  id: string;
  title: string;
  content: string | null;
  video_url: string | null;
  pdf_url: string | null;
  order_index: number;
}

interface Course {
  id: string;
  title: string;
  description: string | null;
  teacher_id: string;
}

interface LessonProgress {
  lesson_id: string;
  completed: boolean;
}

const CourseLearning = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useRequireAuth();
  const { toast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<LessonProgress[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);

  useEffect(() => {
    if (courseId && user && !authLoading) {
      checkEnrollmentAndFetch();
    }
  }, [courseId, user, authLoading]);

  const checkEnrollmentAndFetch = async () => {
    if (!user) return;
    setIsLoading(true);

    // Check enrollment
    const { data: enrollment } = await supabase
      .from('enrollments')
      .select('id')
      .eq('course_id', courseId)
      .eq('student_id', user.id)
      .maybeSingle();

    if (!enrollment) {
      toast({ title: 'Access Denied', description: 'You must be enrolled to access this course', variant: 'destructive' });
      navigate(`/course/${courseId}`);
      return;
    }

    setIsEnrolled(true);

    // Fetch course
    const { data: courseData, error: courseError } = await supabase
      .from('courses')
      .select('id, title, description, teacher_id')
      .eq('id', courseId)
      .single();

    if (courseError || !courseData) {
      toast({ title: 'Error', description: 'Course not found', variant: 'destructive' });
      navigate('/student');
      return;
    }

    setCourse(courseData);

    // Fetch lessons
    const { data: lessonsData } = await supabase
      .from('lessons')
      .select('*')
      .eq('course_id', courseId)
      .order('order_index', { ascending: true });

    setLessons(lessonsData || []);
    if (lessonsData && lessonsData.length > 0) {
      setCurrentLesson(lessonsData[0]);
    }

    // Fetch progress
    const { data: progressData } = await supabase
      .from('lesson_progress')
      .select('lesson_id, completed')
      .eq('student_id', user.id)
      .in('lesson_id', lessonsData?.map(l => l.id) || []);

    setProgress(progressData || []);
    setIsLoading(false);
  };

  const markLessonComplete = async (lessonId: string) => {
    if (!user) return;

    const existingProgress = progress.find(p => p.lesson_id === lessonId);
    
    if (existingProgress) {
      await supabase
        .from('lesson_progress')
        .update({ completed: true, completed_at: new Date().toISOString() })
        .eq('lesson_id', lessonId)
        .eq('student_id', user.id);
    } else {
      await supabase
        .from('lesson_progress')
        .insert({
          lesson_id: lessonId,
          student_id: user.id,
          completed: true,
          completed_at: new Date().toISOString(),
        });
    }

    setProgress(prev => {
      const existing = prev.find(p => p.lesson_id === lessonId);
      if (existing) {
        return prev.map(p => p.lesson_id === lessonId ? { ...p, completed: true } : p);
      }
      return [...prev, { lesson_id: lessonId, completed: true }];
    });

    toast({ title: 'Progress Saved', description: 'Lesson marked as complete' });
  };

  const navigateLesson = (direction: 'prev' | 'next') => {
    if (!currentLesson) return;
    const currentIndex = lessons.findIndex(l => l.id === currentLesson.id);
    const newIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (newIndex >= 0 && newIndex < lessons.length) {
      setCurrentLesson(lessons[newIndex]);
    }
  };

  const isLessonComplete = (lessonId: string) => {
    return progress.some(p => p.lesson_id === lessonId && p.completed);
  };

  const getProgressPercentage = () => {
    if (lessons.length === 0) return 0;
    const completed = progress.filter(p => p.completed).length;
    return Math.round((completed / lessons.length) * 100);
  };

  const getVideoEmbedUrl = (url: string) => {
    const youtubeMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}`;
    }
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
    return url;
  };

  if (isLoading || authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isEnrolled || !course) {
    return null;
  }

  const currentIndex = currentLesson ? lessons.findIndex(l => l.id === currentLesson.id) : -1;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="bg-card border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate('/student/courses')} className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Courses
            </Button>
            <Separator orientation="vertical" className="h-6" />
            <h1 className="font-semibold truncate max-w-md">{course.title}</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Progress value={getProgressPercentage()} className="w-32" />
              <span className="text-sm text-muted-foreground">{getProgressPercentage()}%</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* Sidebar - Lessons List */}
        <div className="w-80 border-r bg-card hidden lg:block">
          <ScrollArea className="h-[calc(100vh-60px)]">
            <div className="p-4">
              <h2 className="font-semibold mb-4">Course Content</h2>
              <div className="space-y-2">
                {lessons.map((lesson, index) => (
                  <button
                    key={lesson.id}
                    onClick={() => setCurrentLesson(lesson)}
                    className={`w-full text-left p-3 rounded-lg flex items-center gap-3 transition-colors ${
                      currentLesson?.id === lesson.id
                        ? 'bg-primary/10 border border-primary/20'
                        : 'hover:bg-muted'
                    }`}
                  >
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                      isLessonComplete(lesson.id)
                        ? 'bg-success text-success-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {isLessonComplete(lesson.id) ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        index + 1
                      )}
                    </div>
                    <span className="text-sm font-medium truncate">{lesson.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </ScrollArea>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          {currentLesson ? (
            <div className="container mx-auto px-4 py-6 max-w-4xl">
              <Tabs defaultValue="content" className="space-y-6">
                <TabsList>
                  <TabsTrigger value="content" className="gap-2">
                    <BookOpen className="w-4 h-4" />
                    Lesson
                  </TabsTrigger>
                  <TabsTrigger value="comments" className="gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Q&A
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="content" className="space-y-6">
                  {/* Lesson Title */}
                  <div>
                    <Badge variant="secondary" className="mb-2">
                      Lesson {currentIndex + 1} of {lessons.length}
                    </Badge>
                    <h2 className="text-2xl font-bold">{currentLesson.title}</h2>
                  </div>

                  {/* Video */}
                  {currentLesson.video_url && (
                    <div className="aspect-video bg-muted rounded-xl overflow-hidden">
                      <iframe
                        src={getVideoEmbedUrl(currentLesson.video_url)}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}

                  {/* Content */}
                  {currentLesson.content && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Lesson Content</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <p className="whitespace-pre-wrap">{currentLesson.content}</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* PDF */}
                  {currentLesson.pdf_url && (
                    <Card>
                      <CardContent className="p-4">
                        <a
                          href={currentLesson.pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 text-primary hover:underline"
                        >
                          <FileText className="w-5 h-5" />
                          <span>Download PDF Material</span>
                        </a>
                      </CardContent>
                    </Card>
                  )}

                  {/* Navigation */}
                  <div className="flex items-center justify-between pt-6 border-t">
                    <Button
                      variant="outline"
                      onClick={() => navigateLesson('prev')}
                      disabled={currentIndex === 0}
                      className="gap-2"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Previous
                    </Button>

                    <Button
                      onClick={() => markLessonComplete(currentLesson.id)}
                      disabled={isLessonComplete(currentLesson.id)}
                      className="gap-2"
                    >
                      {isLessonComplete(currentLesson.id) ? (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Completed
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4" />
                          Mark Complete
                        </>
                      )}
                    </Button>

                    <Button
                      variant="outline"
                      onClick={() => navigateLesson('next')}
                      disabled={currentIndex === lessons.length - 1}
                      className="gap-2"
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="comments">
                  <CourseComments courseId={courseId!} lessonId={currentLesson.id} />
                </TabsContent>
              </Tabs>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No lessons available in this course yet</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseLearning;
