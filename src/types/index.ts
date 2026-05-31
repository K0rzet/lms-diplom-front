export enum UserRole {
  STUDENT = 'STUDENT',
  TEACHER = 'TEACHER',
  ADMIN = 'ADMIN',
}

export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  TRUE_FALSE = 'TRUE_FALSE',
  TEXT = 'TEXT',
}

export enum CourseStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum EnrollmentType {
  OPEN = 'OPEN',
  BY_REQUEST = 'BY_REQUEST',
  CLOSED = 'CLOSED',
}

export enum EnrollmentRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum TestStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
}

export enum TestType {
  TEST = 'TEST',
  SURVEY = 'SURVEY',
}

export enum TestAccess {
  ENROLLED = 'ENROLLED',
  AUTH_LINK = 'AUTH_LINK',
  PUBLIC = 'PUBLIC',
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  createdAt: string;
}

export interface CourseCoAuthor {
  id: string;
  userId: string;
  canManageModules: boolean;
  canManageLessons: boolean;
  canManageTests: boolean;
  canManageAssignments: boolean;
  canEnrollStudents: boolean;
  canIntegrate: boolean;
  fullAccess: boolean;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; email: string };
}

export interface EnrollmentRequest {
  id: string;
  status: EnrollmentRequestStatus;
  createdAt: string;
  reviewedAt?: string;
  user: { id: string; firstName: string; lastName: string; email: string };
}

export interface CourseInvitation {
  id: string;
  token: string;
  isUsed: boolean;
  createdAt: string;
  usedBy?: { id: string; firstName: string; lastName: string } | null;
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  creator?: { id: string; firstName: string; lastName: string };
  members?: GroupMember[];
  _count?: { members: number };
}

export interface GroupMember {
  id: string;
  addedAt: string;
  user: { id: string; firstName: string; lastName: string; email: string; role: string };
}

export interface CoAuthorPermissions {
  canManageModules: boolean;
  canManageLessons: boolean;
  canManageTests: boolean;
  canManageAssignments: boolean;
  canEnrollStudents: boolean;
  canIntegrate: boolean;
  fullAccess: boolean;
}

export interface Course {
  id: string;
  title: string;
  description?: string;
  status: CourseStatus;
  enrollmentType?: EnrollmentType;
  isEmbeddable?: boolean;
  createdAt: string;
  updatedAt: string;
  creator: {
    id: string;
    firstName: string;
    lastName: string;
  };
  modules?: Module[];
  coAuthors?: CourseCoAuthor[];
  isOwner?: boolean;
  isEnrolled?: boolean;
  isCoAuthor?: boolean;
  coAuthorPermissions?: CoAuthorPermissions | null;
  enrollmentRequestStatus?: string | null;
  _count?: {
    enrollments: number;
    modules?: number;
  };
}

export enum AssignmentResponseType {
  TEXT_WITH_FILE = 'TEXT_WITH_FILE',
  FILE_ONLY = 'FILE_ONLY',
}

export enum SubmissionStatus {
  SUBMITTED = 'SUBMITTED',
  AI_GRADED = 'AI_GRADED',
  GRADED = 'GRADED',
}

export interface Module {
  id: string;
  title: string;
  description?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
  lessons?: Lesson[];
  assignments?: Assignment[];
}

export interface Assignment {
  id: string;
  title: string;
  description?: string;
  responseType: AssignmentResponseType;
  order: number;
  createdAt: string;
  submission?: AssignmentSubmission;
  _count?: { submissions: number };
  module?: { course: { id: string; title: string; creatorId: string } };
}

export interface AssignmentSubmission {
  id: string;
  text?: string;
  grade?: number;
  feedback?: string;
  status: SubmissionStatus;
  createdAt: string;
  updatedAt: string;
  files: SubmissionFile[];
  user?: { id: string; firstName: string; lastName: string; email?: string };
}

export interface SubmissionFile {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  createdAt: string;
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
  type: TestType;
  access: TestAccess;
  isEmbeddable?: boolean;
  maxAttempts?: number | null;
  creatorId: string;
  lessonId?: string | null;
  createdAt: string;
  updatedAt: string;
  questions?: Question[];
  lesson?: { id: string; title: string; module?: { id: string; title: string; course?: { id: string; title: string } } };
  _count?: { questions: number; attempts: number };
}

export interface TestAttemptSummary {
  id: string;
  score: number | null;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Question {
  id: string;
  text: string;
  type: QuestionType;
  options: string[];
  correctAnswer?: string;
  explanation?: string;
  showStats?: boolean;
  order?: number;
  createdAt?: string;
  updatedAt?: string;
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
  files?: { id: string; originalName: string; mimeType: string; size: number; url: string }[];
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
  personalDataConsent: true;
  personalDataConsentVersion: string;
  privacyPolicyVersion: string;
}
