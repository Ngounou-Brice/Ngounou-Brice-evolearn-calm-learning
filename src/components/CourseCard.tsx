import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, Users, Play } from 'lucide-react';

interface CourseCardProps {
  course: {
    id: string;
    title: string;
    description: string | null;
    thumbnail_url: string | null;
    category: string | null;
    price: number | null;
    is_free: boolean | null;
  };
  isEnrolled?: boolean;
  enrollmentCount?: number;
  showEnrollButton?: boolean;
}

export const CourseCard = ({ course, isEnrolled, enrollmentCount, showEnrollButton = true }: CourseCardProps) => {
  const isFree = course.is_free || (course.price || 0) === 0;

  return (
    <Link to={`/course/${course.id}`}>
      <Card className="group hover:border-primary/50 transition-all duration-300 overflow-hidden h-full">
        {/* Thumbnail */}
        <div className="aspect-video bg-muted relative overflow-hidden">
          {course.thumbnail_url ? (
            <img
              src={course.thumbnail_url}
              alt={course.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen className="w-12 h-12 text-muted-foreground" />
            </div>
          )}
          
          {/* Overlay on hover */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="text-white flex items-center gap-2">
              <Play className="w-8 h-8" />
              <span className="font-medium">Preview Course</span>
            </div>
          </div>

          {/* Price badge */}
          <div className="absolute top-3 right-3">
            {isFree ? (
              <Badge className="bg-success text-success-foreground">Free</Badge>
            ) : (
              <Badge variant="secondary">${course.price}</Badge>
            )}
          </div>
        </div>

        <CardContent className="p-4 space-y-3">
          {/* Category */}
          {course.category && (
            <Badge variant="outline" className="text-xs">
              {course.category}
            </Badge>
          )}

          {/* Title */}
          <h3 className="font-semibold text-lg line-clamp-2 group-hover:text-primary transition-colors">
            {course.title}
          </h3>

          {/* Description */}
          <p className="text-sm text-muted-foreground line-clamp-2">
            {course.description || 'No description available'}
          </p>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2">
            {enrollmentCount !== undefined && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Users className="w-4 h-4" />
                <span>{enrollmentCount} students</span>
              </div>
            )}
            
            {showEnrollButton && (
              <div className="ml-auto">
                {isEnrolled ? (
                  <Badge variant="default" className="bg-success/10 text-success border-success/20">
                    Enrolled
                  </Badge>
                ) : (
                  <Button size="sm" variant="secondary">
                    View Course
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};
