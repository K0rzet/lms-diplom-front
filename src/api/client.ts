import axios from 'axios';
import type {
  AuthResponse, LoginRequest, RegisterRequest, User, Course, TestAttempt, ChatMessage,
  Assignment, AssignmentSubmission, TestAttemptSummary,
  CourseCoAuthor, EnrollmentRequest, CourseInvitation, Group, GroupMember,
} from '../types';
import { authStorage } from '../utils/privacyStorage';

const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
const TAURI_SERVER = import.meta.env.VITE_API_SERVER || 'https://vkr-api.ilyacode.ru';
const API_BASE_URL = isTauri ? TAURI_SERVER : '/api';

export const UPLOADS_BASE_URL = isTauri ? TAURI_SERVER : '';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = authStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url ?? '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register');

    if (error.response?.status === 401 && !isAuthAttempt) {
      authStorage.clear();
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
  create: (data: { title: string; description?: string; enrollmentType?: string; isEmbeddable?: boolean }) =>
    apiClient.post<Course>('/courses', data),
  update: (id: string, data: { title?: string; description?: string; enrollmentType?: string; isEmbeddable?: boolean }) =>
    apiClient.patch<Course>(`/courses/${id}`, data),
  updateStatus: (id: string, status: string) =>
    apiClient.patch<Course>(`/courses/${id}/status`, { status }),
  delete: (id: string) =>
    apiClient.delete(`/courses/${id}`),
  enroll: (courseId: string) =>
    apiClient.post(`/courses/${courseId}/enroll`),
  enrollStudent: (courseId: string, data: { email?: string; userId?: string }) =>
    apiClient.post(`/courses/${courseId}/enroll-student`, data),
  enrollGroup: (courseId: string, groupId: string) =>
    apiClient.post(`/courses/${courseId}/enroll-group`, { groupId }),

  getEnrollmentRequests: (courseId: string) =>
    apiClient.get<EnrollmentRequest[]>(`/courses/${courseId}/enrollment-requests`),
  approveRequest: (requestId: string) =>
    apiClient.patch(`/courses/enrollment-requests/${requestId}/approve`),
  rejectRequest: (requestId: string) =>
    apiClient.patch(`/courses/enrollment-requests/${requestId}/reject`),

  addCoAuthor: (courseId: string, data: { email: string; canManageModules?: boolean; canManageLessons?: boolean; canManageTests?: boolean; canManageAssignments?: boolean; canEnrollStudents?: boolean; canIntegrate?: boolean; fullAccess?: boolean }) =>
    apiClient.post<CourseCoAuthor>(`/courses/${courseId}/co-authors`, data),
  getCoAuthors: (courseId: string) =>
    apiClient.get<CourseCoAuthor[]>(`/courses/${courseId}/co-authors`),
  updateCoAuthor: (coAuthorId: string, data: Record<string, boolean>) =>
    apiClient.patch<CourseCoAuthor>(`/courses/co-authors/${coAuthorId}`, data),
  removeCoAuthor: (coAuthorId: string) =>
    apiClient.delete(`/courses/co-authors/${coAuthorId}`),

  createInvitation: (courseId: string) =>
    apiClient.post<CourseInvitation>(`/courses/${courseId}/invitations`),
  getInvitations: (courseId: string) =>
    apiClient.get<CourseInvitation[]>(`/courses/${courseId}/invitations`),
  deleteInvitation: (invitationId: string) =>
    apiClient.delete(`/courses/invitations/${invitationId}`),
  getInvitationInfo: (token: string) =>
    apiClient.get(`/courses/invitations/by-token/${token}`),
  acceptInvitation: (token: string) =>
    apiClient.post(`/courses/invitations/by-token/${token}/accept`),
  declineInvitation: (token: string) =>
    apiClient.post(`/courses/invitations/by-token/${token}/decline`),

  searchUsers: (query: string) =>
    apiClient.get<{ id: string; email: string; firstName: string; lastName: string; role: string }[]>(`/courses/search-users?q=${encodeURIComponent(query)}`),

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

export const groupsApi = {
  getAll: () =>
    apiClient.get<Group[]>('/groups'),
  getById: (id: string) =>
    apiClient.get<Group>(`/groups/${id}`),
  create: (data: { name: string; description?: string }) =>
    apiClient.post<Group>('/groups', data),
  update: (id: string, data: { name?: string; description?: string }) =>
    apiClient.patch<Group>(`/groups/${id}`, data),
  delete: (id: string) =>
    apiClient.delete(`/groups/${id}`),
  addMember: (groupId: string, email: string) =>
    apiClient.post<GroupMember>(`/groups/${groupId}/members`, { email }),
  removeMember: (groupId: string, userId: string) =>
    apiClient.delete(`/groups/${groupId}/members/${userId}`),
};

export const testsApi = {
  getById: (id: string) =>
    apiClient.get(`/tests/${id}`),
  create: (lessonId: string, data: { title: string; description?: string; maxAttempts?: number | null; type?: string; access?: string }) =>
    apiClient.post(`/tests/lessons/${lessonId}`, data),
  createStandalone: (data: { title: string; description?: string; maxAttempts?: number | null; type?: string; access?: string; isEmbeddable?: boolean }) =>
    apiClient.post('/tests', data),
  getMyTests: () =>
    apiClient.get('/tests/my'),
  delete: (id: string) =>
    apiClient.delete(`/tests/${id}`),
  update: (id: string, data: { title?: string; description?: string; maxAttempts?: number | null; type?: string; access?: string; isEmbeddable?: boolean }) =>
    apiClient.patch(`/tests/${id}`, data),
  publish: (id: string) =>
    apiClient.patch(`/tests/${id}/publish`),
  getMyAttempts: (testId: string) =>
    apiClient.get<TestAttemptSummary[]>(`/tests/${testId}/my-attempts`),
  getStatistics: (testId: string) =>
    apiClient.get(`/tests/${testId}/statistics`),
  getQuestionStats: (testId: string) =>
    apiClient.get(`/tests/${testId}/question-stats`),
  createQuestion: (testId: string, data: { text: string; type: string; options: string[]; correctAnswer?: string; explanation?: string; showStats?: boolean; order?: number }) =>
    apiClient.post(`/tests/${testId}/questions`, data),
  deleteAllQuestions: (testId: string) =>
    apiClient.delete(`/tests/${testId}/questions`),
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
    return apiClient.post(`/tests/answers/${answerId}/files`, fd);
  },
};

export const chatApi = {
  sendMessage: (message: string, context?: { lessonTitle?: string; courseTitle?: string; lessonId?: string; courseId?: string }) =>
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
    apiClient.get('/admin/users?limit=1000'),
  getAllCourses: () =>
    apiClient.get('/admin/courses?limit=1000'),
  updateUserRole: (userId: string, role: string) =>
    apiClient.patch(`/admin/users/${userId}/role`, { role }),
  toggleUserStatus: (userId: string) =>
    apiClient.patch(`/admin/users/${userId}/toggle-active`),
  deleteUser: (userId: string) =>
    apiClient.delete(`/admin/users/${userId}`),
  toggleCoursePublish: (courseId: string, isPublished: boolean) =>
    apiClient.patch(`/courses/${courseId}/status`, { status: isPublished ? 'PUBLISHED' : 'DRAFT' }),
  deleteCourse: (courseId: string) =>
    apiClient.delete(`/admin/courses/${courseId}`),
};

export const uploadsApi = {
  uploadImage: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post<{ url: string; filename: string; originalName: string; mimeType: string; size: number }>('/uploads/image', fd);
  },
  uploadVideo: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post<{ url: string; filename: string; originalName: string; mimeType: string; size: number }>('/uploads/video', fd);
  },
  uploadDocument: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post<{ url: string; filename: string; originalName: string; mimeType: string; size: number }>('/uploads/document', fd);
  },
  attachToLesson: (lessonId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiClient.post(`/uploads/lessons/${lessonId}/attach`, fd);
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
    apiClient.post<AssignmentSubmission>(`/assignments/${id}/submit`, formData),
  getSubmissions: (id: string) =>
    apiClient.get<AssignmentSubmission[]>(`/assignments/${id}/submissions`),
  aiGrade: (submissionId: string) =>
    apiClient.post<AssignmentSubmission>(`/assignments/submissions/${submissionId}/ai-grade`),
  grade: (submissionId: string, data: { grade: number; feedback?: string }) =>
    apiClient.patch<AssignmentSubmission>(`/assignments/submissions/${submissionId}/grade`, data),
};

export const aiApi = {
  generateLessonContent: (topic: string, description?: string, context?: { courseId?: string; lessonId?: string; prompt?: string }) =>
    apiClient.post<{ content: string }>('/courses/lessons/generate-content', { topic, description, ...context }),
  suggestTitles: (currentTitle?: string, topic?: string) =>
    apiClient.post<{ titles: string[] }>('/ai/suggest-titles', { currentTitle, topic }),
  suggestDescriptions: (title: string, currentDescription?: string) =>
    apiClient.post<{ descriptions: string[] }>('/ai/suggest-descriptions', { title, currentDescription }),
  suggestStructure: (title: string, description?: string, courseId?: string, prompt?: string) =>
    apiClient.post<{ structures: CourseStructureSuggestion[] }>('/ai/suggest-structure', { title, description, courseId, prompt }),
  generateQuestionsByPrompt: (topic: string, count?: number, isSurvey?: boolean, context?: { courseId?: string; lessonId?: string; testId?: string }) =>
    apiClient.post<{ questions: any[] }>('/ai/generate-questions', { topic, count, isSurvey, ...context }),
};

export interface CourseStructureLesson {
  title: string;
  testTopic: string;
}

export interface CourseStructureModule {
  title: string;
  description: string;
  lessons: CourseStructureLesson[];
  assignmentTopic: string;
}

export interface CourseStructureSuggestion {
  label: string;
  modules: CourseStructureModule[];
}

export interface AllowedDomain {
  id: string;
  domain: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationKeyData {
  id: string;
  name: string;
  apiKey: string;
  isActive: boolean;
  allowAnonymous: boolean;
  createdAt: string;
  updatedAt?: string;
  secretKey?: string;
  _count?: { sessions: number };
}

export interface EmbeddableMaterial {
  id: string;
  title: string;
  description?: string;
  creator: { firstName: string; lastName: string };
  modules: {
    id: string;
    title: string;
    lessons: {
      id: string;
      title: string;
      tests: { id: string; title: string }[];
    }[];
  }[];
}

export interface EmbeddableMaterialsResponse {
  courses: EmbeddableMaterial[];
  standaloneTests: { id: string; title: string; type: string; description?: string }[];
}

export const searchApi = {
  search: (q: string) =>
    apiClient.get<{ results: any[]; total: number }>('/search', { params: { q } }),
};

export const embedApi = {
  getDomains: () =>
    apiClient.get<AllowedDomain[]>('/embed/domains'),
  addDomain: (domain: string) =>
    apiClient.post<AllowedDomain>('/embed/domains', { domain }),
  toggleDomain: (id: string) =>
    apiClient.patch<AllowedDomain>(`/embed/domains/${id}/toggle`),
  removeDomain: (id: string) =>
    apiClient.delete(`/embed/domains/${id}`),

  getKeys: () =>
    apiClient.get<IntegrationKeyData[]>('/embed/keys'),
  createKey: (name: string, allowAnonymous?: boolean) =>
    apiClient.post<IntegrationKeyData>('/embed/keys', { name, allowAnonymous }),
  toggleKey: (id: string) =>
    apiClient.patch<IntegrationKeyData>(`/embed/keys/${id}/toggle`),
  deleteKey: (id: string) =>
    apiClient.delete(`/embed/keys/${id}`),

  getMaterials: () =>
    apiClient.get<EmbeddableMaterialsResponse>('/embed/materials'),

  getCatalog: () =>
    apiClient.get('/embed/catalog'),
  getCourse: (id: string) =>
    apiClient.get(`/embed/course/${id}`),
  getLesson: (id: string) =>
    apiClient.get(`/embed/lesson/${id}`),
  getTest: (id: string) =>
    apiClient.get(`/embed/test/${id}`),
};

export default apiClient;
