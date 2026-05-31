import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PlatformProvider, usePlatform } from './contexts/PlatformContext';
import { ThemeQueryProvider } from './contexts/ThemeQueryContext';
import { CookieConsentProvider } from './contexts/CookieConsentContext';
import ProtectedRoute from './components/ProtectedRoute';
import GuestRoute from './components/GuestRoute';
import Sidebar from './components/Sidebar';
import MobileTabBar from './components/MobileTabBar';
import ChatWidget from './components/ChatWidget';
import CookieConsentBanner from './components/CookieConsentBanner';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import PrivacyPage from './pages/PrivacyPage';
import PersonalDataConsentPage from './pages/PersonalDataConsentPage';
import DashboardPage from './pages/DashboardPage';
import CoursesPage from './pages/CoursesPage';
import CreateCoursePage from './pages/CreateCoursePage';
import CourseDetailsPage from './pages/CourseDetailsPage';
import CreateTestPage from './pages/CreateTestPage';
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
import './styles/lightThemeOverrides.css';

interface LessonContext {
  lessonTitle?: string;
  courseTitle?: string;
  lessonId?: string;
  courseId?: string;
}

function AppShell() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatContext, setChatContext] = useState<LessonContext | null>(null);
  const { isMobileApp } = usePlatform();
  const { isAuthenticated } = useAuth();

  const handleOpenChat = useCallback((e: Event) => {
    const detail = (e as CustomEvent).detail;
    if (detail?.lessonTitle) {
      setChatContext({
        lessonTitle: detail.lessonTitle,
        courseTitle: detail.courseTitle,
        lessonId: detail.lessonId,
        courseId: detail.courseId,
      });
    }
    setIsChatOpen(true);
  }, []);

  useEffect(() => {
    window.addEventListener('openChat', handleOpenChat);
    return () => window.removeEventListener('openChat', handleOpenChat);
  }, [handleOpenChat]);

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById('root');
    if (isMobileApp) {
      html.classList.add('tauri-mobile');
      body.classList.add('tauri-mobile');
      root?.classList.add('tauri-mobile');
    } else {
      html.classList.remove('tauri-mobile');
      body.classList.remove('tauri-mobile');
      root?.classList.remove('tauri-mobile');
    }
    return () => {
      html.classList.remove('tauri-mobile');
      body.classList.remove('tauri-mobile');
      root?.classList.remove('tauri-mobile');
    };
  }, [isMobileApp]);

  return (
    <Routes>
      {!isMobileApp && (
        <>
          <Route path="/embed/catalog" element={<EmbedCatalogPage />} />
          <Route path="/embed/course/:id" element={<EmbedCoursePage />} />
          <Route path="/embed/lesson/:id" element={<EmbedLessonPage />} />
          <Route path="/embed/test/:id" element={<EmbedTestPage />} />
        </>
      )}

      <Route path="*" element={
        <div className={`app ${isMobileApp ? 'app--mobile' : ''}`}>
          {!isMobileApp && <Sidebar />}
          <main className={`main-content ${isMobileApp ? (isAuthenticated ? 'main-content--mobile' : 'main-content--mobile-guest') : ''}`}>
            <Routes>
              <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
              <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/personal-data-consent" element={<PersonalDataConsentPage />} />
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/courses" element={<ProtectedRoute><CoursesPage /></ProtectedRoute>} />
              <Route path="/courses/:id" element={<ProtectedRoute><CourseDetailsPage /></ProtectedRoute>} />
              <Route path="/my-tests" element={<ProtectedRoute><MyTestsPage /></ProtectedRoute>} />
              <Route path="/lessons/:lessonId/create-test" element={<ProtectedRoute><CreateTestPage /></ProtectedRoute>} />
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
              {!isMobileApp && (
                <>
                  <Route path="/create-course" element={<ProtectedRoute><CreateCoursePage /></ProtectedRoute>} />
                  <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
                  <Route path="/integration" element={<ProtectedRoute><IntegrationPage /></ProtectedRoute>} />
                </>
              )}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
          {isMobileApp && isAuthenticated && <MobileTabBar />}
          {!isMobileApp && (
            <ChatWidget
              isOpen={isChatOpen}
              onToggle={() => { setIsChatOpen(!isChatOpen); if (isChatOpen) setChatContext(null); }}
              lessonContext={chatContext}
              onClearContext={() => setChatContext(null)}
            />
          )}
          <CookieConsentBanner />
        </div>
      } />
    </Routes>
  );
}

function App() {
  return (
    <PlatformProvider>
      <AuthProvider>
        <Router>
          <CookieConsentProvider>
            <ThemeQueryProvider>
              <div className="app-viewport">
                <AppShell />
              </div>
            </ThemeQueryProvider>
          </CookieConsentProvider>
        </Router>
      </AuthProvider>
    </PlatformProvider>
  );
}

export default App;
