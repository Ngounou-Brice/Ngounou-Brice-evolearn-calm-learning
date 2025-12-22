import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  BarChart3,
  Users,
  FolderOpen,
  FileText,
  Shield,
  PieChart,
  Menu,
  X,
  Settings,
  LogOut,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger, SheetClose } from '@/components/ui/sheet';
import { useState } from 'react';

type UserRole = 'student' | 'teacher' | 'admin';

interface MobileNavProps {
  role: UserRole;
  onSignOut?: () => void;
}

const roleConfig = {
  student: {
    title: 'Student',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/student' },
      { label: 'My Courses', icon: BookOpen, href: '/student/courses' },
      { label: 'Assignments', icon: ClipboardList, href: '/student/assignments' },
      { label: 'Grades', icon: BarChart3, href: '/student/grades' },
    ],
  },
  teacher: {
    title: 'Teacher',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/teacher' },
      { label: 'My Courses', icon: FolderOpen, href: '/teacher/courses' },
      { label: 'Assignments', icon: ClipboardList, href: '/teacher/assignments' },
      { label: 'Grading', icon: FileText, href: '/teacher/grading' },
      { label: 'Students', icon: Users, href: '/teacher/students' },
    ],
  },
  admin: {
    title: 'Admin',
    items: [
      { label: 'Dashboard', icon: LayoutDashboard, href: '/admin' },
      { label: 'Users', icon: Users, href: '/admin/users' },
      { label: 'Courses', icon: FolderOpen, href: '/admin/courses' },
      { label: 'Analytics', icon: PieChart, href: '/admin/analytics' },
      { label: 'Roles', icon: Shield, href: '/admin/roles' },
    ],
  },
};

export const MobileNav = ({ role, onSignOut }: MobileNavProps) => {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const config = roleConfig[role];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="w-5 h-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72 p-0">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="h-16 flex items-center justify-between px-4 border-b">
            <Link to="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-semibold">Evolearn</span>
            </Link>
            <SheetClose asChild>
              <Button variant="ghost" size="icon">
                <X className="w-5 h-5" />
              </Button>
            </SheetClose>
          </div>

          {/* Role Badge */}
          <div className="px-4 py-3">
            <div className="px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium">
              {config.title} Dashboard
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            {config.items.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-3 py-3 rounded-lg transition-all',
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-foreground hover:bg-secondary'
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Bottom Actions */}
          <div className="p-3 border-t space-y-1">
            <Link
              to="/profile"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-foreground hover:bg-secondary transition-colors"
            >
              <Settings className="w-5 h-5" />
              <span className="font-medium">Settings</span>
            </Link>
            <button
              onClick={() => {
                setOpen(false);
                onSignOut?.();
              }}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Sign out</span>
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

// Bottom tab bar for mobile
export const MobileBottomNav = ({ role }: { role: UserRole }) => {
  const location = useLocation();
  const config = roleConfig[role];
  const items = config.items.slice(0, 4); // Show only first 4 items

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t md:hidden z-50">
      <div className="flex items-center justify-around h-16 px-2">
        {items.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
