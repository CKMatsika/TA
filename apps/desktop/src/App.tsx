import { Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Sidebar from "./components/Sidebar";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Notebook from "./pages/Notebook";
import Lessons from "./pages/Lessons";
import ContentStudio from "./pages/ContentStudio";
import AITutor from "./pages/AITutor";
import Practice from "./pages/Practice";
import Writing from "./pages/Writing";
import Revision from "./pages/Revision";
import HomeworkHelp from "./pages/HomeworkHelp";
import StudentResources from "./pages/StudentResources";
import StudentDashboard from "./pages/StudentDashboard";
import ParentPortal from "./pages/ParentPortal";
import StudentPortal from "./pages/StudentPortal";
import SubjectSpecialist from "./pages/SubjectSpecialist";
import AdminAIControl from "./pages/AdminAIControl";

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) return <div style={{ display: "grid", placeItems: "center", height: "100vh" }}><p>Loading...</p></div>;
  if (!user) return <Login />;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/notebook" element={<Notebook />} />
          <Route path="/lessons" element={<Lessons />} />
          <Route path="/studio" element={<ContentStudio />} />
          <Route path="/studio/review" element={<ContentStudio />} />
          <Route path="/tutor" element={<AITutor />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/writing" element={<Writing />} />
          <Route path="/revision" element={<Revision />} />
          <Route path="/homework" element={<HomeworkHelp />} />
          <Route path="/resources" element={<StudentResources />} />
          <Route path="/dashboard" element={<StudentDashboard studentId="student-demo" />} />
          <Route path="/parent" element={<ParentPortal />} />
          <Route path="/student-portal" element={<StudentPortal />} />
          <Route path="/specialist" element={<SubjectSpecialist />} />
          <Route path="/admin/ai" element={<AdminAIControl />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
