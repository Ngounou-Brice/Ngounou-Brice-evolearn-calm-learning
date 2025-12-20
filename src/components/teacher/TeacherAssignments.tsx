import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Plus, Clock, Loader2, Calendar, Trash2, MoreHorizontal } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';

interface Course {
  id: string;
  title: string;
}

interface Assignment {
  id: string;
  title: string;
  description: string | null;
  course_id: string;
  course_title?: string;
  due_date: string | null;
  max_points: number;
  created_at: string;
  submissionCount?: number;
}

export const TeacherAssignments = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newAssignment, setNewAssignment] = useState({
    title: '',
    description: '',
    course_id: '',
    due_date: '',
    max_points: '100',
  });
  const { toast } = useToast();

  const fetchData = async () => {
    if (!user) return;
    setIsLoading(true);
    
    // Fetch teacher's courses
    const { data: coursesData } = await supabase
      .from('courses')
      .select('id, title')
      .eq('teacher_id', user.id);

    setCourses(coursesData || []);

    if (!coursesData || coursesData.length === 0) {
      setIsLoading(false);
      return;
    }

    // Fetch assignments for teacher's courses
    const courseIds = coursesData.map(c => c.id);
    const { data: assignmentsData, error } = await supabase
      .from('assignments')
      .select('*')
      .in('course_id', courseIds)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching assignments:', error);
      toast({ title: 'Error', description: 'Failed to load assignments', variant: 'destructive' });
      setIsLoading(false);
      return;
    }

    // Get submission counts
    const assignmentsWithCounts = await Promise.all(
      (assignmentsData || []).map(async (assignment) => {
        const { count } = await supabase
          .from('submissions')
          .select('*', { count: 'exact', head: true })
          .eq('assignment_id', assignment.id);

        return {
          ...assignment,
          course_title: coursesData.find(c => c.id === assignment.course_id)?.title,
          submissionCount: count || 0,
        };
      })
    );

    setAssignments(assignmentsWithCounts);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const createAssignment = async () => {
    if (!newAssignment.title.trim() || !newAssignment.course_id) return;

    setIsCreating(true);
    const { data, error } = await supabase
      .from('assignments')
      .insert({
        title: newAssignment.title.trim(),
        description: newAssignment.description.trim() || null,
        course_id: newAssignment.course_id,
        due_date: newAssignment.due_date || null,
        max_points: parseInt(newAssignment.max_points) || 100,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating assignment:', error);
      toast({ title: 'Error', description: 'Failed to create assignment', variant: 'destructive' });
    } else {
      const newItem = {
        ...data,
        course_title: courses.find(c => c.id === data.course_id)?.title,
        submissionCount: 0,
      };
      setAssignments(prev => [newItem, ...prev]);
      setNewAssignment({ title: '', description: '', course_id: '', due_date: '', max_points: '100' });
      setIsDialogOpen(false);
      toast({ title: 'Success', description: 'Assignment created' });
    }
    setIsCreating(false);
  };

  const deleteAssignment = async (assignmentId: string) => {
    const { error } = await supabase.from('assignments').delete().eq('id', assignmentId);
    
    if (error) {
      toast({ title: 'Error', description: 'Failed to delete assignment', variant: 'destructive' });
    } else {
      setAssignments(prev => prev.filter(a => a.id !== assignmentId));
      toast({ title: 'Success', description: 'Assignment deleted' });
    }
  };

  const formatDueDate = (dateString: string | null) => {
    if (!dateString) return 'No due date';
    const date = new Date(dateString);
    const now = new Date();
    const isPast = date < now;
    return (
      <span className={isPast ? 'text-destructive' : 'text-muted-foreground'}>
        {date.toLocaleDateString()}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Assignments</h2>
          <p className="text-muted-foreground">Create and manage assignments</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button disabled={courses.length === 0}>
              <Plus className="w-4 h-4 mr-2" />
              New Assignment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Assignment</DialogTitle>
              <DialogDescription>
                Add a new assignment to one of your courses
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="course">Course</Label>
                <Select
                  value={newAssignment.course_id}
                  onValueChange={(value) => setNewAssignment(prev => ({ ...prev, course_id: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a course" />
                  </SelectTrigger>
                  <SelectContent>
                    {courses.map(course => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={newAssignment.title}
                  onChange={(e) => setNewAssignment(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Research Paper"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={newAssignment.description}
                  onChange={(e) => setNewAssignment(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Assignment instructions..."
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="due_date">Due Date</Label>
                  <Input
                    id="due_date"
                    type="datetime-local"
                    value={newAssignment.due_date}
                    onChange={(e) => setNewAssignment(prev => ({ ...prev, due_date: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max_points">Max Points</Label>
                  <Input
                    id="max_points"
                    type="number"
                    value={newAssignment.max_points}
                    onChange={(e) => setNewAssignment(prev => ({ ...prev, max_points: e.target.value }))}
                    min="1"
                  />
                </div>
              </div>
              <Button 
                onClick={createAssignment} 
                disabled={isCreating || !newAssignment.title.trim() || !newAssignment.course_id} 
                className="w-full"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Assignment'
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {courses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No courses yet</h3>
            <p className="text-muted-foreground">Create a course first to add assignments</p>
          </CardContent>
        </Card>
      ) : assignments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No assignments yet</h3>
            <p className="text-muted-foreground mb-4">Create your first assignment</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Assignment
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {assignments.map((assignment, index) => (
            <Card 
              key={assignment.id}
              className="animate-fade-up"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                      <FileText className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg mb-1">{assignment.title}</h3>
                      <Badge variant="outline" className="mb-2">{assignment.course_title}</Badge>
                      <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                        {assignment.description || 'No description'}
                      </p>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDueDate(assignment.due_date)}
                        </span>
                        <span className="text-muted-foreground">
                          {assignment.submissionCount} submissions
                        </span>
                        <span className="text-muted-foreground">
                          {assignment.max_points} points
                        </span>
                      </div>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm">
                        <MoreHorizontal className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem className="text-destructive" onClick={() => deleteAssignment(assignment.id)}>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
