import axios from 'axios';
import type { AuthResponse, LoginRequest, RegisterRequest, User, Course, TestAttempt, ChatMessage, Assignment, AssignmentSubmission, TestAttemptSummary } from '../types';

const API_BASE_URL = '/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export const authApi = {
  login: (data: LoginRequest) =>
    apiClient.post<AuthResponse>('/auth/login', data),
  register: (data: RegisterRequest) =>
    apiClient.post<AuthResponse>('/auth/register', data),
  getProfile: () =>
    apiClient.get<User>('/auth/profile'),
};

export const coursesApi = {
  getAll: (params?: { search?: string; teacherId?: string; sortBy?: string; status?: string }) => {
    const qp = new URLSearchParams();
    if (params?.search) qp.append('search', params.search);
    if (params?.teacherId) qp.append('teacherId', params.teacherId);
    if (params?.sortBy) qp.append('sortBy', params.sortBy);
    if (params?.status) qp.append('status', params.status);
    const q = qp.toString();
    return apiClient.get<Course[]>(`/courses${q ? `?${q}` : ''}`);
  },
  getById: (id: string) =>
    apiClient.get<Course>(`/courses/${id}`),
  create: (data: { title: string; description?: string }) =>
    apiClient.post<Course>('/courses', data),
  update: (id: string, data: { title?: string; description?: string }) =>
    apiClient.patch<Course>(`/courses/${id}`, data),
  updateStatus: (id: string, status: string) =>
    apiClient.patch<Course>(`/courses/${id}/status`, { status }),
  delete: (id: string) =>
    apiClient.delete(`/courses/${id}`),
  enroll: (courseId: string) =>
    apiClient.post(`/courses/${courseId}/enroll`),

  createModule: (courseId: string, data: { title: string; description?: string; order: number }) =>
    apiClient.post(`/courses/${courseId}/modules`, data),
  updateModule: (moduleId: string, data: { title?: string; description?: string; order?: number }) =>
    apiClient.patch(`/courses/modules/${moduleId}`, data),
  deleteModule: (moduleId: string) =>
    apiClient.delete(`/courses/modules/${moduleId}`),

  createLesson: (moduleId: string, data: { title: string; content?: string; order: number }) =>
    apiClient.post(`/courses/modules/${moduleId}/lessons`, data),
  updateLesson: (lessonId: string, data: { title?: string; content?: string; order?: number }) =>
    apiClient.patch(`/courses/lessons/${lessonId}`, data),
  deleteLesson: (lessonId: string) =>
    apiClient.delete(`/courses/lessons/${lessonId}`),

  getLesson: (lessonId: string) =>
    apiClient.get(`/courses/lessons/${lessonId}`),
  completeLesson: (lessonId: string) =>
    apiClient.post(`/courses/lessons/${lessonId}/complete`),
};

export const testsApi = {
  getById: (id: string) =>
    apiClient.get(`/tests/${id}`),
  create: (lessonId: string, data: { title: string; description?: string; maxAttempts?: number | null }) =>
    apiClient.post(`/tests/lessons/${lessonId}`, data),
  update: (id: string, data: { title?: string; description?: string; maxAttempts?: number | null }) =>
    apiClient.patch(`/tests/${id}`, data),
  publish: (id: string) =>
    apiClient.patch(`/tests/${id}/publish`),
  getMyAttempts: (testId: string) =>
    apiClient.get<TestAttemptSummary[]>(`/tests/${testId}/my-attempts`),
  createQuestion: (testId: string, data: { text: string; type: string; options: string[]; correctAnswer: string; explanation?: string }) =>
    apiClient.post(`/tests/${testId}/questions`, data),
  generateQuestions: (lessonId: string, count: number = 5) =>
    apiClient.post(`/tests/lessons/${lessonId}/generate-questions`, { count }),
  start: (id: string) =>
    apiClient.post<TestAttempt>(`/tests/${id}/start`),
  submit: (id: string, data: { answers: { questionId: string; answer: string }[] }) =>
    apiClient.post<TestAttempt>(`/tests/${id}/submit`, data),
  getResults: (id: string) =>
    apiClient.get(`/tests/${id}/results`),
  getAttemptResult: (attemptId: string) =>
    apiClient.get(`/tests/attempts/${attemptId}`),
  getAIRecommendations: (attemptId: string) =>
    apiClient.get<{ recommendations: string }>(`/tests/attempts/${attemptId}/recommendations`),
  getUserAttempts: () =>
    apiClient.get<TestAttempt[]>('/tests/my-attempts'),
  uploadAnswerFile: (answerId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post(`/tests/answers/${answerId}/files`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

export const chatApi = {
  sendMessage: (message: string, context?: { lessonTitle?: string; courseTitle?: string }) =>
    apiClient.post<{ userMessage: ChatMessage; aiMessage: ChatMessage }>('/chat/send', { message, ...context }),
  getHistory: (limit?: number) =>
    apiClient.get<ChatMessage[]>(`/chat/history${limit ? `?limit=${limit}` : ''}`),
};

export const usersApi = {
  getProfile: () =>
    apiClient.get<User>('/users/profile'),
  updateProfile: (data: { firstName?: string; lastName?: string; bio?: string }) =>
    apiClient.patch('/users/profile', data),
  getEnrollments: () =>
    apiClient.get('/users/enrollments'),
  getTestAttempts: () =>
    apiClient.get<TestAttempt[]>('/users/test-attempts'),
  getCourseProgress: (courseId: string) =>
    apiClient.get(`/users/courses/${courseId}/progress`),
  markLessonComplete: (lessonId: string) =>
    apiClient.post(`/users/lessons/${lessonId}/complete`),
  getTeachers: () =>
    apiClient.get('/users/teachers'),
};

export const notificationsApi = {
  getAll: (limit?: number) =>
    apiClient.get(`/notifications${limit ? `?limit=${limit}` : ''}`),
  getUnreadCount: () =>
    apiClient.get<number>('/notifications/unread-count'),
  markAsRead: (id: string) =>
    apiClient.patch(`/notifications/${id}/read`),
  markAllAsRead: () =>
    apiClient.patch('/notifications/read-all'),
};

export const analyticsApi = {
  getPlatformStats: () =>
    apiClient.get('/analytics/platform'),
  getTeacherStats: () =>
    apiClient.get('/analytics/teacher'),
  getCourseAnalytics: (courseId: string) =>
    apiClient.get(`/analytics/courses/${courseId}`),
  getStudentStats: () =>
    apiClient.get('/analytics/student'),
};

export const adminApi = {
  getSystemStats: () =>
    apiClient.get('/admin/stats'),
  getAllUsers: () =>
    apiClient.get('/admin/users'),
  getAllCourses: () =>
    apiClient.get('/admin/courses'),
  updateUserRole: (userId: string, role: string) =>
    apiClient.patch(`/admin/users/${userId}/role`, { role }),
  toggleUserStatus: (userId: string, isActive: boolean) =>
    apiClient.patch(`/admin/users/${userId}/status`, { isActive }),
  deleteUser: (userId: string) =>
    apiClient.delete(`/admin/users/${userId}`),
  toggleCoursePublish: (courseId: string, isPublished: boolean) =>
    apiClient.patch(`/admin/courses/${courseId}/publish`, { isPublished }),
  deleteCourse: (courseId: string) =>
    apiClient.delete(`/admin/courses/${courseId}`),
};

export const uploadsApi = {
  uploadImage: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post<{ url: string; filename: string; originalName: string; mimeType: string; size: number }>('/uploads/image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadVideo: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post<{ url: string; filename: string; originalName: string; mimeType: string; size: number }>('/uploads/video', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadDocument: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post<{ url: string; filename: string; originalName: string; mimeType: string; size: number }>('/uploads/document', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  attachToLesson: (lessonId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post(`/uploads/lessons/${lessonId}/attach`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getAttachments: (lessonId: string) =>
    apiClient.get(`/uploads/lessons/${lessonId}/attachments`),
  deleteAttachment: (id: string) =>
    apiClient.delete(`/uploads/attachments/${id}`),
};

export const assignmentsApi = {
  create: (moduleId: string, data: { title: string; description?: string; responseType?: string; order: number }) =>
    apiClient.post<Assignment>(`/assignments/modules/${moduleId}`, data),
  getById: (id: string) =>
    apiClient.get<Assignment>(`/assignments/${id}`),
  update: (id: string, data: { title?: string; description?: string; responseType?: string }) =>
    apiClient.patch<Assignment>(`/assignments/${id}`, data),
  delete: (id: string) =>
    apiClient.delete(`/assignments/${id}`),
  submit: (id: string, formData: FormData) =>
    apiClient.post<AssignmentSubmission>(`/assignments/${id}/submit`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getSubmissions: (id: string) =>
    apiClient.get<AssignmentSubmission[]>(`/assignments/${id}/submissions`),
  aiGrade: (submissionId: string) =>
    apiClient.post<AssignmentSubmission>(`/assignments/submissions/${submissionId}/ai-grade`),
  grade: (submissionId: string, data: { grade: number; feedback?: string }) =>
    apiClient.patch<AssignmentSubmission>(`/assignments/submissions/${submissionId}/grade`, data),
};

export const aiApi = {
  generateLessonContent: (topic: string, description?: string) =>
    apiClient.post<{ content: string }>('/courses/lessons/generate-content', { topic, description }),
};

export default apiClient;
