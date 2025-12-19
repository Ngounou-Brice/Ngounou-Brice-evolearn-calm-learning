import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { 
  BookOpen, 
  Users, 
  FileText, 
  Plus, 
  ArrowRight,
  MoreHorizontal,
  TrendingUp,
  Clock,
  CheckCircle2
} from "lucide-react";
import { Link } from "react-router-dom";
import { useRequireAuth } from "@/hooks/useAuth";

const courses = [
  {
    id: 1,
    title: "Introduction to Psychology",
    students: 156,
    avgProgress: 72,
    pendingGrades: 12,
    status: "active",
    color: "bg-primary",
  },
  {
    id: 2,
    title: "Advanced Cognitive Science",
    students: 89,
    avgProgress: 45,
    pendingGrades: 28,
    status: "active",
    color: "bg-accent",
  },
  {
    id: 3,
    title: "Research Methods 101",
    students: 234,
    avgProgress: 88,
    pendingGrades: 5,
    status: "active",
    color: "bg-info",
  },
];

const recentSubmissions = [
  { id: 1, student: "Emma Wilson", assignment: "Research Paper", course: "Psychology", time: "10 min ago" },
  { id: 2, student: "James Chen", assignment: "Lab Report", course: "Cognitive Science", time: "1 hour ago" },
  { id: 3, student: "Sofia Martinez", assignment: "Essay Draft", course: "Research Methods", time: "2 hours ago" },
  { id: 4, student: "Liam Johnson", assignment: "Quiz #3", course: "Psychology", time: "3 hours ago" },
];

const TeacherDashboard = () => {
  const { user, signOut, isLoading } = useRequireAuth('teacher');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Teacher';

  return (
    <DashboardLayout 
      role="teacher" 
      title={`Good morning, ${userName.split(' ')[0]}`}
      subtitle="Here's what's happening with your courses"
      userName={userName}
      onSignOut={signOut}
    >
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card variant="elevated">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">3</p>
                <p className="text-sm text-muted-foreground">Active Courses</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card variant="elevated">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">479</p>
                <p className="text-sm text-muted-foreground">Total Students</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card variant="elevated">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
                <FileText className="w-6 h-6 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">45</p>
                <p className="text-sm text-muted-foreground">Pending Grades</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card variant="elevated">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">68%</p>
                <p className="text-sm text-muted-foreground">Avg. Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Courses Section */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-foreground">Your Courses</h2>
            <Button variant="default" size="sm">
              <Plus className="w-4 h-4 mr-1" />
              New Course
            </Button>
          </div>
          
          <div className="space-y-4">
            {courses.map((course, index) => (
              <Card 
                key={course.id} 
                variant="interactive"
                className="animate-fade-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl ${course.color} flex items-center justify-center`}>
                        <BookOpen className="w-6 h-6 text-primary-foreground" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground mb-1">{course.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {course.students} students
                          </span>
                          <span className="flex items-center gap-1">
                            <FileText className="w-4 h-4" />
                            {course.pendingGrades} to grade
                          </span>
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon-sm">
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Class Progress</span>
                      <span className="font-medium text-foreground">{course.avgProgress}%</span>
                    </div>
                    <Progress value={course.avgProgress} className="h-2" />
                  </div>
                  
                  <div className="flex items-center gap-2 mt-4">
                    <Button variant="outline" size="sm">View Course</Button>
                    <Button variant="soft" size="sm">Grade Submissions</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Sidebar Content */}
        <div className="space-y-6">
          {/* Recent Submissions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Submissions</CardTitle>
              <CardDescription>Assignments awaiting your review</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentSubmissions.map((submission) => (
                <div 
                  key={submission.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-semibold text-primary">
                      {submission.student.split(' ').map(n => n[0]).join('')}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{submission.student}</p>
                    <p className="text-xs text-muted-foreground truncate">{submission.assignment}</p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {submission.time}
                  </span>
                </div>
              ))}
              <Link to="/teacher/grading">
                <Button variant="outline" className="w-full" size="sm">
                  View all submissions
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
              <CardDescription>Common tasks at your fingertips</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { icon: Plus, label: "Create Assignment", color: "bg-primary/10 text-primary" },
                { icon: FileText, label: "Upload Lesson", color: "bg-accent/10 text-accent" },
                { icon: Users, label: "Send Announcement", color: "bg-info/10 text-info" },
                { icon: CheckCircle2, label: "Grade Submissions", color: "bg-warning/10 text-warning" },
              ].map((action) => (
                <Button 
                  key={action.label}
                  variant="ghost" 
                  className="w-full justify-start h-auto py-3"
                >
                  <div className={`w-8 h-8 rounded-lg ${action.color} flex items-center justify-center mr-3`}>
                    <action.icon className="w-4 h-4" />
                  </div>
                  {action.label}
                </Button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default TeacherDashboard;
