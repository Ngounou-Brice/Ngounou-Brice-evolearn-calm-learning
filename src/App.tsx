import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import StudentDashboard from "./pages/StudentDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ProfileSettings from "./pages/ProfileSettings";
import CoursePreview from "./pages/CoursePreview";
import CourseLearning from "./pages/CourseLearning";
import CourseCatalog from "./pages/CourseCatalog";
import PaymentSuccess from "./pages/PaymentSuccess";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          
          {/* Course Routes */}
          <Route path="/courses" element={<CourseCatalog />} />
          <Route path="/course/:courseId" element={<CoursePreview />} />
          <Route path="/course/:courseId/learn" element={<CourseLearning />} />
          <Route path="/payment-success" element={<PaymentSuccess />} />
          
          {/* Student Routes */}
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/courses" element={<StudentDashboard />} />
          <Route path="/student/assignments" element={<StudentDashboard />} />
          <Route path="/student/grades" element={<StudentDashboard />} />
          <Route path="/student/notifications" element={<StudentDashboard />} />
          
          {/* Teacher Routes */}
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/courses" element={<TeacherDashboard />} />
          <Route path="/teacher/lessons" element={<TeacherDashboard />} />
          <Route path="/teacher/assignments" element={<TeacherDashboard />} />
          <Route path="/teacher/grading" element={<TeacherDashboard />} />
          <Route path="/teacher/students" element={<TeacherDashboard />} />
          
          {/* Admin Routes */}
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminDashboard />} />
          <Route path="/admin/courses" element={<AdminDashboard />} />
          <Route path="/admin/analytics" element={<AdminDashboard />} />
          <Route path="/admin/roles" element={<AdminDashboard />} />
          <Route path="/admin/settings" element={<AdminDashboard />} />
          
          {/* Profile */}
          <Route path="/profile" element={<ProfileSettings />} />
          
          {/* Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
