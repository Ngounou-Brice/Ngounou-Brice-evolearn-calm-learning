import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2, MessageSquare, Reply, Send, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

interface Comment {
  id: string;
  course_id: string;
  lesson_id: string | null;
  user_id: string;
  parent_id: string | null;
  message: string;
  created_at: string;
  profile?: {
    full_name: string | null;
    avatar_url: string | null;
  };
  user_role?: string;
  replies?: Comment[];
}

interface CourseCommentsProps {
  courseId: string;
  lessonId?: string;
}

export const CourseComments = ({ courseId, lessonId }: CourseCommentsProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchComments();
    
    // Subscribe to realtime updates
    const channel = supabase
      .channel('comments-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'comments',
          filter: `course_id=eq.${courseId}`,
        },
        () => {
          fetchComments();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [courseId, lessonId]);

  const fetchComments = async () => {
    setIsLoading(true);

    let query = supabase
      .from('comments')
      .select('*')
      .eq('course_id', courseId)
      .order('created_at', { ascending: false });

    if (lessonId) {
      query = query.eq('lesson_id', lessonId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching comments:', error);
      setIsLoading(false);
      return;
    }

    // Fetch profiles and roles for comment authors
    const userIds = [...new Set(data?.map(c => c.user_id) || [])];
    const [profilesResult, rolesResult] = await Promise.all([
      supabase.from('profiles').select('user_id, full_name, avatar_url').in('user_id', userIds),
      supabase.from('user_roles').select('user_id, role').in('user_id', userIds),
    ]);

    const profilesMap = new Map(profilesResult.data?.map(p => [p.user_id, p]));
    const rolesMap = new Map(rolesResult.data?.map(r => [r.user_id, r.role]));

    // Build comment tree
    const commentsWithProfiles = data?.map(c => ({
      ...c,
      profile: profilesMap.get(c.user_id),
      user_role: rolesMap.get(c.user_id),
    })) || [];

    // Organize into parent/child structure
    const parentComments = commentsWithProfiles.filter(c => !c.parent_id);
    const childComments = commentsWithProfiles.filter(c => c.parent_id);

    const organized = parentComments.map(parent => ({
      ...parent,
      replies: childComments.filter(child => child.parent_id === parent.id),
    }));

    setComments(organized);
    setIsLoading(false);
  };

  const submitComment = async (parentId?: string) => {
    if (!user) {
      toast({ title: 'Error', description: 'You must be logged in to comment', variant: 'destructive' });
      return;
    }

    const content = parentId ? replyContent : newComment;
    if (!content.trim()) return;

    setIsSubmitting(true);

    const { error } = await supabase.from('comments').insert({
      course_id: courseId,
      lesson_id: lessonId || null,
      user_id: user.id,
      parent_id: parentId || null,
      message: content.trim(),
    });

    if (error) {
      toast({ title: 'Error', description: 'Failed to post comment', variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Comment posted' });
      if (parentId) {
        setReplyContent('');
        setReplyTo(null);
      } else {
        setNewComment('');
      }
    }

    setIsSubmitting(false);
  };

  const getRoleBadge = (role?: string) => {
    if (role === 'teacher') {
      return <Badge variant="default" className="text-xs">Instructor</Badge>;
    }
    if (role === 'admin') {
      return <Badge variant="secondary" className="text-xs">Admin</Badge>;
    }
    return null;
  };

  const CommentItem = ({ comment, isReply = false }: { comment: Comment; isReply?: boolean }) => (
    <div className={`${isReply ? 'ml-12 mt-3' : ''}`}>
      <div className="flex gap-3">
        <Avatar className="w-8 h-8">
          <AvatarImage src={comment.profile?.avatar_url || undefined} />
          <AvatarFallback>
            <User className="w-4 h-4" />
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-sm">
              {comment.profile?.full_name || 'Anonymous'}
            </span>
            {getRoleBadge(comment.user_role)}
            <span className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
            </span>
          </div>
          <p className="text-sm text-foreground/90 mb-2">{comment.message}</p>
          {!isReply && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setReplyTo(replyTo === comment.id ? null : comment.id)}
              className="gap-1 h-7 px-2 text-muted-foreground"
            >
              <Reply className="w-3 h-3" />
              Reply
            </Button>
          )}

          {/* Reply form */}
          {replyTo === comment.id && (
            <div className="mt-3 flex gap-2">
              <Textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Write a reply..."
                rows={2}
                className="text-sm"
              />
              <div className="flex flex-col gap-1">
                <Button
                  size="sm"
                  onClick={() => submitComment(comment.id)}
                  disabled={isSubmitting || !replyContent.trim()}
                >
                  <Send className="w-3 h-3" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setReplyTo(null);
                    setReplyContent('');
                  }}
                >
                  ✕
                </Button>
              </div>
            </div>
          )}

          {/* Replies */}
          {comment.replies && comment.replies.length > 0 && (
            <div className="space-y-3 mt-3">
              {comment.replies.map(reply => (
                <CommentItem key={reply.id} comment={reply} isReply />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );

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
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          Discussion ({comments.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* New comment form */}
        <div className="flex gap-3">
          <Avatar className="w-8 h-8">
            <AvatarFallback>
              <User className="w-4 h-4" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Ask a question or share your thoughts..."
              rows={3}
            />
            <Button
              onClick={() => submitComment()}
              disabled={isSubmitting || !newComment.trim()}
              className="gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Post Comment
            </Button>
          </div>
        </div>

        <hr />

        {/* Comments list */}
        {comments.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-50" />
            <p>No comments yet. Be the first to ask a question!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {comments.map(comment => (
              <CommentItem key={comment.id} comment={comment} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
