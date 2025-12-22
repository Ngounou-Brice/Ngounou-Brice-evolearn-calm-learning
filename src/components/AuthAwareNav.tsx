import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { User, LogOut, Settings, LayoutDashboard } from 'lucide-react';

interface AuthAwareNavProps {
  variant?: 'default' | 'transparent';
}

export const AuthAwareNav = ({ variant = 'default' }: AuthAwareNavProps) => {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<{ full_name: string | null; avatar_url: string | null } | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        setUser(session.user);
        
        // Fetch profile and role
        const [profileRes, roleRes] = await Promise.all([
          supabase.from('profiles').select('full_name, avatar_url').eq('user_id', session.user.id).single(),
          supabase.from('user_roles').select('role').eq('user_id', session.user.id).single(),
        ]);
        
        if (profileRes.data) setProfile(profileRes.data);
        if (roleRes.data) setRole(roleRes.data.role);
      }
      setIsLoading(false);
    };

    fetchUserData();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        setUser(session.user);
        const [profileRes, roleRes] = await Promise.all([
          supabase.from('profiles').select('full_name, avatar_url').eq('user_id', session.user.id).single(),
          supabase.from('user_roles').select('role').eq('user_id', session.user.id).single(),
        ]);
        if (profileRes.data) setProfile(profileRes.data);
        if (roleRes.data) setRole(roleRes.data.role);
      } else {
        setUser(null);
        setProfile(null);
        setRole(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const getDashboardRoute = () => {
    const routes: Record<string, string> = {
      student: '/student',
      teacher: '/teacher',
      admin: '/admin',
    };
    return routes[role || 'student'] || '/student';
  };

  const getInitials = () => {
    if (profile?.full_name) {
      return profile.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return user?.email?.charAt(0).toUpperCase() || 'U';
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-3">
        <div className="h-9 w-20 bg-muted animate-pulse rounded-md" />
      </div>
    );
  }

  // Show login/signup buttons if not authenticated
  if (!user) {
    return (
      <div className="flex items-center gap-3">
        <Link to="/auth">
          <Button variant="ghost" size="sm">Sign in</Button>
        </Link>
        <Link to="/auth?mode=signup">
          <Button size="sm">Get started</Button>
        </Link>
      </div>
    );
  }

  // Show profile dropdown if authenticated
  return (
    <div className="flex items-center gap-3">
      <Link to={getDashboardRoute()}>
        <Button variant="ghost" size="sm" className="gap-2">
          <LayoutDashboard className="w-4 h-4" />
          <span className="hidden sm:inline">Dashboard</span>
        </Button>
      </Link>
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-9 w-9 rounded-full">
            <Avatar className="w-9 h-9 border-2 border-border">
              <AvatarImage src={profile?.avatar_url || undefined} />
              <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <div className="px-3 py-2">
            <p className="text-sm font-medium">{profile?.full_name || user.email}</p>
            <p className="text-xs text-muted-foreground capitalize">{role || 'Student'}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate(getDashboardRoute())}>
            <LayoutDashboard className="w-4 h-4 mr-2" />
            Dashboard
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => navigate('/profile')}>
            <Settings className="w-4 h-4 mr-2" />
            Profile Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
            <LogOut className="w-4 h-4 mr-2" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
