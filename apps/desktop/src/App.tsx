import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Notebook from "./pages/Notebook";
import Lessons from "./pages/Lessons";
import ContentStudio from "./pages/ContentStudio";
import StudentResources from "./pages/StudentResources";

export default function App() {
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
          <Route path="/resources" element={<StudentResources />} />
        </Routes>
      </main>
    </div>
  );
}
