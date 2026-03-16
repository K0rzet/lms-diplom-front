import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Layout } from './components/layout';
import { LoginPage, RegisterPage } from './pages/auth';
import { DashboardPage } from './pages/dashboard';
import { CoursesPage, CourseDetailPage, CreateCoursePage, MyCoursesPage } from './pages/courses';
import { TestPage, CreateTestPage } from './pages/tests';
import { ChatPage } from './pages/chat';
import { StatisticsPage } from './pages/statistics';
import { ProfilePage } from './pages/profile';
import { UsersPage, ModerationPage } from './pages/admin';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Публичные маршруты */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
          {/* Защищенные маршруты */}
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            
            {/* Курсы */}
            <Route path="courses" element={<CoursesPage />} />
            <Route path="course/:id" element={<CourseDetailPage />} />
            <Route path="course/create" element={<CreateCoursePage />} />
            <Route path="course/:id/edit" element={<CreateCoursePage />} />
            <Route path="my-courses" element={<MyCoursesPage />} />
            
            {/* Тесты */}
            <Route path="tests" element={<MyCoursesPage />} />
            <Route path="test/:id" element={<TestPage />} />
            <Route path="test/create" element={<CreateTestPage />} />
            
            {/* AI и чат */}
            <Route path="chat" element={<ChatPage />} />
            
            {/* Статистика */}
            <Route path="statistics" element={<StatisticsPage />} />
            
            {/* Профиль */}
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<ProfilePage />} />
            
            {/* Админка */}
            <Route path="users" element={<UsersPage />} />
            <Route path="students" element={<UsersPage />} />
            <Route path="moderation" element={<ModerationPage />} />
          </Route>
          
          {/* Редирект на логин для несуществующих маршрутов */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
