import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Clock, Trophy, ArrowRight, Play, CheckCircle2, FileText, Loader2, Star } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useRequireAuth } from "@/hooks/useAuth";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const StudentDashboard = () => {
  const { user, signOut, isLoading } = useRequireAuth('student');
  const location = useLocation();
  const { toast } = useToast();
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [availableCourses, setAvailableCourses] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null);
  const [submissionContent, setSubmissionContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      // Fetch enrollments
      const { data: enrollments } = await supabase.from('enrollments').select('course_id').eq('student_id', user.id);
      const enrolledIds = enrollments?.map(e => e.course_id) || [];

      // Fetch enrolled courses
      if (enrolledIds.length > 0) {
        const { data: courses } = await supabase.from('courses').select('*').in('id', enrolledIds);
        setEnrolledCourses(courses || []);
        
        // Fetch assignments for enrolled courses
        const { data: assignmentsData } = await supabase.from('assignments').select('*').in('course_id', enrolledIds).order('due_date', { ascending: true });
        
        // Get submissions
        const { data: submissions } = await supabase.from('submissions').select('*').eq('student_id', user.id);
        
        // Get grades
        const subIds = submissions?.map(s => s.id) || [];
        if (subIds.length > 0) {
          const { data: gradesData } = await supabase.from('grades').select('*').in('submission_id', subIds);
          const enrichedGrades = gradesData?.map(g => {
            const sub = submissions?.find(s => s.id === g.submission_id);
            const assignment = assignmentsData?.find(a => a.id === sub?.assignment_id);
            const course = courses?.find(c => c.id === assignment?.course_id);
            return { ...g, assignment_title: assignment?.title, course_title: course?.title, max_points: assignment?.max_points };
          }) || [];
          setGrades(enrichedGrades);
        }

        const enrichedAssignments = assignmentsData?.map(a => ({
          ...a,
          course_title: courses?.find(c => c.id === a.course_id)?.title,
          submitted: submissions?.some(s => s.assignment_id === a.id),
        })) || [];
        setAssignments(enrichedAssignments);
      }

      // Fetch available courses
      const { data: available } = await supabase.from('courses').select('*').eq('status', 'approved');
      setAvailableCourses(available?.filter(c => !enrolledIds.includes(c.id)) || []);
      
      setDataLoading(false);
    };
    if (!isLoading) fetchData();
  }, [user, isLoading]);

  const enrollInCourse = async (courseId: string) => {
    if (!user) return;
    const { error } = await supabase.from('enrollments').insert({ course_id: courseId, student_id: user.id });
    if (error) {
      toast({ title: 'Error', description: 'Failed to enroll', variant: 'destructive' });
    } else {
      const course = availableCourses.find(c => c.id === courseId);
      setEnrolledCourses(prev => [...prev, course]);
      setAvailableCourses(prev => prev.filter(c => c.id !== courseId));
      toast({ title: 'Success', description: 'Enrolled successfully!' });
    }
  };

  const submitAssignment = async () => {
    if (!user || !selectedAssignment || !submissionContent.trim()) return;
    setIsSubmitting(true);
    const { error } = await supabase.from('submissions').insert({
      assignment_id: selectedAssignment.id,
      student_id: user.id,
      content: submissionContent.trim(),
    });
    if (error) {
      toast({ title: 'Error', description: 'Failed to submit', variant: 'destructive' });
    } else {
      setAssignments(prev => prev.map(a => a.id === selectedAssignment.id ? { ...a, submitted: true } : a));
      toast({ title: 'Success', description: 'Assignment submitted!' });
      setSelectedAssignment(null);
      setSubmissionContent('');
    }
    setIsSubmitting(false);
  };

  if (isLoading || dataLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Student';
  const currentPath = location.pathname;

  const renderContent = () => {
    if (currentPath === '/student/courses') {
      return (
        <div className="space-y-6">
          <h2 className="text-2xl font-semibold">Browse Courses</h2>
          {availableCourses.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">No courses available</CardContent></Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {availableCourses.map(course => (
                <Card key={course.id}>
                  <CardContent className="p-6">
                    <BookOpen className="w-10 h-10 text-primary mb-3" />
                    <h3 className="font-semibold mb-2">{course.title}</h3>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{course.description || 'No description'}</p>
                    <Button onClick={() => enrollInCourse(course.id)} className="w-full">Enroll</Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          <h2 className="text-2xl font-semibold mt-8">My Courses</h2>
          {enrolledCourses.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">Not enrolled in any courses</CardContent></Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {enrolledCourses.map(course => (
                <Card key={course.id}>
                  <CardContent className="p-6">
                    <Badge className="mb-3">Enrolled</Badge>
                    <h3 className="font-semibold mb-2">{course.title}</h3>
                    <p className="text-sm text-muted-foreground">{course.description || 'No description'}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (currentPath === '/student/assignments') {
      return (
        <div className="space-y-6">
          <h2 className="text-2xl font-semibold">My Assignments</h2>
          {assignments.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">No assignments yet</CardContent></Card>
          ) : (
            <div className="space-y-4">
              {assignments.map(a => (
                <Card key={a.id}>
                  <CardContent className="p-6 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold">{a.title}</h3>
                        {a.submitted && <Badge variant="default" className="bg-success">Submitted</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground">{a.course_title} • Due: {a.due_date ? new Date(a.due_date).toLocaleDateString() : 'No due date'}</p>
                    </div>
                    {!a.submitted && <Button onClick={() => setSelectedAssignment(a)}>Submit</Button>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (currentPath === '/student/grades') {
      return (
        <div className="space-y-6">
          <h2 className="text-2xl font-semibold">My Grades</h2>
          {grades.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-muted-foreground">No grades yet</CardContent></Card>
          ) : (
            <div className="space-y-4">
              {grades.map(g => (
                <Card key={g.id}>
                  <CardContent className="p-6 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">{g.assignment_title}</h3>
                      <p className="text-sm text-muted-foreground">{g.course_title}</p>
                      {g.feedback && <p className="text-sm mt-2 p-2 bg-secondary rounded">{g.feedback}</p>}
                    </div>
                    <Badge variant="default" className="text-lg px-4 py-2">
                      <Star className="w-4 h-4 mr-1" />
                      {g.points} / {g.max_points}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      );
    }

    // Default dashboard
    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card variant="elevated"><CardContent className="p-6 flex items-center gap-4"><div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><BookOpen className="w-6 h-6 text-primary" /></div><div><p className="text-2xl font-semibold">{enrolledCourses.length}</p><p className="text-sm text-muted-foreground">Enrolled Courses</p></div></CardContent></Card>
          <Card variant="elevated"><CardContent className="p-6 flex items-center gap-4"><div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center"><Clock className="w-6 h-6 text-warning" /></div><div><p className="text-2xl font-semibold">{assignments.filter(a => !a.submitted).length}</p><p className="text-sm text-muted-foreground">Pending</p></div></CardContent></Card>
          <Card variant="elevated"><CardContent className="p-6 flex items-center gap-4"><div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center"><Trophy className="w-6 h-6 text-success" /></div><div><p className="text-2xl font-semibold">{grades.length}</p><p className="text-sm text-muted-foreground">Graded</p></div></CardContent></Card>
        </div>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-semibold">Quick Actions</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { icon: BookOpen, label: "Browse Courses", href: "/student/courses" },
                { icon: FileText, label: "My Assignments", href: "/student/assignments" },
                { icon: Trophy, label: "View Grades", href: "/student/grades" },
              ].map(action => (
                <Link key={action.label} to={action.href}>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                    <CardContent className="p-6 flex items-center gap-4">
                      <action.icon className="w-6 h-6 text-primary" />
                      <span className="font-medium">{action.label}</span>
                      <ArrowRight className="w-4 h-4 ml-auto text-muted-foreground" />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
          <Card>
            <CardHeader><CardTitle className="text-lg">Upcoming Due</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {assignments.filter(a => !a.submitted && a.due_date).slice(0, 3).map(a => (
                <div key={a.id} className="p-3 bg-secondary/50 rounded-lg">
                  <p className="font-medium text-sm">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{new Date(a.due_date).toLocaleDateString()}</p>
                </div>
              ))}
              {assignments.filter(a => !a.submitted && a.due_date).length === 0 && <p className="text-sm text-muted-foreground">No upcoming deadlines</p>}
            </CardContent>
          </Card>
        </div>
      </>
    );
  };

  return (
    <DashboardLayout role="student" title={`Welcome back, ${userName.split(' ')[0]}`} subtitle="Your learning space is ready" userName={userName} onSignOut={signOut}>
      {renderContent()}
      <Dialog open={!!selectedAssignment} onOpenChange={() => setSelectedAssignment(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Assignment</DialogTitle>
            <DialogDescription>{selectedAssignment?.title}</DialogDescription>
          </DialogHeader>
          <Textarea value={submissionContent} onChange={e => setSubmissionContent(e.target.value)} placeholder="Enter your submission..." rows={6} />
          <Button onClick={submitAssignment} disabled={isSubmitting || !submissionContent.trim()}>
            {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...</> : 'Submit'}
          </Button>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default StudentDashboard;
