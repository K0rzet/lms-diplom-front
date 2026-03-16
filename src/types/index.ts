export enum UserRole {
  STUDENT = 'STUDENT',
  TEACHER = 'TEACHER',
  ADMIN = 'ADMIN',
}

export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  CHECKBOX = 'CHECKBOX',
  TILES = 'TILES',
  SLIDER = 'SLIDER',
  DRAG_MATCH = 'DRAG_MATCH',
  DRAG_SEQUENCE = 'DRAG_SEQUENCE',
  SELECT_CORRECT = 'SELECT_CORRECT',
  TRUE_FALSE = 'TRUE_FALSE',
  TEXT = 'TEXT',
}

export enum TestStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  COMPLETED = 'COMPLETED',
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  creator: {
    firstName: string;
    lastName: string;
  };
  modules?: Module[];
  _count?: {
    enrollments: number;
  };
}

export interface Module {
  id: string;
  title: string;
  description?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  lessons?: Lesson[];
}

export interface Lesson {
  id: string;
  title: string;
  content?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  tests?: Test[];
}

export interface Test {
  id: string;
  title: string;
  description?: string;
  status: TestStatus;
  createdAt: string;
  updatedAt: string;
  questions?: Question[];
}

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options: string[];
  correctAnswer: string;
  explanation?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestAttempt {
  id: string;
  score?: number;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
  test: Test;
  answers?: Answer[];
}

export interface Answer {
  id: string;
  text: string;
  isCorrect?: boolean;
  feedback?: string;
  createdAt: string;
  question: Question;
}

export interface ChatMessage {
  id: string;
  message: string;
  isFromAI: boolean;
  createdAt: string;
}

export interface AuthResponse {
  access_token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: UserRole;
}