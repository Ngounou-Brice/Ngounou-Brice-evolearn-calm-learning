import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, CheckCircle2, Clock, Loader2, User, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface Submission {
  id: string;
  student_id: string;
  student_name?: string;
  student_avatar?: string;
  assignment_id: string;
  assignment_title?: string;
  course_title?: string;
  content: string | null;
  file_url: string | null;
  submitted_at: string;
  grade?: {
    id: string;
    points: number;
    feedback: string | null;
  } | null;
  max_points?: number;
}

export const TeacherGrading = () => {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [gradeInput, setGradeInput] = useState({ points: '', feedback: '' });
  const [isGrading, setIsGrading] = useState(false);
  const { toast } = useToast();

  const fetchSubmissions = async () => {
    if (!user) return;
    setIsLoading(true);
    
    // Get teacher's courses
    const { data: courses } = await supabase
      .from('courses')
      .select('id, title')
      .eq('teacher_id', user.id);

    if (!courses || courses.length === 0) {
      setIsLoading(false);
      return;
    }

    const courseIds = courses.map(c => c.id);

    // Get assignments for these courses
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id, title, course_id, max_points')
      .in('course_id', courseIds);

    if (!assignments || assignments.length === 0) {
      setIsLoading(false);
      return;
    }

    const assignmentIds = assignments.map(a => a.id);

    // Get submissions
    const { data: submissionsData, error } = await supabase
      .from('submissions')
      .select('*')
      .in('assignment_id', assignmentIds)
      .order('submitted_at', { ascending: false });

    if (error) {
      console.error('Error fetching submissions:', error);
      toast({ title: 'Error', description: 'Failed to load submissions', variant: 'destructive' });
      setIsLoading(false);
      return;
    }

    // Get grades
    const submissionIds = submissionsData.map(s => s.id);
    const { data: grades } = await supabase
      .from('grades')
      .select('*')
      .in('submission_id', submissionIds);

    // Get student profiles
    const studentIds = [...new Set(submissionsData.map(s => s.student_id))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, full_name, avatar_url')
      .in('user_id', studentIds);

    // Combine all data
    const enrichedSubmissions: Submission[] = submissionsData.map(sub => {
      const assignment = assignments.find(a => a.id === sub.assignment_id);
      const course = courses.find(c => c.id === assignment?.course_id);
      const profile = profiles?.find(p => p.user_id === sub.student_id);
      const grade = grades?.find(g => g.submission_id === sub.id);

      return {
        ...sub,
        student_name: profile?.full_name || 'Unknown Student',
        student_avatar: profile?.avatar_url,
        assignment_title: assignment?.title,
        course_title: course?.title,
        max_points: assignment?.max_points || 100,
        grade: grade ? {
          id: grade.id,
          points: grade.points,
          feedback: grade.feedback,
        } : null,
      };
    });

    setSubmissions(enrichedSubmissions);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchSubmissions();
  }, [user]);

  const openGradeDialog = (submission: Submission) => {
    setSelectedSubmission(submission);
    if (submission.grade) {
      setGradeInput({
        points: submission.grade.points.toString(),
        feedback: submission.grade.feedback || '',
      });
    } else {
      setGradeInput({ points: '', feedback: '' });
    }
  };

  const submitGrade = async () => {
    if (!selectedSubmission || !user || !gradeInput.points) return;

    setIsGrading(true);
    const points = parseInt(gradeInput.points);

    if (selectedSubmission.grade) {
      // Update existing grade
      const { error } = await supabase
        .from('grades')
        .update({
          points,
          feedback: gradeInput.feedback || null,
        })
        .eq('id', selectedSubmission.grade.id);

      if (error) {
        toast({ title: 'Error', description: 'Failed to update grade', variant: 'destructive' });
      } else {
        setSubmissions(prev => prev.map(s => 
          s.id === selectedSubmission.id 
            ? { ...s, grade: { ...s.grade!, points, feedback: gradeInput.feedback || null } }
            : s
        ));
        toast({ title: 'Success', description: 'Grade updated' });
        setSelectedSubmission(null);
      }
    } else {
      // Create new grade
      const { data, error } = await supabase
        .from('grades')
        .insert({
          submission_id: selectedSubmission.id,
          graded_by: user.id,
          points,
          feedback: gradeInput.feedback || null,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating grade:', error);
        toast({ title: 'Error', description: 'Failed to submit grade', variant: 'destructive' });
      } else {
        setSubmissions(prev => prev.map(s => 
          s.id === selectedSubmission.id 
            ? { ...s, grade: { id: data.id, points, feedback: gradeInput.feedback || null } }
            : s
        ));
        toast({ title: 'Success', description: 'Grade submitted' });
        setSelectedSubmission(null);
      }
    }
    setIsGrading(false);
  };

  const pendingSubmissions = submissions.filter(s => !s.grade);
  const gradedSubmissions = submissions.filter(s => s.grade);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Grading</h2>
        <p className="text-muted-foreground">Review and grade student submissions</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending">
            Pending ({pendingSubmissions.length})
          </TabsTrigger>
          <TabsTrigger value="graded">
            Graded ({gradedSubmissions.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-6">
          {pendingSubmissions.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <CheckCircle2 className="h-12 w-12 text-success mb-4" />
                <h3 className="text-lg font-medium mb-2">All caught up!</h3>
                <p className="text-muted-foreground">No submissions waiting for grading</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingSubmissions.map((submission, index) => (
                <Card 
                  key={submission.id}
                  className="animate-fade-up cursor-pointer hover:border-primary/50 transition-colors"
                  style={{ animationDelay: `${index * 0.05}s` }}
                  onClick={() => openGradeDialog(submission)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={submission.student_avatar || undefined} />
                          <AvatarFallback>
                            {submission.student_name?.charAt(0) || 'S'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-medium">{submission.student_name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {submission.assignment_title} • {submission.course_title}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {new Date(submission.submitted_at).toLocaleDateString()}
                        </span>
                        <Button size="sm">Grade</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="graded" className="mt-6">
          {gradedSubmissions.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No graded submissions</h3>
                <p className="text-muted-foreground">Graded submissions will appear here</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {gradedSubmissions.map((submission, index) => (
                <Card 
                  key={submission.id}
                  className="animate-fade-up cursor-pointer hover:border-primary/50 transition-colors"
                  style={{ animationDelay: `${index * 0.05}s` }}
                  onClick={() => openGradeDialog(submission)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={submission.student_avatar || undefined} />
                          <AvatarFallback>
                            {submission.student_name?.charAt(0) || 'S'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-medium">{submission.student_name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {submission.assignment_title} • {submission.course_title}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge variant="default" className="bg-success text-success-foreground">
                          <Star className="w-3 h-3 mr-1" />
                          {submission.grade?.points} / {submission.max_points}
                        </Badge>
                        <Button variant="outline" size="sm">Edit</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Grading Dialog */}
      <Dialog open={!!selectedSubmission} onOpenChange={() => setSelectedSubmission(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Grade Submission</DialogTitle>
            <DialogDescription>
              {selectedSubmission?.student_name} • {selectedSubmission?.assignment_title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label className="text-muted-foreground">Submission Content</Label>
              <div className="mt-2 p-4 bg-secondary/50 rounded-lg">
                <p className="whitespace-pre-wrap">
                  {selectedSubmission?.content || 'No text content submitted'}
                </p>
                {selectedSubmission?.file_url && (
                  <a 
                    href={selectedSubmission.file_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:underline mt-2 inline-block"
                  >
                    View attached file
                  </a>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="points">Points (max {selectedSubmission?.max_points})</Label>
                <Input
                  id="points"
                  type="number"
                  value={gradeInput.points}
                  onChange={(e) => setGradeInput(prev => ({ ...prev, points: e.target.value }))}
                  max={selectedSubmission?.max_points}
                  min="0"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="feedback">Feedback (optional)</Label>
              <Textarea
                id="feedback"
                value={gradeInput.feedback}
                onChange={(e) => setGradeInput(prev => ({ ...prev, feedback: e.target.value }))}
                placeholder="Provide feedback to the student..."
                rows={4}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setSelectedSubmission(null)}>
                Cancel
              </Button>
              <Button 
                onClick={submitGrade} 
                disabled={isGrading || !gradeInput.points}
              >
                {isGrading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : selectedSubmission?.grade ? (
                  'Update Grade'
                ) : (
                  'Submit Grade'
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
