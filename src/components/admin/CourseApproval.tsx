import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle2, XCircle, Clock, BookOpen, Loader2, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Course {
  id: string;
  title: string;
  description: string | null;
  status: string;
  teacher_id: string;
  created_at: string;
  thumbnail_url: string | null;
  teacher_name?: string;
}

export const CourseApproval = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const { toast } = useToast();

  const fetchCourses = async () => {
    setIsLoading(true);
    
    const { data: coursesData, error: coursesError } = await supabase
      .from('courses')
      .select('*')
      .order('created_at', { ascending: false });

    if (coursesError) {
      console.error('Error fetching courses:', coursesError);
      toast({ title: 'Error', description: 'Failed to load courses', variant: 'destructive' });
      setIsLoading(false);
      return;
    }

    // Fetch teacher names
    const teacherIds = [...new Set(coursesData.map(c => c.teacher_id))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, full_name')
      .in('user_id', teacherIds);

    const coursesWithTeachers = coursesData.map(course => ({
      ...course,
      teacher_name: profiles?.find(p => p.user_id === course.teacher_id)?.full_name || 'Unknown Teacher',
    }));

    setCourses(coursesWithTeachers);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  const updateCourseStatus = async (courseId: string, newStatus: 'approved' | 'rejected') => {
    try {
      const { data, error } = await supabase
        .from('courses')
        .update({ status: newStatus })
        .eq('id', courseId)
        .select()
        .single();

      if (error) {
        console.error('Error updating course:', error);
        toast({ 
          title: 'Error', 
          description: error.message || 'Failed to update course status. Make sure you have admin privileges.', 
          variant: 'destructive' 
        });
        return;
      }

      if (data) {
        setCourses(prev => prev.map(c => c.id === courseId ? { ...c, status: newStatus } : c));
        toast({ 
          title: 'Success', 
          description: `Course ${newStatus === 'approved' ? 'approved' : 'rejected'} successfully` 
        });
      }
    } catch (err: any) {
      console.error('Unexpected error:', err);
      toast({ 
        title: 'Error', 
        description: 'An unexpected error occurred', 
        variant: 'destructive' 
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge variant="default" className="bg-success text-success-foreground">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'pending':
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  const filteredCourses = courses.filter(course => {
    if (activeTab === 'all') return true;
    return course.status === activeTab;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="pending">
            Pending ({courses.filter(c => c.status === 'pending').length})
          </TabsTrigger>
          <TabsTrigger value="approved">
            Approved ({courses.filter(c => c.status === 'approved').length})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            Rejected ({courses.filter(c => c.status === 'rejected').length})
          </TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {filteredCourses.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No {activeTab} courses found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredCourses.map((course, index) => (
                <Card 
                  key={course.id}
                  className="animate-fade-up"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="w-16 h-16 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <BookOpen className="w-8 h-8 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-semibold text-lg">{course.title}</h3>
                            {getStatusBadge(course.status)}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
                            {course.description || 'No description provided'}
                          </p>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              {course.teacher_name}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {new Date(course.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      {course.status === 'pending' && (
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="success" 
                            size="sm"
                            onClick={() => updateCourseStatus(course.id, 'approved')}
                          >
                            <CheckCircle2 className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => updateCourseStatus(course.id, 'rejected')}
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};
