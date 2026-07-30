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
import AdaptiveLearning from "./pages/AdaptiveLearning";
import StudyGroups from "./pages/StudyGroups";
import Coach from "./pages/Coach";
import SpacedRepetition from "./pages/SpacedRepetition";
import MockExams from "./pages/MockExams";
import KnowledgeMap from "./pages/KnowledgeMap";
import Certificates from "./pages/Certificates";
import Notifications from "./pages/Notifications";
import MentorSessions from "./pages/MentorSessions";
import LearningInsights from "./pages/LearningInsights";
import ParentIntelligence from "./pages/ParentIntelligence";
import SpecialistInsights from "./pages/SpecialistInsights";
import AdminOutcomes from "./pages/AdminOutcomes";
import NotificationPreferences from "./pages/NotificationPreferences";
import EnterpriseAdmin from "./pages/EnterpriseAdmin";
import TenantAdmin from "./pages/TenantAdmin";
import TranslationManager from "./pages/TranslationManager";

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
          <Route path="/adaptive-learning" element={<AdaptiveLearning />} />
          <Route path="/study-groups" element={<StudyGroups />} />
          <Route path="/coach" element={<Coach />} />
          <Route path="/spaced-repetition" element={<SpacedRepetition />} />
          <Route path="/mock-exams" element={<MockExams />} />
          <Route path="/knowledge-map" element={<KnowledgeMap />} />
          <Route path="/certificates" element={<Certificates />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/mentor-sessions" element={<MentorSessions />} />
          <Route path="/learning-insights" element={<LearningInsights />} />
          <Route path="/parent-intelligence" element={<ParentIntelligence />} />
          <Route path="/specialist-insights" element={<SpecialistInsights />} />
          <Route path="/admin-outcomes" element={<AdminOutcomes />} />
          <Route path="/notification-preferences" element={<NotificationPreferences />} />
          <Route path="/enterprise-admin" element={<EnterpriseAdmin />} />
          <Route path="/tenant-admin" element={<TenantAdmin />} />
          <Route path="/translation-manager" element={<TranslationManager />} />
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
