import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import ChatWidget from './components/ChatWidget';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import CoursesPage from './pages/CoursesPage';
import CreateCoursePage from './pages/CreateCoursePage';
import CourseDetailsPage from './pages/CourseDetailsPage';
import EditCoursePage from './pages/EditCoursePage';
import CreateModulePage from './pages/CreateModulePage';
import CreateLessonPage from './pages/CreateLessonPage';
import CreateTestPage from './pages/CreateTestPage';
import TestQuestionsPage from './pages/TestQuestionsPage';
import LessonViewPage from './pages/LessonViewPage';
import TestTakePage from './pages/TestTakePage';
import TestResultPage from './pages/TestResultPage';
import EmbedDemoPage from './pages/EmbedDemoPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ProfilePage from './pages/ProfilePage';
import AdminPage from './pages/AdminPage';
import './App.css';

function App() {
  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <AuthProvider>
      <Router>
        <div className="app">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/courses"
                element={
                  <ProtectedRoute>
                    <CoursesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/create-course"
                element={
                  <ProtectedRoute>
                    <CreateCoursePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/courses/:id"
                element={
                  <ProtectedRoute>
                    <CourseDetailsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/courses/:id/edit"
                element={
                  <ProtectedRoute>
                    <EditCoursePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/courses/:id/modules/create"
                element={
                  <ProtectedRoute>
                    <CreateModulePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/modules/:moduleId/lessons/create"
                element={
                  <ProtectedRoute>
                    <CreateLessonPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lessons/:lessonId/test/create"
                element={
                  <ProtectedRoute>
                    <CreateTestPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tests/create"
                element={
                  <ProtectedRoute>
                    <CreateTestPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tests/:testId/questions"
                element={
                  <ProtectedRoute>
                    <TestQuestionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lessons/:lessonId"
                element={
                  <ProtectedRoute>
                    <LessonViewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tests/:testId/take"
                element={
                  <ProtectedRoute>
                    <TestTakePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/embed-demo"
                element={
                  <ProtectedRoute>
                    <EmbedDemoPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/analytics"
                element={
                  <ProtectedRoute>
                    <AnalyticsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tests/:attemptId/results"
                element={
                  <ProtectedRoute>
                    <TestResultPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
          <ChatWidget
            isOpen={isChatOpen}
            onToggle={() => setIsChatOpen(!isChatOpen)}
          />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
