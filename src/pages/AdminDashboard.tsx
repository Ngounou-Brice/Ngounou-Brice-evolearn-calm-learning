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
  MoreHorizontal,
  UserPlus,
  Shield
} from "lucide-react";
import { Link } from "react-router-dom";
import { useRequireAuth } from "@/hooks/useAuth";

const stats = [
  { label: "Total Users", value: "2,847", change: "+12%", icon: Users, color: "bg-primary/10 text-primary" },
  { label: "Active Courses", value: "156", change: "+8%", icon: BookOpen, color: "bg-accent/10 text-accent" },
  { label: "Completion Rate", value: "78%", change: "+5%", icon: TrendingUp, color: "bg-success/10 text-success" },
  { label: "Support Tickets", value: "23", change: "-15%", icon: AlertCircle, color: "bg-warning/10 text-warning" },
];

const pendingApprovals = [
  { id: 1, title: "Advanced Machine Learning", instructor: "Dr. Emily Roberts", submitted: "2 days ago", students: 0 },
  { id: 2, title: "Digital Marketing Essentials", instructor: "Prof. Mark Johnson", submitted: "3 days ago", students: 0 },
  { id: 3, title: "Financial Planning 101", instructor: "Sarah Thompson", submitted: "5 days ago", students: 0 },
];

const recentUsers = [
  { id: 1, name: "Alice Kim", email: "alice@university.edu", role: "Student", joined: "Today" },
  { id: 2, name: "Dr. Robert Lee", email: "robert.lee@university.edu", role: "Teacher", joined: "Yesterday" },
  { id: 3, name: "Maria Garcia", email: "maria@university.edu", role: "Student", joined: "2 days ago" },
  { id: 4, name: "Prof. David Chen", email: "d.chen@university.edu", role: "Teacher", joined: "3 days ago" },
];

const AdminDashboard = () => {
  const { user, signOut, isLoading } = useRequireAuth('admin');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Admin';

  return (
    <DashboardLayout 
      role="admin" 
      title="Admin Dashboard"
      subtitle="Platform overview and management"
      userName={userName}
      onSignOut={signOut}
    >
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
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
                <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                  stat.change.startsWith('+') 
                    ? 'bg-success/10 text-success' 
                    : 'bg-destructive/10 text-destructive'
                }`}>
                  {stat.change}
                </span>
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
              {pendingApprovals.map((course, index) => (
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
                    <Button variant="success" size="sm">
                      <CheckCircle2 className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                    <Button variant="outline" size="sm">
                      <XCircle className="w-4 h-4 mr-1" />
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Platform Health */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Platform Health</CardTitle>
              <CardDescription>System performance and engagement metrics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { label: "Server Uptime", value: 99.9, status: "Excellent" },
                { label: "User Engagement", value: 78, status: "Good" },
                { label: "Course Completion", value: 65, status: "Average" },
                { label: "Support Response", value: 92, status: "Excellent" },
              ].map((metric) => (
                <div key={metric.label} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-foreground font-medium">{metric.label}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      metric.status === 'Excellent' ? 'bg-success/10 text-success' :
                      metric.status === 'Good' ? 'bg-info/10 text-info' :
                      'bg-warning/10 text-warning'
                    }`}>
                      {metric.status}
                    </span>
                  </div>
                  <Progress value={metric.value} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Content */}
        <div className="space-y-6">
          {/* Recent Users */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Recent Users</CardTitle>
                <CardDescription>New registrations</CardDescription>
              </div>
              <Button variant="default" size="sm">
                <UserPlus className="w-4 h-4 mr-1" />
                Add User
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {recentUsers.map((user) => (
                <div 
                  key={user.id}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-secondary/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-semibold text-primary">
                        {user.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{user.name}</p>
                      <p className="text-xs text-muted-foreground">{user.role}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{user.joined}</span>
                </div>
              ))}
              <Link to="/admin/users">
                <Button variant="outline" className="w-full" size="sm">
                  Manage all users
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { icon: UserPlus, label: "Add New User", href: "/admin/users" },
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
    </DashboardLayout>
  );
};

export default AdminDashboard;
