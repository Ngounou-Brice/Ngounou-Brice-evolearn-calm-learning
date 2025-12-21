import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Loader2, Play, BookOpen, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const PaymentSuccess = () => {
  const [searchParams] = useSearchParams();
  const courseId = searchParams.get('course_id');
  const txRef = searchParams.get('tx_ref');
  const transactionId = searchParams.get('transaction_id');
  const status = searchParams.get('status');
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  
  const [isProcessing, setIsProcessing] = useState(true);
  const [courseName, setCourseName] = useState<string>('');
  const [enrollmentConfirmed, setEnrollmentConfirmed] = useState(false);
  const [paymentFailed, setPaymentFailed] = useState(false);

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

    // Check if payment was cancelled or failed
    if (status === 'cancelled' || status === 'failed') {
      setPaymentFailed(true);
      setIsProcessing(false);
      toast({
        title: 'Payment Cancelled',
        description: 'Your payment was not completed.',
        variant: 'destructive',
      });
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

      // Verify payment with Flutterwave if we have transaction details
      if (txRef || transactionId) {
        try {
          const { data: verifyData, error: verifyError } = await supabase.functions.invoke('verify-flutterwave-payment', {
            body: { txRef, transactionId, courseId },
          });

          if (verifyError) {
            console.error('Verification error:', verifyError);
          } else if (verifyData?.verified && verifyData?.enrolled) {
            setEnrollmentConfirmed(true);
            toast({
              title: 'Inscription réussie!',
              description: 'Vous êtes maintenant inscrit au cours.',
            });
            setIsProcessing(false);
            return;
          }
        } catch (err) {
          console.error('Payment verification error:', err);
        }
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
          title: 'Inscription réussie!',
          description: 'Vous êtes maintenant inscrit au cours.',
        });
      } else {
        toast({
          title: 'Vérification en cours',
          description: 'Votre paiement est en cours de traitement. Veuillez patienter.',
        });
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

  if (paymentFailed) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle className="text-2xl">Paiement annulé</CardTitle>
            <CardDescription>
              Votre paiement n'a pas été effectué.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-3">
              {courseId && (
                <Button 
                  onClick={() => navigate(`/course/${courseId}`)} 
                  className="w-full"
                >
                  Réessayer
                </Button>
              )}
              <Button 
                variant="outline" 
                onClick={() => navigate('/courses')} 
                className="w-full"
              >
                Parcourir les cours
              </Button>
            </div>
          </CardContent>
        </Card>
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
          <CardTitle className="text-2xl">Paiement réussi!</CardTitle>
          <CardDescription>
            Merci pour votre achat. Vous êtes maintenant inscrit au cours.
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
                Commencer à apprendre
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={() => navigate('/courses')} 
              className="w-full"
            >
              Parcourir plus de cours
              Browse More Courses
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSuccess;
