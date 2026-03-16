import axios from 'axios';
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types';

const API_BASE_URL = '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (data: LoginRequest): Promise<{ data: AuthResponse }> =>
    apiClient.post('/auth/login', data),
  
  register: (data: RegisterRequest): Promise<{ data: AuthResponse }> =>
    apiClient.post('/auth/register', data),
  
  getProfile: (): Promise<{ data: any }> =>
    apiClient.get('/auth/profile'),
};

export const coursesApi = {
  getAll: (params?: { search?: string; teacherId?: string; sortBy?: string }): Promise<{ data: any[] }> => {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.teacherId) queryParams.append('teacherId', params.teacherId);
    if (params?.sortBy) queryParams.append('sortBy', params.sortBy);
    const query = queryParams.toString();
    return apiClient.get(`/courses${query ? `?${query}` : ''}`);
  },
  
  getById: (id: string): Promise<{ data: any }> =>
    apiClient.get(`/courses/${id}`),
  
  create: (data: any): Promise<{ data: any }> =>
    apiClient.post('/courses', data),
  
  update: (id: string, data: any): Promise<{ data: any }> =>
    apiClient.patch(`/courses/${id}`, data),
  
  delete: (id: string): Promise<{ data: any }> =>
    apiClient.delete(`/courses/${id}`),
  
  enroll: (courseId: string): Promise<{ data: any }> =>
    apiClient.post(`/courses/${courseId}/enroll`),
  
  createModule: (courseId: string, data: any): Promise<{ data: any }> =>
    apiClient.post(`/courses/${courseId}/modules`, data),
  
  createLesson: (moduleId: string, data: any): Promise<{ data: any }> =>
    apiClient.post(`/courses/modules/${moduleId}/lessons`, data),
  
  getLesson: (lessonId: string): Promise<{ data: any }> =>
    apiClient.get(`/courses/lessons/${lessonId}`),
  
  completeLesson: (lessonId: string): Promise<{ data: any }> =>
    apiClient.post(`/courses/lessons/${lessonId}/complete`),
};

export const testsApi = {
  getById: (id: string): Promise<{ data: any }> =>
    apiClient.get(`/tests/${id}`),
  
  create: (lessonId: string, data: any): Promise<{ data: any }> =>
    apiClient.post(`/tests/lessons/${lessonId}`, data),
  
  publish: (id: string): Promise<{ data: any }> =>
    apiClient.patch(`/tests/${id}/publish`),
  
  createQuestion: (testId: string, data: any): Promise<{ data: any }> =>
    apiClient.post(`/tests/${testId}/questions`, data),
  
  start: (id: string): Promise<{ data: any }> =>
    apiClient.post(`/tests/${id}/start`),
  
  submit: (id: string, data: any): Promise<{ data: any }> =>
    apiClient.post(`/tests/${id}/submit`, data),
  
  getResults: (id: string): Promise<{ data: any }> =>
    apiClient.get(`/tests/${id}/results`),
  
  getAttemptResult: (attemptId: string): Promise<{ data: any }> =>
    apiClient.get(`/tests/attempts/${attemptId}`),
  
  getAIRecommendations: (attemptId: string): Promise<{ data: { recommendations: string } }> =>
    apiClient.get(`/tests/attempts/${attemptId}/recommendations`),
  
  getUserAttempts: (): Promise<{ data: any[] }> =>
    apiClient.get('/tests/my-attempts'),
};

export const chatApi = {
  sendMessage: (message: string): Promise<{ data: any }> =>
    apiClient.post('/chat/send', { message }),
  
  getHistory: (limit?: number): Promise<{ data: any[] }> =>
    apiClient.get(`/chat/history${limit ? `?limit=${limit}` : ''}`),
};

export const usersApi = {
  getProfile: (): Promise<{ data: any }> =>
    apiClient.get('/users/profile'),
  
  updateProfile: (data: { firstName?: string; lastName?: string; bio?: string }): Promise<{ data: any }> =>
    apiClient.patch('/users/profile', data),
  
  getEnrollments: (): Promise<{ data: any[] }> =>
    apiClient.get('/users/enrollments'),
  
  getTestAttempts: (): Promise<{ data: any[] }> =>
    apiClient.get('/users/test-attempts'),
  
  getCourseProgress: (courseId: string): Promise<{ data: any }> =>
    apiClient.get(`/users/courses/${courseId}/progress`),
  
  markLessonComplete: (lessonId: string): Promise<{ data: any }> =>
    apiClient.post(`/users/lessons/${lessonId}/complete`),
  
  // Публичные API для профилей преподавателей
  getTeachers: (): Promise<{ data: any[] }> =>
    apiClient.get('/users/teachers'),
  
  getTeacherProfile: (id: string): Promise<{ data: any }> =>
    apiClient.get(`/users/teachers/${id}`),
};

export const notificationsApi = {
  getAll: (limit?: number): Promise<{ data: any[] }> =>
    apiClient.get(`/notifications${limit ? `?limit=${limit}` : ''}`),
  
  getUnreadCount: (): Promise<{ data: number }> =>
    apiClient.get('/notifications/unread-count'),
  
  markAsRead: (id: string): Promise<{ data: any }> =>
    apiClient.patch(`/notifications/${id}/read`),
  
  markAllAsRead: (): Promise<{ data: any }> =>
    apiClient.patch('/notifications/read-all'),
};

export const analyticsApi = {
  getPlatformStats: (): Promise<{ data: any }> =>
    apiClient.get('/analytics/platform'),
  
  getTeacherStats: (): Promise<{ data: any }> =>
    apiClient.get('/analytics/teacher'),
  
  getCourseAnalytics: (courseId: string): Promise<{ data: any }> =>
    apiClient.get(`/analytics/courses/${courseId}`),
  
  getStudentStats: (): Promise<{ data: any }> =>
    apiClient.get('/analytics/student'),
};

export const adminApi = {
  getSystemStats: (): Promise<{ data: any }> =>
    apiClient.get('/admin/stats'),
  
  getAllUsers: (): Promise<{ data: any[] }> =>
    apiClient.get('/admin/users'),
  
  getAllCourses: (): Promise<{ data: any[] }> =>
    apiClient.get('/admin/courses'),
  
  updateUserRole: (userId: string, role: string): Promise<{ data: any }> =>
    apiClient.patch(`/admin/users/${userId}/role`, { role }),
  
  toggleUserStatus: (userId: string, isActive: boolean): Promise<{ data: any }> =>
    apiClient.patch(`/admin/users/${userId}/status`, { isActive }),
  
  deleteUser: (userId: string): Promise<{ data: any }> =>
    apiClient.delete(`/admin/users/${userId}`),
  
  toggleCoursePublish: (courseId: string, isPublished: boolean): Promise<{ data: any }> =>
    apiClient.patch(`/admin/courses/${courseId}/publish`, { isPublished }),
  
  deleteCourse: (courseId: string): Promise<{ data: any }> =>
    apiClient.delete(`/admin/courses/${courseId}`),
};

export default apiClient;