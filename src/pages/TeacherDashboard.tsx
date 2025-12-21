import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { BookOpen, Users, FileText, Plus, ArrowRight, TrendingUp, Clock, CheckCircle2, BookMarked } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useRequireAuth } from "@/hooks/useAuth";
import { TeacherCourses } from "@/components/teacher/TeacherCourses";
import { TeacherAssignments } from "@/components/teacher/TeacherAssignments";
import { TeacherGrading } from "@/components/teacher/TeacherGrading";
import { TeacherStudents } from "@/components/teacher/TeacherStudents";
import { TeacherLessons } from "@/components/teacher/TeacherLessons";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const TeacherDashboard = () => {
  const { user, signOut, isLoading } = useRequireAuth('teacher');
  const location = useLocation();
  const [stats, setStats] = useState({ courses: 0, students: 0, pending: 0 });

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;
      const { data: courses } = await supabase.from('courses').select('id').eq('teacher_id', user.id);
      const courseIds = courses?.map(c => c.id) || [];
      
      if (courseIds.length > 0) {
        const { count: enrollments } = await supabase.from('enrollments').select('*', { count: 'exact', head: true }).in('course_id', courseIds);
        const { data: assignments } = await supabase.from('assignments').select('id').in('course_id', courseIds);
        const assignmentIds = assignments?.map(a => a.id) || [];
        
        let pendingCount = 0;
        if (assignmentIds.length > 0) {
          const { data: submissions } = await supabase.from('submissions').select('id').in('assignment_id', assignmentIds);
          const subIds = submissions?.map(s => s.id) || [];
          if (subIds.length > 0) {
            const { data: grades } = await supabase.from('grades').select('submission_id').in('submission_id', subIds);
            pendingCount = subIds.length - (grades?.length || 0);
          }
        }
        
        setStats({ courses: courses?.length || 0, students: enrollments || 0, pending: pendingCount });
      } else {
        setStats({ courses: 0, students: 0, pending: 0 });
      }
    };
    if (!isLoading) fetchStats();
  }, [user, isLoading]);

  if (isLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center"><div className="animate-pulse text-muted-foreground">Loading...</div></div>;
  }

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Teacher';
  const currentPath = location.pathname;

  const renderContent = () => {
    if (currentPath === '/teacher/courses') return <TeacherCourses />;
    if (currentPath === '/teacher/lessons') return <TeacherLessons />;
    if (currentPath === '/teacher/assignments') return <TeacherAssignments />;
    if (currentPath === '/teacher/grading') return <TeacherGrading />;
    if (currentPath === '/teacher/students') return <TeacherStudents />;

    return (
      <>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            { label: "Active Courses", value: stats.courses, icon: BookOpen, color: "bg-primary/10 text-primary" },
            { label: "Total Students", value: stats.students, icon: Users, color: "bg-accent/10 text-accent" },
            { label: "Pending Grades", value: stats.pending, icon: FileText, color: "bg-warning/10 text-warning" },
            { label: "Avg. Progress", value: "68%", icon: TrendingUp, color: "bg-success/10 text-success" },
          ].map((stat, index) => (
            <Card key={stat.label} variant="elevated" className="animate-fade-up" style={{ animationDelay: `${index * 0.05}s` }}>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center`}>
                    <stat.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold text-foreground">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-foreground">Quick Actions</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { icon: BookOpen, label: "Manage Courses", href: "/teacher/courses", color: "bg-primary/10 text-primary" },
                { icon: FileText, label: "Assignments", href: "/teacher/assignments", color: "bg-accent/10 text-accent" },
                { icon: CheckCircle2, label: "Grade Submissions", href: "/teacher/grading", color: "bg-warning/10 text-warning" },
                { icon: Users, label: "View Students", href: "/teacher/students", color: "bg-info/10 text-info" },
              ].map((action) => (
                <Link key={action.label} to={action.href}>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                    <CardContent className="p-6 flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl ${action.color} flex items-center justify-center`}>
                        <action.icon className="w-6 h-6" />
                      </div>
                      <span className="font-medium">{action.label}</span>
                      <ArrowRight className="w-4 h-4 ml-auto text-muted-foreground" />
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Getting Started</CardTitle>
              <CardDescription>Quick tips for teachers</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>• Create courses and wait for admin approval</p>
              <p>• Add assignments to approved courses</p>
              <p>• Grade student submissions</p>
              <p>• Track student progress</p>
            </CardContent>
          </Card>
        </div>
      </>
    );
  };

  return (
    <DashboardLayout role="teacher" title={`Good morning, ${userName.split(' ')[0]}`} subtitle="Here's what's happening with your courses" userName={userName} onSignOut={signOut}>
      {renderContent()}
    </DashboardLayout>
  );
};

export default TeacherDashboard;
