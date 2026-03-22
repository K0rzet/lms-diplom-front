import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import GuestRoute from './components/GuestRoute';
import Sidebar from './components/Sidebar';
import ChatWidget from './components/ChatWidget';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import CoursesPage from './pages/CoursesPage';
import CreateCoursePage from './pages/CreateCoursePage';
import CourseDetailsPage from './pages/CourseDetailsPage';
import TestQuestionsPage from './pages/TestQuestionsPage';
import LessonViewPage from './pages/LessonViewPage';
import TestTakePage from './pages/TestTakePage';
import TestResultPage from './pages/TestResultPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import AssignmentViewPage from './pages/AssignmentViewPage';
import InvitationPage from './pages/InvitationPage';
import GroupsPage from './pages/GroupsPage';
import GroupDetailsPage from './pages/GroupDetailsPage';
import IntegrationPage from './pages/IntegrationPage';
import MyTestsPage from './pages/MyTestsPage';
import TestStatisticsPage from './pages/TestStatisticsPage';
import EmbedCoursePage from './pages/embed/EmbedCoursePage';
import EmbedLessonPage from './pages/embed/EmbedLessonPage';
import EmbedTestPage from './pages/embed/EmbedTestPage';
import EmbedCatalogPage from './pages/embed/EmbedCatalogPage';
import './App.css';

interface LessonContext {
  lessonTitle?: string;
  courseTitle?: string;
}

function App() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatContext, setChatContext] = useState<LessonContext | null>(null);

  const handleOpenChat = useCallback((e: Event) => {
    const detail = (e as CustomEvent).detail;
    if (detail?.lessonTitle) {
      setChatContext({ lessonTitle: detail.lessonTitle, courseTitle: detail.courseTitle });
    }
    setIsChatOpen(true);
  }, []);

  useEffect(() => {
    window.addEventListener('openChat', handleOpenChat);
    return () => window.removeEventListener('openChat', handleOpenChat);
  }, [handleOpenChat]);

  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Embed-страницы — без Navbar / ChatWidget */}
          <Route path="/embed/catalog" element={<EmbedCatalogPage />} />
          <Route path="/embed/course/:id" element={<EmbedCoursePage />} />
          <Route path="/embed/lesson/:id" element={<EmbedLessonPage />} />
          <Route path="/embed/test/:id" element={<EmbedTestPage />} />

          {/* Основное приложение */}
          <Route path="*" element={
            <div className="app">
              <Sidebar />
              <main className="main-content">
                <Routes>
                  <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
                  <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
                  <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                  <Route path="/courses" element={<ProtectedRoute><CoursesPage /></ProtectedRoute>} />
                  <Route path="/create-course" element={<ProtectedRoute><CreateCoursePage /></ProtectedRoute>} />
                  <Route path="/courses/:id" element={<ProtectedRoute><CourseDetailsPage /></ProtectedRoute>} />
                  <Route path="/my-tests" element={<ProtectedRoute><MyTestsPage /></ProtectedRoute>} />
                  <Route path="/tests/:testId/questions" element={<ProtectedRoute><TestQuestionsPage /></ProtectedRoute>} />
                  <Route path="/tests/:testId/statistics" element={<ProtectedRoute><TestStatisticsPage /></ProtectedRoute>} />
                  <Route path="/lessons/:lessonId" element={<ProtectedRoute><LessonViewPage /></ProtectedRoute>} />
                  <Route path="/tests/:testId/take" element={<ProtectedRoute><TestTakePage /></ProtectedRoute>} />
                  <Route path="/tests/:attemptId/results" element={<ProtectedRoute><TestResultPage /></ProtectedRoute>} />
                  <Route path="/assignments/:assignmentId" element={<ProtectedRoute><AssignmentViewPage /></ProtectedRoute>} />
                  <Route path="/invitations/:token" element={<ProtectedRoute><InvitationPage /></ProtectedRoute>} />
                  <Route path="/groups" element={<ProtectedRoute><GroupsPage /></ProtectedRoute>} />
                  <Route path="/groups/:id" element={<ProtectedRoute><GroupDetailsPage /></ProtectedRoute>} />
                  <Route path="/analytics" element={<ProtectedRoute><AnalyticsPage /></ProtectedRoute>} />
                  <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                  <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
                  <Route path="/integration" element={<ProtectedRoute><IntegrationPage /></ProtectedRoute>} />
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </main>
              <ChatWidget
                isOpen={isChatOpen}
                onToggle={() => { setIsChatOpen(!isChatOpen); if (isChatOpen) setChatContext(null); }}
                lessonContext={chatContext}
                onClearContext={() => setChatContext(null)}
              />
            </div>
          } />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
