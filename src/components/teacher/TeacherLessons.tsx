import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Video, FileText, Type, Trash2, Edit, GripVertical, Upload, X, Eye } from "lucide-react";
import { toast } from "sonner";
import { Tables } from "@/integrations/supabase/types";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

type Lesson = Tables<"lessons">;
type Course = Tables<"courses">;

interface SortableLessonCardProps {
  lesson: Lesson;
  index: number;
  getContentIcons: (lesson: Lesson) => React.ReactNode[];
  onPreview: (lesson: Lesson) => void;
  onEdit: (lesson: Lesson) => void;
  onDelete: (lessonId: string) => void;
}

const SortableLessonCard = ({ lesson, index, getContentIcons, onPreview, onEdit, onDelete }: SortableLessonCardProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: lesson.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={`hover:border-primary/30 transition-colors ${isDragging ? 'shadow-lg' : ''}`}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <div
            className="flex items-center gap-2 text-muted-foreground cursor-grab active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="w-4 h-4" />
            <span className="text-sm font-medium w-6">{index + 1}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-medium truncate">{lesson.title}</h4>
            {lesson.content && (
              <p className="text-sm text-muted-foreground truncate">{lesson.content.substring(0, 100)}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {getContentIcons(lesson)}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" onClick={() => onPreview(lesson)} title="Preview">
              <Eye className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={() => onEdit(lesson)}>
              <Edit className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={() => onDelete(lesson.id)} className="text-destructive hover:text-destructive">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const TeacherLessons = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    content: "",
    video_url: "",
    pdf_url: "",
  });
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    if (user) fetchCourses();
  }, [user]);

  useEffect(() => {
    if (selectedCourse) fetchLessons();
  }, [selectedCourse]);

  const fetchCourses = async () => {
    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .eq("teacher_id", user!.id)
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to fetch courses");
      return;
    }
    setCourses(data || []);
    if (data && data.length > 0 && !selectedCourse) {
      setSelectedCourse(data[0].id);
    }
    setIsLoading(false);
  };

  const fetchLessons = async () => {
    const { data, error } = await supabase
      .from("lessons")
      .select("*")
      .eq("course_id", selectedCourse)
      .order("order_index", { ascending: true });

    if (error) {
      toast.error("Failed to fetch lessons");
      return;
    }
    setLessons(data || []);
  };

  // File validation constants
  const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];
  const ALLOWED_PDF_TYPES = ['application/pdf'];
  const MAX_VIDEO_SIZE = 500 * 1024 * 1024; // 500MB
  const MAX_PDF_SIZE = 50 * 1024 * 1024; // 50MB

  const validateFile = (file: File, type: "video" | "pdf"): string | null => {
    const allowedTypes = type === "video" ? ALLOWED_VIDEO_TYPES : ALLOWED_PDF_TYPES;
    const maxSize = type === "video" ? MAX_VIDEO_SIZE : MAX_PDF_SIZE;
    const maxSizeLabel = type === "video" ? "500MB" : "50MB";

    // Validate MIME type
    if (!allowedTypes.includes(file.type)) {
      return `Invalid file type. Allowed types: ${type === "video" ? "MP4, WebM, OGG" : "PDF"}`;
    }

    // Validate file size
    if (file.size > maxSize) {
      return `File too large. Maximum size: ${maxSizeLabel}`;
    }

    // Validate file extension matches MIME type
    const ext = file.name.split(".").pop()?.toLowerCase();
    const validExtensions = type === "video" ? ['mp4', 'webm', 'ogg', 'mov'] : ['pdf'];
    if (!ext || !validExtensions.includes(ext)) {
      return `Invalid file extension. Allowed: ${validExtensions.join(", ")}`;
    }

    return null; // Valid
  };

  const uploadFile = async (file: File, type: "video" | "pdf"): Promise<string | null> => {
    // Validate file before upload
    const validationError = validateFile(file, type);
    if (validationError) {
      toast.error(validationError);
      return null;
    }

    const fileExt = file.name.split(".").pop()?.toLowerCase();
    const fileName = `${selectedCourse}/${Date.now()}-${type}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("lesson-content")
      .upload(fileName, file);

    if (uploadError) {
      toast.error(`Failed to upload ${type}`);
      return null;
    }

    const { data } = supabase.storage.from("lesson-content").getPublicUrl(fileName);
    return data.publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse || !formData.title.trim()) {
      toast.error("Please fill in required fields");
      return;
    }

    setUploading(true);
    let videoUrl = formData.video_url;
    let pdfUrl = formData.pdf_url;

    if (videoFile) {
      const url = await uploadFile(videoFile, "video");
      if (url) videoUrl = url;
    }
    if (pdfFile) {
      const url = await uploadFile(pdfFile, "pdf");
      if (url) pdfUrl = url;
    }

    if (editingLesson) {
      const { error } = await supabase
        .from("lessons")
        .update({
          title: formData.title,
          content: formData.content,
          video_url: videoUrl || null,
          pdf_url: pdfUrl || null,
        })
        .eq("id", editingLesson.id);

      if (error) {
        toast.error("Failed to update lesson");
        setUploading(false);
        return;
      }
      toast.success("Lesson updated successfully");
    } else {
      const newOrderIndex = lessons.length;
      const { error } = await supabase.from("lessons").insert({
        course_id: selectedCourse,
        title: formData.title,
        content: formData.content,
        video_url: videoUrl || null,
        pdf_url: pdfUrl || null,
        order_index: newOrderIndex,
      });

      if (error) {
        toast.error("Failed to create lesson");
        setUploading(false);
        return;
      }
      toast.success("Lesson created successfully");
    }

    setUploading(false);
    resetForm();
    fetchLessons();
  };

  const handleDelete = async (lessonId: string) => {
    const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
    if (error) {
      toast.error("Failed to delete lesson");
      return;
    }
    toast.success("Lesson deleted");
    fetchLessons();
  };

  const handleEdit = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setFormData({
      title: lesson.title,
      content: lesson.content || "",
      video_url: lesson.video_url || "",
      pdf_url: lesson.pdf_url || "",
    });
    setVideoFile(null);
    setPdfFile(null);
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({ title: "", content: "", video_url: "", pdf_url: "" });
    setVideoFile(null);
    setPdfFile(null);
    setEditingLesson(null);
    setIsDialogOpen(false);
  };

  const getContentIcons = (lesson: Lesson) => {
    const icons = [];
    if (lesson.content) icons.push(<Type key="text" className="w-4 h-4 text-muted-foreground" />);
    if (lesson.video_url) icons.push(<Video key="video" className="w-4 h-4 text-primary" />);
    if (lesson.pdf_url) icons.push(<FileText key="pdf" className="w-4 h-4 text-destructive" />);
    return icons;
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = lessons.findIndex((lesson) => lesson.id === active.id);
      const newIndex = lessons.findIndex((lesson) => lesson.id === over.id);

      const newLessons = arrayMove(lessons, oldIndex, newIndex);
      setLessons(newLessons);

      // Update order_index in database
      const updates = newLessons.map((lesson, index) => ({
        id: lesson.id,
        order_index: index,
      }));

      for (const update of updates) {
        await supabase
          .from("lessons")
          .update({ order_index: update.order_index })
          .eq("id", update.id);
      }

      toast.success("Lesson order updated");
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center p-8"><div className="animate-pulse text-muted-foreground">Loading...</div></div>;
  }

  if (courses.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Courses Yet</h3>
          <p className="text-muted-foreground">Create a course first to add lessons.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex items-center gap-4">
          <Label htmlFor="course-select" className="text-sm font-medium whitespace-nowrap">
            Select Course:
          </Label>
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger className="w-64">
              <SelectValue placeholder="Select a course" />
            </SelectTrigger>
            <SelectContent>
              {courses.map((course) => (
                <SelectItem key={course.id} value={course.id}>
                  {course.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) resetForm(); else setIsDialogOpen(true); }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Lesson
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingLesson ? "Edit Lesson" : "Create New Lesson"}</DialogTitle>
              <DialogDescription>
                Add content including text, video, or PDF materials.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="title">Lesson Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Enter lesson title"
                  required
                />
              </div>

              <div>
                <Label htmlFor="content">Text Content</Label>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Enter lesson content..."
                  rows={6}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Video</Label>
                  <div className="space-y-2">
                    <Input
                      type="url"
                      placeholder="Video URL (YouTube, Vimeo, etc.)"
                      value={formData.video_url}
                      onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
                    />
                    <div className="text-xs text-muted-foreground">Or upload a video file:</div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="file"
                        accept="video/*"
                        onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                        className="text-sm"
                      />
                      {videoFile && (
                        <Button type="button" variant="ghost" size="icon-sm" onClick={() => setVideoFile(null)}>
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>PDF Document</Label>
                  <div className="space-y-2">
                    <Input
                      type="url"
                      placeholder="PDF URL"
                      value={formData.pdf_url}
                      onChange={(e) => setFormData({ ...formData, pdf_url: e.target.value })}
                    />
                    <div className="text-xs text-muted-foreground">Or upload a PDF file:</div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                        className="text-sm"
                      />
                      {pdfFile && (
                        <Button type="button" variant="ghost" size="icon-sm" onClick={() => setPdfFile(null)}>
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
                <Button type="submit" disabled={uploading}>
                  {uploading ? (
                    <span className="flex items-center gap-2">
                      <Upload className="w-4 h-4 animate-pulse" />
                      Uploading...
                    </span>
                  ) : editingLesson ? (
                    "Update Lesson"
                  ) : (
                    "Create Lesson"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {lessons.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent>
            <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Lessons Yet</h3>
            <p className="text-muted-foreground mb-4">Start creating lessons for this course.</p>
            <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Create First Lesson
            </Button>
          </CardContent>
        </Card>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={lessons.map(l => l.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {lessons.map((lesson, index) => (
                <SortableLessonCard
                  key={lesson.id}
                  lesson={lesson}
                  index={index}
                  getContentIcons={getContentIcons}
                  onPreview={setPreviewLesson}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Lesson Preview Modal */}
      <Dialog open={!!previewLesson} onOpenChange={(open) => !open && setPreviewLesson(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-primary" />
              Student Preview: {previewLesson?.title}
            </DialogTitle>
            <DialogDescription>
              This is how students will see this lesson.
            </DialogDescription>
          </DialogHeader>
          
          {previewLesson && (
            <div className="space-y-6 pt-4">
              {/* Video Section */}
              {previewLesson.video_url && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium flex items-center gap-2">
                    <Video className="w-4 h-4 text-primary" />
                    Video Lesson
                  </h3>
                  <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                    {previewLesson.video_url.includes("youtube.com") || previewLesson.video_url.includes("youtu.be") ? (
                      <iframe
                        className="w-full h-full"
                        src={previewLesson.video_url.replace("watch?v=", "embed/").replace("youtu.be/", "youtube.com/embed/")}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : previewLesson.video_url.includes("vimeo.com") ? (
                      <iframe
                        className="w-full h-full"
                        src={previewLesson.video_url.replace("vimeo.com", "player.vimeo.com/video")}
                        allow="autoplay; fullscreen; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <video controls className="w-full h-full" src={previewLesson.video_url}>
                        Your browser does not support the video tag.
                      </video>
                    )}
                  </div>
                </div>
              )}

              {/* Text Content Section */}
              {previewLesson.content && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium flex items-center gap-2">
                    <Type className="w-4 h-4 text-muted-foreground" />
                    Lesson Content
                  </h3>
                  <div className="prose prose-sm dark:prose-invert max-w-none bg-muted/30 rounded-lg p-4 whitespace-pre-wrap">
                    {previewLesson.content}
                  </div>
                </div>
              )}

              {/* PDF Section */}
              {previewLesson.pdf_url && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium flex items-center gap-2">
                    <FileText className="w-4 h-4 text-destructive" />
                    PDF Document
                  </h3>
                  <div className="border rounded-lg overflow-hidden">
                    <iframe
                      className="w-full h-[500px]"
                      src={previewLesson.pdf_url}
                      title="PDF Document"
                    />
                    <div className="p-3 bg-muted/30 border-t">
                      <Button asChild variant="outline" size="sm" className="gap-2">
                        <a href={previewLesson.pdf_url} target="_blank" rel="noopener noreferrer">
                          <FileText className="w-4 h-4" />
                          Open PDF in New Tab
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* No Content Message */}
              {!previewLesson.video_url && !previewLesson.content && !previewLesson.pdf_url && (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>This lesson has no content yet.</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
