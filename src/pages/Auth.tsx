import { useState, useEffect } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Mail, Lock, User, ArrowRight, GraduationCap, Users, Shield, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type UserRole = "student" | "teacher" | "admin";
type AuthMode = "login" | "signup" | "forgot-password" | "reset-password";

const Auth = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // Determine initial mode from URL params
  const getInitialMode = (): AuthMode => {
    const mode = searchParams.get("mode");
    if (mode === "signup") return "signup";
    if (mode === "forgot-password") return "forgot-password";
    return "login";
  };
  
  const [authMode, setAuthMode] = useState<AuthMode>(getInitialMode());
  const [selectedRole, setSelectedRole] = useState<UserRole>("student");
  const [isLoading, setIsLoading] = useState(false);
  const [adminExists, setAdminExists] = useState(true); // Default to true to hide admin option initially
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  // Check if admin exists (to hide admin role option)
  useEffect(() => {
    const checkAdminExists = async () => {
      const { data, error } = await supabase.rpc('admin_exists');
      if (!error) {
        setAdminExists(data === true);
      }
    };
    checkAdminExists();
  }, []);

  const roles = [
    { id: "student" as UserRole, label: "Student", icon: GraduationCap, description: "Learn at your own pace" },
    { id: "teacher" as UserRole, label: "Teacher", icon: Users, description: "Create and manage courses" },
    ...(adminExists ? [] : [{ id: "admin" as UserRole, label: "Admin", icon: Shield, description: "Oversee the platform" }]),
  ];

  // Check for password reset token in URL (from email link)
  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const type = hashParams.get("type");
    const accessToken = hashParams.get("access_token");
    
    if (type === "recovery" && accessToken) {
      setAuthMode("reset-password");
    }
  }, []);

  // Redirect if already authenticated (but not in reset-password mode)
  useEffect(() => {
    if (authMode === "reset-password") return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          // Get user role and redirect
          setTimeout(async () => {
            const { data: roleData } = await supabase
              .from('user_roles')
              .select('role')
              .eq('user_id', session.user.id)
              .single();
            
            const role = roleData?.role || 'student';
            const dashboardRoutes: Record<string, string> = {
              student: "/student",
              teacher: "/teacher",
              admin: "/admin",
            };
            navigate(dashboardRoutes[role] || "/student");
          }, 0);
        }
      }
    );

    // Check existing session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', session.user.id)
          .single();
        
        const role = roleData?.role || 'student';
        const dashboardRoutes: Record<string, string> = {
          student: "/student",
          teacher: "/teacher",
          admin: "/admin",
        };
        navigate(dashboardRoutes[role] || "/student");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, authMode]);

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const redirectUrl = `${window.location.origin}/auth`;
      
      const { error } = await supabase.auth.resetPasswordForEmail(formData.email, {
        redirectTo: redirectUrl,
      });

      if (error) throw error;

      toast({
        title: "Reset link sent!",
        description: "Check your email for the password reset link.",
      });
      
    } catch (error: any) {
      toast({
        title: "Failed to send reset link",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure both passwords are the same.",
        variant: "destructive",
      });
      return;
    }

    if (formData.password.length < 6) {
      toast({
        title: "Password too short",
        description: "Password must be at least 6 characters.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: formData.password,
      });

      if (error) throw error;

      toast({
        title: "Password updated!",
        description: "Your password has been reset successfully.",
      });
      
      // Sign out and redirect to login
      await supabase.auth.signOut();
      setAuthMode("login");
      setFormData({ name: "", email: "", password: "", confirmPassword: "" });
      
    } catch (error: any) {
      toast({
        title: "Failed to reset password",
        description: error.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (authMode === "login") {
        // Sign in
        const { error } = await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });

        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            throw new Error("Invalid email or password. Please try again.");
          }
          throw error;
        }

        toast({
          title: "Welcome back!",
          description: "Your learning space is ready.",
        });
      } else if (authMode === "signup") {
        // Sign up
        const redirectUrl = `${window.location.origin}/`;
        
        const { error } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password,
          options: {
            emailRedirectTo: redirectUrl,
            data: {
              full_name: formData.name,
              role: selectedRole,
            },
          },
        });

        if (error) {
          if (error.message.includes("already registered")) {
            throw new Error("This email is already registered. Please sign in instead.");
          }
          throw error;
        }

        toast({
          title: "Account created successfully!",
          description: "You can now start your learning journey.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Authentication failed",
        description: error.message || "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getTitle = () => {
    switch (authMode) {
      case "signup": return "Create an account";
      case "forgot-password": return "Reset your password";
      case "reset-password": return "Set new password";
      default: return "Welcome back";
    }
  };

  const getDescription = () => {
    switch (authMode) {
      case "signup": return "Start your learning journey today";
      case "forgot-password": return "Enter your email and we'll send you a reset link";
      case "reset-password": return "Enter your new password below";
      default: return "Enter your credentials to access your learning space";
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-accent/30" />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-foreground/20 flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-2xl font-semibold text-primary-foreground">Evolearn</span>
          </Link>
          
          <div className="space-y-6">
            <h1 className="text-4xl font-semibold text-primary-foreground leading-tight">
              Your learning space is ready
            </h1>
            <p className="text-xl text-primary-foreground/80 max-w-md">
              A calm, focused environment designed to help you learn consistently and effectively.
            </p>
          </div>
          
          <p className="text-sm text-primary-foreground/60">
            Evolving learning, at a human pace.
          </p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <Link to="/" className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-semibold text-foreground">Evolearn</span>
          </Link>

          <Card variant="elevated" className="border-0 shadow-soft-lg">
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className="text-2xl">{getTitle()}</CardTitle>
              <CardDescription>{getDescription()}</CardDescription>
            </CardHeader>
            
            <CardContent>
              {/* Forgot Password Form */}
              {authMode === "forgot-password" && (
                <form onSubmit={handleForgotPassword} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        className="pl-10"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full" 
                    size="lg"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <span className="animate-gentle-pulse">Sending...</span>
                    ) : (
                      <>
                        Send reset link
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setAuthMode("login")}
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to sign in
                  </Button>
                </form>
              )}

              {/* Reset Password Form */}
              {authMode === "reset-password" && (
                <form onSubmit={handleResetPassword} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="password">New password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="Enter new password"
                        className="pl-10"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        required
                        minLength={6}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirm password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="confirmPassword"
                        type="password"
                        placeholder="Confirm new password"
                        className="pl-10"
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        required
                        minLength={6}
                      />
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full" 
                    size="lg"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <span className="animate-gentle-pulse">Updating...</span>
                    ) : (
                      <>
                        Update password
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                </form>
              )}

              {/* Login / Signup Form */}
              {(authMode === "login" || authMode === "signup") && (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Role Selection - Only for signup */}
                  {authMode === "signup" && (
                    <div className="space-y-3">
                      <Label>I am a...</Label>
                      <div className="grid grid-cols-3 gap-3">
                        {roles.map((role) => (
                          <button
                            key={role.id}
                            type="button"
                            onClick={() => setSelectedRole(role.id)}
                            className={`p-4 rounded-xl border-2 transition-all duration-200 text-center ${
                              selectedRole === role.id
                                ? "border-primary bg-highlight"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <role.icon className={`w-6 h-6 mx-auto mb-2 ${
                              selectedRole === role.id ? "text-primary" : "text-muted-foreground"
                            }`} />
                            <span className={`text-sm font-medium ${
                              selectedRole === role.id ? "text-primary" : "text-foreground"
                            }`}>
                              {role.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Name Field - Only for signup */}
                  {authMode === "signup" && (
                    <div className="space-y-2">
                      <Label htmlFor="name">Full name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                        <Input
                          id="name"
                          type="text"
                          placeholder="Enter your name"
                          className="pl-10"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          required
                        />
                      </div>
                    </div>
                  )}

                  {/* Email Field */}
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        className="pl-10"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  {/* Password Field */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password">Password</Label>
                      {authMode === "login" && (
                        <button
                          type="button"
                          onClick={() => setAuthMode("forgot-password")}
                          className="text-sm text-primary hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="Enter your password"
                        className="pl-10"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        required
                        minLength={6}
                      />
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full" 
                    size="lg"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <span className="animate-gentle-pulse">Please wait...</span>
                    ) : (
                      <>
                        {authMode === "login" ? "Sign in" : "Create account"}
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </Button>
                </form>
              )}

              {(authMode === "login" || authMode === "signup") && (
                <div className="mt-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    {authMode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
                    <button
                      type="button"
                      onClick={() => setAuthMode(authMode === "login" ? "signup" : "login")}
                      className="text-primary font-medium hover:underline"
                    >
                      {authMode === "login" ? "Sign up" : "Sign in"}
                    </button>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground mt-8">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
