import { useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

type AppRole = 'student' | 'teacher' | 'admin';

interface AuthState {
  user: User | null;
  session: Session | null;
  role: AppRole | null;
  isLoading: boolean;
}

export const useAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    session: null,
    role: null,
    isLoading: true,
  });

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setAuthState(prev => ({
          ...prev,
          session,
          user: session?.user ?? null,
        }));

        // Defer role fetching with setTimeout to avoid deadlock
        if (session?.user) {
          setTimeout(async () => {
            const { data: roleData } = await supabase
              .from('user_roles')
              .select('role')
              .eq('user_id', session.user.id)
              .single();
            
            setAuthState(prev => ({
              ...prev,
              role: (roleData?.role as AppRole) || 'student',
              isLoading: false,
            }));
          }, 0);
        } else {
          setAuthState(prev => ({
            ...prev,
            role: null,
            isLoading: false,
          }));
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', session.user.id)
          .single();
        
        setAuthState({
          session,
          user: session.user,
          role: (roleData?.role as AppRole) || 'student',
          isLoading: false,
        });
      } else {
        setAuthState({
          session: null,
          user: null,
          role: null,
          isLoading: false,
        });
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return {
    ...authState,
    signOut,
  };
};

export const useRequireAuth = (requiredRole?: AppRole) => {
  const auth = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!auth.isLoading) {
      if (!auth.user) {
        navigate('/auth');
      } else if (requiredRole && auth.role !== requiredRole) {
        // Redirect to appropriate dashboard based on role
        const dashboardRoutes: Record<string, string> = {
          student: '/student',
          teacher: '/teacher',
          admin: '/admin',
        };
        navigate(dashboardRoutes[auth.role || 'student'] || '/auth');
      }
    }
  }, [auth.isLoading, auth.user, auth.role, requiredRole, navigate]);

  return auth;
};
