import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  BookOpen, 
  TrendingUp, 
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock,
  UserPlus,
  Shield
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useRequireAuth } from "@/hooks/useAuth";
import { UserManagement } from "@/components/admin/UserManagement";
import { CourseApproval } from "@/components/admin/CourseApproval";
import { AdminAnalytics } from "@/components/admin/AdminAnalytics";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const AdminDashboard = () => {
  const { user, signOut, isLoading } = useRequireAuth('admin');
  const location = useLocation();
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeCourses: 0,
    pendingApprovals: 0,
  });
  const [pendingCourses, setPendingCourses] = useState<any[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      // Fetch stats
      const { data: roles } = await supabase.from('user_roles').select('*');
      const { data: courses } = await supabase.from('courses').select('*');
      
      const pendingList = courses?.filter(c => c.status === 'pending') || [];
      
      // Get teacher names for pending courses
      if (pendingList.length > 0) {
        const teacherIds = [...new Set(pendingList.map(c => c.teacher_id))];
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, full_name')
          .in('user_id', teacherIds);
        
        const coursesWithTeachers = pendingList.slice(0, 3).map(course => ({
          ...course,
          instructor: profiles?.find(p => p.user_id === course.teacher_id)?.full_name || 'Unknown',
          submitted: getTimeAgo(course.created_at),
        }));
        setPendingCourses(coursesWithTeachers);
      }

      setStats({
        totalUsers: roles?.length || 0,
        activeCourses: courses?.filter(c => c.status === 'approved').length || 0,
        pendingApprovals: pendingList.length,
      });
    };

    if (!isLoading) fetchDashboardData();
  }, [isLoading]);

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
  };

  const approveCourse = async (courseId: string) => {
    await supabase.from('courses').update({ status: 'approved' }).eq('id', courseId);
    setPendingCourses(prev => prev.filter(c => c.id !== courseId));
    setStats(prev => ({ 
      ...prev, 
      pendingApprovals: prev.pendingApprovals - 1,
      activeCourses: prev.activeCourses + 1 
    }));
  };

  const rejectCourse = async (courseId: string) => {
    await supabase.from('courses').update({ status: 'rejected' }).eq('id', courseId);
    setPendingCourses(prev => prev.filter(c => c.id !== courseId));
    setStats(prev => ({ ...prev, pendingApprovals: prev.pendingApprovals - 1 }));
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Admin';
  const currentPath = location.pathname;

  // Route-based content
  const renderContent = () => {
    if (currentPath === '/admin/users') {
      return (
        <>
          <h2 className="text-2xl font-semibold mb-6">User Management</h2>
          <UserManagement />
        </>
      );
    }

    if (currentPath === '/admin/courses') {
      return (
        <>
          <h2 className="text-2xl font-semibold mb-6">Course Management</h2>
          <CourseApproval />
        </>
      );
    }

    if (currentPath === '/admin/analytics') {
      return (
        <>
          <h2 className="text-2xl font-semibold mb-6">Platform Analytics</h2>
          <AdminAnalytics />
        </>
      );
    }

    if (currentPath === '/admin/roles') {
      return (
        <>
          <h2 className="text-2xl font-semibold mb-6">Role Management</h2>
          <UserManagement />
        </>
      );
    }

    // Default dashboard view
    return (
      <>
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            { label: "Total Users", value: stats.totalUsers.toString(), icon: Users, color: "bg-primary/10 text-primary" },
            { label: "Active Courses", value: stats.activeCourses.toString(), icon: BookOpen, color: "bg-accent/10 text-accent" },
            { label: "Pending Approvals", value: stats.pendingApprovals.toString(), icon: Clock, color: "bg-warning/10 text-warning" },
            { label: "Platform Health", value: "99.9%", icon: TrendingUp, color: "bg-success/10 text-success" },
          ].map((stat, index) => (
            <Card 
              key={stat.label} 
              variant="elevated"
              className="animate-fade-up"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center`}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-2xl font-semibold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Pending Approvals */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Pending Course Approvals</CardTitle>
                  <CardDescription>Review and approve new courses</CardDescription>
                </div>
                <Link to="/admin/courses">
                  <Button variant="ghost" size="sm">
                    View all
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {pendingCourses.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No pending approvals</p>
                ) : (
                  pendingCourses.map((course, index) => (
                    <div 
                      key={course.id}
                      className="flex items-center justify-between p-4 rounded-xl bg-secondary/50 animate-fade-up"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center">
                          <Clock className="w-6 h-6 text-warning" />
                        </div>
                        <div>
                          <h4 className="font-medium text-foreground">{course.title}</h4>
                          <p className="text-sm text-muted-foreground">{course.instructor} • {course.submitted}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="success" size="sm" onClick={() => approveCourse(course.id)}>
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => rejectCourse(course.id)}>
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar Content */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {[
                  { icon: UserPlus, label: "Manage Users", href: "/admin/users" },
                  { icon: BookOpen, label: "Review Courses", href: "/admin/courses" },
                  { icon: Shield, label: "Manage Roles", href: "/admin/roles" },
                  { icon: TrendingUp, label: "View Analytics", href: "/admin/analytics" },
                ].map((action) => (
                  <Link key={action.label} to={action.href}>
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start"
                    >
                      <action.icon className="w-4 h-4 mr-3" />
                      {action.label}
                    </Button>
                  </Link>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </>
    );
  };

  return (
    <DashboardLayout 
      role="admin" 
      title="Admin Dashboard"
      subtitle="Platform overview and management"
      userName={userName}
      onSignOut={signOut}
    >
      {renderContent()}
    </DashboardLayout>
  );
};

export default AdminDashboard;
