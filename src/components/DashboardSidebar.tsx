import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  LayoutDashboard,
  GraduationCap,
  ClipboardList,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Users,
  FolderOpen,
  CheckSquare,
  FileText,
  BookMarked,
  Shield,
  PieChart,
  Cog,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

type UserRole = "student" | "teacher" | "admin";

interface SidebarProps {
  role: UserRole;
  onSignOut?: () => void;
}

const roleConfig = {
  student: {
    title: "Student",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, href: "/student" },
      { label: "My Courses", icon: GraduationCap, href: "/student/courses" },
      { label: "Assignments", icon: ClipboardList, href: "/student/assignments" },
      { label: "Grades", icon: BarChart3, href: "/student/grades" },
      { label: "Notifications", icon: Bell, href: "/student/notifications" },
    ],
  },
  teacher: {
    title: "Teacher",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, href: "/teacher" },
      { label: "My Courses", icon: FolderOpen, href: "/teacher/courses" },
      { label: "Lessons", icon: BookMarked, href: "/teacher/lessons" },
      { label: "Assignments", icon: CheckSquare, href: "/teacher/assignments" },
      { label: "Grading", icon: FileText, href: "/teacher/grading" },
      { label: "Students", icon: Users, href: "/teacher/students" },
    ],
  },
  admin: {
    title: "Admin",
    items: [
      { label: "Dashboard", icon: LayoutDashboard, href: "/admin" },
      { label: "Users", icon: Users, href: "/admin/users" },
      { label: "Courses", icon: FolderOpen, href: "/admin/courses" },
      { label: "Analytics", icon: PieChart, href: "/admin/analytics" },
      { label: "Roles", icon: Shield, href: "/admin/roles" },
      { label: "Settings", icon: Cog, href: "/admin/settings" },
    ],
  },
};

export const DashboardSidebar = ({ role, onSignOut }: SidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const config = roleConfig[role];

  const handleSignOut = () => {
    if (onSignOut) {
      onSignOut();
    }
    navigate('/auth');
  };

  return (
    <aside
      className={cn(
        "h-screen bg-sidebar border-r border-sidebar-border flex flex-col transition-all duration-300 sticky top-0",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          {!collapsed && (
            <span className="text-lg font-semibold text-sidebar-foreground">Evolearn</span>
          )}
        </Link>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setCollapsed(!collapsed)}
          className="text-sidebar-foreground hover:bg-sidebar-accent"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </Button>
      </div>

      {/* Role Badge */}
      {!collapsed && (
        <div className="px-4 py-3">
          <div className="px-3 py-1.5 rounded-lg bg-sidebar-accent/50 text-sidebar-foreground text-xs font-medium">
            {config.title} Dashboard
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-thin">
        {config.items.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-soft"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {!collapsed && <span className="text-sm font-medium">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="p-3 border-t border-sidebar-border space-y-1">
        <Link
          to="/profile"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
        >
          <Settings className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Settings</span>}
        </Link>
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sidebar-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="text-sm font-medium">Sign out</span>}
        </button>
      </div>
    </aside>
  );
};
