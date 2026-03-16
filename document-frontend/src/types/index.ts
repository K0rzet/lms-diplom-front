export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
}

export interface Course {
  id: number;
  title: string;
  description: string;
  imageUrl?: string;
  creator: User;
  creatorId: number;
  modules: Module[];
  enrollments: Enrollment[];
  status: 'DRAFT' | 'PENDING' | 'PUBLISHED' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
}

export interface Module {
  id: number;
  title: string;
  description?: string;
  order: number;
  courseId: number;
  lessons: Lesson[];
  tests: Test[];
}

export interface Lesson {
  id: number;
  title: string;
  content: string;
  order: number;
  moduleId: number;
  duration?: number;
}

export interface Test {
  id: number;
  title: string;
  description?: string;
  moduleId?: number;
  lessonId?: number;
  questions: Question[];
  status: 'DRAFT' | 'PUBLISHED';
  timeLimit?: number;
  passingScore?: number;
}

export interface Question {
  id: number;
  text: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'TEXT';
  options?: string[];
  correctAnswer: string;
  explanation?: string;
  order: number;
}

export interface TestAttempt {
  id: number;
  testId: number;
  userId: number;
  score: number;
  completed: boolean;
  answers: StudentAnswer[];
  feedback?: string;
  startedAt: string;
  completedAt?: string;
}

export interface StudentAnswer {
  id: number;
  questionId: number;
  attemptId: number;
  text: string;
  isCorrect: boolean;
  feedback?: string;
}

export interface Enrollment {
  id: number;
  userId: number;
  courseId: number;
  progress: number;
  enrolledAt: string;
}

export interface ChatMessage {
  id: number;
  userId: number;
  message: string;
  isFromAI: boolean;
  courseId?: number;
  createdAt: string;
}

export interface Statistics {
  totalCourses: number;
  completedCourses: number;
  averageScore: number;
  totalTests: number;
  passedTests: number;
  studyTime: number;
  recentActivity: ActivityItem[];
}

export interface ActivityItem {
  id: number;
  type: 'enrollment' | 'lesson_completed' | 'test_passed' | 'test_failed';
  description: string;
  timestamp: string;
}

export interface ModerationItem {
  id: number;
  type: 'course' | 'lesson' | 'test';
  title: string;
  author: User;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewNote?: string;
}






