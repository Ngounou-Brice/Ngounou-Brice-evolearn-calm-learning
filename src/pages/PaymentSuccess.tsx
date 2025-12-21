import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Loader2, Play, BookOpen } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const courseId = searchParams.get('course_id');
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  
  const [isProcessing, setIsProcessing] = useState(true);
  const [courseName, setCourseName] = useState<string>('');
  const [enrollmentConfirmed, setEnrollmentConfirmed] = useState(false);

  useEffect(() => {
    if (!authLoading && courseId && user) {
      checkEnrollment();
    } else if (!authLoading && !user) {
      setIsProcessing(false);
    }
  }, [courseId, user, authLoading]);

  const checkEnrollment = async () => {
    if (!user || !courseId) {
      setIsProcessing(false);
      return;
    }

    try {
      // Fetch course name
      const { data: course } = await supabase
        .from('courses')
        .select('title')
        .eq('id', courseId)
        .single();
      
      if (course) {
        setCourseName(course.title);
      }

      // Poll for enrollment (webhook may take a moment to process)
      let attempts = 0;
      const maxAttempts = 10;
      
      const pollEnrollment = async (): Promise<boolean> => {
        const { data: enrollment } = await supabase
          .from('enrollments')
          .select('id')
          .eq('course_id', courseId)
          .eq('student_id', user.id)
          .maybeSingle();
        
        return !!enrollment;
      };

      // Check immediately
      let enrolled = await pollEnrollment();
      
      // If not enrolled yet, poll with delay (webhook might be processing)
      while (!enrolled && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        enrolled = await pollEnrollment();
        attempts++;
      }

      if (enrolled) {
        setEnrollmentConfirmed(true);
        toast({
          title: 'Enrollment Complete!',
          description: 'You have been enrolled in the course.',
        });
      } else {
        // Fallback: create enrollment client-side if webhook hasn't processed yet
        const { error } = await supabase
          .from('enrollments')
          .insert({
            course_id: courseId,
            student_id: user.id,
          });

        if (error && !error.message.includes('duplicate')) {
          console.error('Enrollment error:', error);
          toast({
            title: 'Enrollment Issue',
            description: 'Payment successful but enrollment failed. Please contact support.',
            variant: 'destructive',
          });
        } else {
          setEnrollmentConfirmed(true);
          toast({
            title: 'Enrollment Complete!',
            description: 'You have been enrolled in the course.',
          });
        }
      }
    } catch (error) {
      console.error('Error processing enrollment:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  if (authLoading || isProcessing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Confirming your enrollment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-success" />
          </div>
          <CardTitle className="text-2xl">Payment Successful!</CardTitle>
          <CardDescription>
            Thank you for your purchase. You are now enrolled in the course.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {courseName && (
            <div className="p-4 bg-muted rounded-lg text-center">
              <BookOpen className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="font-semibold">{courseName}</p>
            </div>
          )}
          
          <div className="flex flex-col gap-3">
            {courseId && (
              <Button 
                onClick={() => navigate(`/course/${courseId}/learn`)} 
                className="w-full gap-2"
                size="lg"
              >
                <Play className="w-4 h-4" />
                Start Learning
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={() => navigate('/courses')} 
              className="w-full"
            >
              Browse More Courses
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSuccess;
