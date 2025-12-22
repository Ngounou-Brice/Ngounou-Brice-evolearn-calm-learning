import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BookOpen, Users, Award, ArrowRight, ChevronRight, Menu } from "lucide-react";
import heroBackground from "@/assets/hero-background.jpg";
import { AuthAwareNav } from "@/components/AuthAwareNav";
import { GlobalSearch } from "@/components/GlobalSearch";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";

const Index = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-semibold text-foreground">Evolearn</span>
          </Link>
          
          <div className="hidden md:flex items-center gap-6">
            <GlobalSearch className="w-48 lg:w-64" />
            <Link to="/courses" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Courses
            </Link>
            <Link to="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Features
            </Link>
            <Link to="#how-it-works" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              How it works
            </Link>
          </div>
          
          <div className="hidden md:block">
            <AuthAwareNav />
          </div>

          {/* Mobile menu */}
          <div className="flex items-center gap-2 md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <div className="flex flex-col gap-6 mt-6">
                  <GlobalSearch className="w-full" />
                  <div className="flex flex-col gap-4">
                    <Link 
                      to="/courses" 
                      className="text-foreground hover:text-primary transition-colors py-2"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Courses
                    </Link>
                    <Link 
                      to="#features" 
                      className="text-foreground hover:text-primary transition-colors py-2"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Features
                    </Link>
                    <Link 
                      to="#how-it-works" 
                      className="text-foreground hover:text-primary transition-colors py-2"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      How it works
                    </Link>
                  </div>
                  <div className="pt-4 border-t">
                    <AuthAwareNav />
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-24 md:pt-32 pb-16 md:pb-20 overflow-hidden">
        <div 
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage: `url(${heroBackground})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" />
        
        <div className="container mx-auto px-4 md:px-6 relative">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/10 text-accent text-sm font-medium mb-6 md:mb-8 animate-fade-up">
              <span className="w-2 h-2 rounded-full bg-accent animate-gentle-pulse" />
              Evolving learning, at a human pace
            </div>
            
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-semibold text-foreground mb-4 md:mb-6 animate-fade-up stagger-1">
              Learning that grows with you
            </h1>
            
            <p className="text-base md:text-lg lg:text-xl text-muted-foreground mb-8 md:mb-10 max-w-2xl mx-auto leading-relaxed animate-fade-up stagger-2 px-4">
              A calm, focused learning environment designed to help students learn consistently, 
              teachers teach effectively, and admins manage education at scale.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 md:gap-4 animate-fade-up stagger-3 px-4">
              <Link to="/auth?mode=signup" className="w-full sm:w-auto">
                <Button variant="hero" className="group w-full sm:w-auto">
                  Start learning today
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link to="/courses" className="w-full sm:w-auto">
                <Button variant="hero-outline" className="w-full sm:w-auto">
                  Browse courses
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 md:py-24 bg-secondary/30">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-semibold text-foreground mb-4">
              Everything you need to learn
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto px-4">
              A thoughtfully designed platform that prioritizes clarity over noise, 
              motivation over pressure, and trust over urgency.
            </p>
          </div>
          
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
            {[
              {
                icon: BookOpen,
                title: "For Students",
                description: "Access courses, track your progress, and complete assignments in a stress-free environment.",
                features: ["Course progress tracking", "Assignment management", "Grade overviews", "Personal learning pace"]
              },
              {
                icon: Users,
                title: "For Teachers",
                description: "Create courses, upload content, and manage student progress with intuitive tools.",
                features: ["Course creation", "Lesson uploads", "Grading tools", "Student insights"]
              },
              {
                icon: Award,
                title: "For Admins",
                description: "Oversee users, approve courses, and access analytics with confident clarity.",
                features: ["User management", "Course approval", "Analytics dashboard", "System settings"]
              }
            ].map((feature, index) => (
              <div 
                key={feature.title}
                className="group p-6 md:p-8 rounded-2xl bg-card border border-border shadow-soft hover:shadow-soft-lg transition-all duration-300"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-colors">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg md:text-xl font-semibold text-foreground mb-3">{feature.title}</h3>
                <p className="text-muted-foreground mb-6 text-sm md:text-base">{feature.description}</p>
                <ul className="space-y-2">
                  {feature.features.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <ChevronRight className="w-4 h-4 text-accent flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-16 md:py-24">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-2xl md:text-3xl lg:text-4xl font-semibold text-foreground mb-4">
              Simple, focused, effective
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Get started in minutes and experience learning that adapts to your rhythm.
            </p>
          </div>
          
          <div className="max-w-4xl mx-auto">
            {[
              {
                step: "01",
                title: "Create your account",
                description: "Sign up with your email and choose your role—student, teacher, or admin."
              },
              {
                step: "02",
                title: "Explore your dashboard",
                description: "Your personalized space shows exactly what you need, when you need it."
              },
              {
                step: "03",
                title: "Learn at your pace",
                description: "Progress through courses with gentle encouragement, never pressure."
              }
            ].map((item, index) => (
              <div 
                key={item.step}
                className="flex gap-4 md:gap-6 mb-8 md:mb-12 last:mb-0"
              >
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl bg-highlight flex items-center justify-center">
                    <span className="text-xl md:text-2xl font-semibold text-primary">{item.step}</span>
                  </div>
                </div>
                <div className="pt-1 md:pt-2">
                  <h3 className="text-lg md:text-xl font-semibold text-foreground mb-2">{item.title}</h3>
                  <p className="text-muted-foreground text-sm md:text-base">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-24 bg-primary">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-semibold text-primary-foreground mb-4">
            Ready to evolve your learning?
          </h2>
          <p className="text-primary-foreground/80 max-w-xl mx-auto mb-6 md:mb-8 px-4">
            Join thousands of learners who have found their calm, focused space to grow.
          </p>
          <Link to="/auth?mode=signup">
            <Button 
              variant="secondary" 
              size="xl"
              className="bg-primary-foreground text-primary hover:bg-primary-foreground/90"
            >
              Get started for free
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 md:py-12 border-t border-border">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-semibold text-foreground">Evolearn</span>
            </div>
            
            <p className="text-sm text-muted-foreground text-center">
              © {new Date().getFullYear()} Evolearn. Evolving learning, at a human pace.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
