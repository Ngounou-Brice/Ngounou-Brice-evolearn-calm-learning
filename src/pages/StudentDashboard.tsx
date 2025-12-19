import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { BookOpen, Clock, Trophy, ArrowRight, Play, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useRequireAuth } from "@/hooks/useAuth";

const courses = [
  {
    id: 1,
    title: "Introduction to Psychology",
    instructor: "Dr. Sarah Chen",
    progress: 65,
    totalLessons: 24,
    completedLessons: 16,
    nextLesson: "Cognitive Development",
    image: "linear-gradient(135deg, hsl(215 35% 45%), hsl(215 45% 55%))",
  },
  {
    id: 2,
    title: "Data Science Fundamentals",
    instructor: "Prof. Michael Torres",
    progress: 32,
    totalLessons: 30,
    completedLessons: 10,
    nextLesson: "Statistical Analysis",
    image: "linear-gradient(135deg, hsl(150 35% 45%), hsl(150 45% 55%))",
  },
  {
    id: 3,
    title: "Creative Writing Workshop",
    instructor: "Emma Williams",
    progress: 88,
    totalLessons: 18,
    completedLessons: 16,
    nextLesson: "Final Project",
    image: "linear-gradient(135deg, hsl(38 50% 50%), hsl(38 60% 60%))",
  },
];

const upcomingAssignments = [
  { id: 1, title: "Research Paper Draft", course: "Psychology", dueIn: "2 days" },
  { id: 2, title: "Data Analysis Project", course: "Data Science", dueIn: "5 days" },
  { id: 3, title: "Short Story Submission", course: "Creative Writing", dueIn: "1 week" },
];

const StudentDashboard = () => {
  const { user, signOut, isLoading } = useRequireAuth('student');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Student';

  return (
    <DashboardLayout 
      role="student" 
      title={`Welcome back, ${userName.split(' ')[0]}`}
      subtitle="Your learning space is ready"
      userName={userName}
      onSignOut={signOut}
    >
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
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
                <Clock className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">12.5 hrs</p>
                <p className="text-sm text-muted-foreground">This Week</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card variant="elevated">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-success" />
              </div>
              <div>
                <p className="text-2xl font-semibold text-foreground">42</p>
                <p className="text-sm text-muted-foreground">Lessons Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Courses Section */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-foreground">Continue Learning</h2>
            <Link to="/student/courses">
              <Button variant="ghost" size="sm">
                View all
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
          
          <div className="space-y-4">
            {courses.map((course, index) => (
              <Card 
                key={course.id} 
                variant="interactive"
                className="overflow-hidden animate-fade-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="p-0">
                  <div className="flex">
                    <div 
                      className="w-24 md:w-32 flex-shrink-0"
                      style={{ background: course.image }}
                    />
                    <div className="flex-1 p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="font-semibold text-foreground mb-1">{course.title}</h3>
                          <p className="text-sm text-muted-foreground">{course.instructor}</p>
                        </div>
                        <Button variant="accent" size="sm">
                          <Play className="w-4 h-4 mr-1" />
                          Continue
                        </Button>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-medium text-foreground">{course.progress}%</span>
                        </div>
                        <Progress value={course.progress} className="h-2" />
                        <p className="text-xs text-muted-foreground">
                          {course.completedLessons} of {course.totalLessons} lessons completed
                        </p>
                      </div>
                      
                      <div className="mt-3 pt-3 border-t border-border">
                        <p className="text-sm text-muted-foreground">
                          Next: <span className="text-foreground font-medium">{course.nextLesson}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Sidebar Content */}
        <div className="space-y-6">
          {/* Upcoming Assignments */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Upcoming Assignments</CardTitle>
              <CardDescription>Stay on track with your deadlines</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {upcomingAssignments.map((assignment) => (
                <div 
                  key={assignment.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-4 h-4 text-warning" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{assignment.title}</p>
                    <p className="text-xs text-muted-foreground">{assignment.course}</p>
                  </div>
                  <span className="text-xs font-medium text-warning bg-warning/10 px-2 py-1 rounded-full whitespace-nowrap">
                    {assignment.dueIn}
                  </span>
                </div>
              ))}
              <Link to="/student/assignments">
                <Button variant="outline" className="w-full" size="sm">
                  View all assignments
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Activity</CardTitle>
              <CardDescription>Your learning journey</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { action: "Completed lesson", item: "Memory & Learning", time: "2 hours ago" },
                { action: "Submitted assignment", item: "Data Visualization", time: "Yesterday" },
                { action: "Started course", item: "Creative Writing", time: "3 days ago" },
              ].map((activity, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                    <CheckCircle2 className="w-4 h-4 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-foreground">
                      {activity.action}: <span className="font-medium">{activity.item}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
