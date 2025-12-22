import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Star, Loader2, User, Edit2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

interface Rating {
  id: string;
  course_id: string;
  student_id: string;
  rating: number;
  review: string | null;
  created_at: string;
  profile?: {
    full_name: string | null;
    avatar_url: string | null;
  };
}

interface CourseRatingProps {
  courseId: string;
  showForm?: boolean;
}

export const CourseRatingStars = ({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' | 'lg' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  };

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${sizeClasses[size]} ${
            star <= rating ? 'fill-warning text-warning' : 'text-muted-foreground/30'
          }`}
        />
      ))}
    </div>
  );
};

export const CourseRatingSummary = ({ courseId }: { courseId: string }) => {
  const [stats, setStats] = useState<{ average: number; count: number } | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      const { data } = await supabase
        .from('course_ratings')
        .select('rating')
        .eq('course_id', courseId);

      if (data && data.length > 0) {
        const sum = data.reduce((acc, r) => acc + r.rating, 0);
        setStats({
          average: Math.round((sum / data.length) * 10) / 10,
          count: data.length,
        });
      } else {
        setStats({ average: 0, count: 0 });
      }
    };

    fetchStats();
  }, [courseId]);

  if (!stats) return null;

  if (stats.count === 0) {
    return (
      <div className="flex items-center gap-1 text-muted-foreground text-sm">
        <Star className="w-4 h-4" />
        <span>No ratings yet</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <CourseRatingStars rating={Math.round(stats.average)} />
      <span className="font-medium">{stats.average}</span>
      <span className="text-muted-foreground text-sm">({stats.count} reviews)</span>
    </div>
  );
};

export const CourseRating = ({ courseId, showForm = true }: CourseRatingProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [userRating, setUserRating] = useState<Rating | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  // Form state
  const [selectedRating, setSelectedRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchRatings();
    if (user) checkEnrollment();
  }, [courseId, user]);

  const checkEnrollment = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from('enrollments')
      .select('id')
      .eq('course_id', courseId)
      .eq('student_id', user.id)
      .single();
    
    setIsEnrolled(!!data);
  };

  const fetchRatings = async () => {
    setIsLoading(true);

    const { data, error } = await supabase
      .from('course_ratings')
      .select('*')
      .eq('course_id', courseId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching ratings:', error);
      setIsLoading(false);
      return;
    }

    // Fetch profiles
    const userIds = [...new Set(data?.map(r => r.student_id) || [])];
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name, avatar_url')
        .in('user_id', userIds);

      const profilesMap = new Map(profiles?.map(p => [p.user_id, p]));
      
      const ratingsWithProfiles = data?.map(r => ({
        ...r,
        profile: profilesMap.get(r.student_id),
      })) || [];

      setRatings(ratingsWithProfiles);
      
      // Find user's rating
      if (user) {
        const userR = ratingsWithProfiles.find(r => r.student_id === user.id);
        if (userR) {
          setUserRating(userR);
          setSelectedRating(userR.rating);
          setReview(userR.review || '');
        }
      }
    } else {
      setRatings([]);
    }

    setIsLoading(false);
  };

  const submitRating = async () => {
    if (!user || selectedRating === 0) return;

    setIsSubmitting(true);

    try {
      if (userRating) {
        // Update existing rating
        const { error } = await supabase
          .from('course_ratings')
          .update({
            rating: selectedRating,
            review: review.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userRating.id);

        if (error) throw error;
        toast({ title: 'Success', description: 'Rating updated!' });
      } else {
        // Create new rating
        const { error } = await supabase
          .from('course_ratings')
          .insert({
            course_id: courseId,
            student_id: user.id,
            rating: selectedRating,
            review: review.trim() || null,
          });

        if (error) throw error;
        toast({ title: 'Success', description: 'Rating submitted!' });
      }

      setIsDialogOpen(false);
      fetchRatings();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit rating',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const stats = ratings.length > 0
    ? {
        average: Math.round((ratings.reduce((acc, r) => acc + r.rating, 0) / ratings.length) * 10) / 10,
        count: ratings.length,
      }
    : { average: 0, count: 0 };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Star className="w-5 h-5" />
            Course Reviews
          </CardTitle>
          {stats.count > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-3xl font-bold">{stats.average}</span>
              <div>
                <CourseRatingStars rating={Math.round(stats.average)} size="md" />
                <p className="text-sm text-muted-foreground">{stats.count} reviews</p>
              </div>
            </div>
          )}
        </div>
        
        {showForm && user && isEnrolled && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant={userRating ? 'outline' : 'default'} size="sm" className="gap-2">
                {userRating ? <Edit2 className="w-4 h-4" /> : <Star className="w-4 h-4" />}
                {userRating ? 'Edit Review' : 'Write Review'}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{userRating ? 'Update Your Review' : 'Rate This Course'}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSelectedRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          star <= (hoverRating || selectedRating)
                            ? 'fill-warning text-warning'
                            : 'text-muted-foreground/30'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <Textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Share your experience with this course (optional)..."
                  rows={4}
                />
                <Button
                  onClick={submitRating}
                  disabled={isSubmitting || selectedRating === 0}
                  className="w-full"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  {userRating ? 'Update Review' : 'Submit Review'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>
      
      <CardContent className="space-y-4">
        {ratings.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Star className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>No reviews yet. Be the first to rate this course!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {ratings.slice(0, 5).map((rating) => (
              <div key={rating.id} className="flex gap-3 p-4 bg-secondary/30 rounded-lg">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={rating.profile?.avatar_url || undefined} />
                  <AvatarFallback>
                    <User className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">
                      {rating.profile?.full_name || 'Anonymous'}
                    </span>
                    <CourseRatingStars rating={rating.rating} />
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(rating.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  {rating.review && (
                    <p className="text-sm text-foreground/80">{rating.review}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
