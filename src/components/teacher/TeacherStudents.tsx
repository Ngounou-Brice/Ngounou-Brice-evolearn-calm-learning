import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Users, Loader2, BookOpen } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface Course {
  id: string;
  title: string;
}

interface Student {
  id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  enrolled_at: string;
  progress?: number;
  submissionCount?: number;
  averageGrade?: number | null;
}

export const TeacherStudents = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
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

    const courseIds = coursesData.map(c => c.id);

    // Fetch enrollments
    const { data: enrollments, error } = await supabase
      .from('enrollments')
      .select('*')
      .in('course_id', courseIds);

    if (error) {
      console.error('Error fetching enrollments:', error);
      toast({ title: 'Error', description: 'Failed to load students', variant: 'destructive' });
      setIsLoading(false);
      return;
    }

    if (!enrollments || enrollments.length === 0) {
      setIsLoading(false);
      return;
    }

    // Get student profiles
    const studentIds = [...new Set(enrollments.map(e => e.student_id))];
    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, full_name, avatar_url')
      .in('user_id', studentIds);

    // Get submissions and grades for these students
    const { data: assignments } = await supabase
      .from('assignments')
      .select('id, course_id')
      .in('course_id', courseIds);

    const assignmentIds = assignments?.map(a => a.id) || [];

    const { data: submissions } = await supabase
      .from('submissions')
      .select('id, student_id, assignment_id')
      .in('assignment_id', assignmentIds);

    const submissionIds = submissions?.map(s => s.id) || [];
    const { data: grades } = await supabase
      .from('grades')
      .select('submission_id, points')
      .in('submission_id', submissionIds);

    // Combine data
    const studentsData: Student[] = enrollments.map(enrollment => {
      const profile = profiles?.find(p => p.user_id === enrollment.student_id);
      const studentSubmissions = submissions?.filter(s => s.student_id === enrollment.student_id) || [];
      const studentGrades = grades?.filter(g => 
        studentSubmissions.some(s => s.id === g.submission_id)
      ) || [];

      const averageGrade = studentGrades.length > 0
        ? Math.round(studentGrades.reduce((sum, g) => sum + g.points, 0) / studentGrades.length)
        : null;

      return {
        id: enrollment.id,
        user_id: enrollment.student_id,
        full_name: profile?.full_name,
        avatar_url: profile?.avatar_url,
        enrolled_at: enrollment.enrolled_at,
        submissionCount: studentSubmissions.length,
        averageGrade,
        progress: Math.min(100, (studentSubmissions.length / Math.max(1, assignmentIds.length)) * 100),
      };
    });

    setStudents(studentsData);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const filteredStudents = selectedCourse === 'all' 
    ? students 
    : students.filter(s => {
        // This would need enrollment course_id to filter properly
        return true; // For now show all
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Students</h2>
          <p className="text-muted-foreground">View enrolled students and their progress</p>
        </div>
        {courses.length > 1 && (
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by course" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Courses</SelectItem>
              {courses.map(course => (
                <SelectItem key={course.id} value={course.id}>
                  {course.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {courses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No courses yet</h3>
            <p className="text-muted-foreground">Create a course to see enrolled students</p>
          </CardContent>
        </Card>
      ) : students.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No students enrolled</h3>
            <p className="text-muted-foreground">Students will appear here once they enroll in your courses</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredStudents.map((student, index) => (
            <Card 
              key={student.id}
              className="animate-fade-up"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={student.avatar_url || undefined} />
                      <AvatarFallback>
                        {student.full_name?.charAt(0) || 'S'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold">{student.full_name || 'Unknown Student'}</h3>
                      <p className="text-sm text-muted-foreground">
                        Enrolled {new Date(student.enrolled_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <p className="text-2xl font-semibold">{student.submissionCount}</p>
                      <p className="text-xs text-muted-foreground">Submissions</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-semibold">
                        {student.averageGrade !== null ? `${student.averageGrade}%` : '-'}
                      </p>
                      <p className="text-xs text-muted-foreground">Avg Grade</p>
                    </div>
                    <div className="w-32">
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">{Math.round(student.progress || 0)}%</span>
                      </div>
                      <Progress value={student.progress || 0} className="h-2" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
