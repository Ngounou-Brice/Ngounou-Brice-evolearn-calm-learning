import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Users, BookOpen, GraduationCap, TrendingUp, Loader2 } from 'lucide-react';

interface AnalyticsData {
  totalUsers: number;
  totalStudents: number;
  totalTeachers: number;
  totalAdmins: number;
  totalCourses: number;
  approvedCourses: number;
  pendingCourses: number;
  totalEnrollments: number;
  totalSubmissions: number;
}

export const AdminAnalytics = () => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setIsLoading(true);

      // Fetch user roles count
      const { data: roles } = await supabase.from('user_roles').select('role');
      
      const totalStudents = roles?.filter(r => r.role === 'student').length || 0;
      const totalTeachers = roles?.filter(r => r.role === 'teacher').length || 0;
      const totalAdmins = roles?.filter(r => r.role === 'admin').length || 0;

      // Fetch courses count
      const { data: courses } = await supabase.from('courses').select('status');
      const approvedCourses = courses?.filter(c => c.status === 'approved').length || 0;
      const pendingCourses = courses?.filter(c => c.status === 'pending').length || 0;

      // Fetch enrollments count
      const { count: enrollmentsCount } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true });

      // Fetch submissions count
      const { count: submissionsCount } = await supabase
        .from('submissions')
        .select('*', { count: 'exact', head: true });

      setAnalytics({
        totalUsers: (roles?.length || 0),
        totalStudents,
        totalTeachers,
        totalAdmins,
        totalCourses: courses?.length || 0,
        approvedCourses,
        pendingCourses,
        totalEnrollments: enrollmentsCount || 0,
        totalSubmissions: submissionsCount || 0,
      });

      setIsLoading(false);
    };

    fetchAnalytics();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!analytics) return null;

  const stats = [
    { 
      label: 'Total Users', 
      value: analytics.totalUsers, 
      icon: Users, 
      color: 'bg-primary/10 text-primary',
      description: `${analytics.totalStudents} students, ${analytics.totalTeachers} teachers, ${analytics.totalAdmins} admins`
    },
    { 
      label: 'Total Courses', 
      value: analytics.totalCourses, 
      icon: BookOpen, 
      color: 'bg-accent/10 text-accent',
      description: `${analytics.approvedCourses} approved, ${analytics.pendingCourses} pending`
    },
    { 
      label: 'Total Enrollments', 
      value: analytics.totalEnrollments, 
      icon: GraduationCap, 
      color: 'bg-success/10 text-success',
      description: 'Active course enrollments'
    },
    { 
      label: 'Total Submissions', 
      value: analytics.totalSubmissions, 
      icon: TrendingUp, 
      color: 'bg-warning/10 text-warning',
      description: 'Assignment submissions'
    },
  ];

  const userDistribution = [
    { label: 'Students', value: analytics.totalStudents, total: analytics.totalUsers, color: 'bg-primary' },
    { label: 'Teachers', value: analytics.totalTeachers, total: analytics.totalUsers, color: 'bg-accent' },
    { label: 'Admins', value: analytics.totalAdmins, total: analytics.totalUsers, color: 'bg-destructive' },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card 
            key={stat.label}
            className="animate-fade-up"
            style={{ animationDelay: `${index * 0.05}s` }}
          >
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl ${stat.color} flex items-center justify-center`}>
                  <stat.icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-2xl font-semibold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-3">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* User Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>User Distribution</CardTitle>
            <CardDescription>Breakdown of users by role</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {userDistribution.map((item) => (
              <div key={item.label} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{item.label}</span>
                  <span className="text-muted-foreground">
                    {item.value} ({item.total > 0 ? Math.round((item.value / item.total) * 100) : 0}%)
                  </span>
                </div>
                <Progress 
                  value={item.total > 0 ? (item.value / item.total) * 100 : 0} 
                  className="h-2"
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Course Status */}
        <Card>
          <CardHeader>
            <CardTitle>Course Status Overview</CardTitle>
            <CardDescription>Current course approval status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Approved Courses</span>
                <span className="text-muted-foreground">
                  {analytics.approvedCourses} / {analytics.totalCourses}
                </span>
              </div>
              <Progress 
                value={analytics.totalCourses > 0 ? (analytics.approvedCourses / analytics.totalCourses) * 100 : 0} 
                className="h-2"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Pending Review</span>
                <span className="text-muted-foreground">
                  {analytics.pendingCourses} courses
                </span>
              </div>
              <Progress 
                value={analytics.totalCourses > 0 ? (analytics.pendingCourses / analytics.totalCourses) * 100 : 0} 
                className="h-2"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
