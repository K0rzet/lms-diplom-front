import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  UserRole, CourseStatus, EnrollmentType, AssignmentResponseType,
  type Course, type Module as ModuleType, type Assignment, type CourseCoAuthor, type EnrollmentRequest, type CourseInvitation, type Group,
} from '../types';
import { coursesApi, testsApi, uploadsApi, aiApi, assignmentsApi, groupsApi } from '../api/client';
import type { CourseStructureSuggestion } from '../api/client';
import RichTextEditor from '../components/RichTextEditor';
import { functionalStorage } from '../utils/privacyStorage';
import { makeCourseTrail, saveNavigationTrail } from '../utils/navigationTrail';
import styles from './CourseDetailsPage.module.css';

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Черновик', PUBLISHED: 'Опубликован', ARCHIVED: 'В архиве',
};
const ENROLLMENT_TYPE_LABELS: Record<string, string> = {
  OPEN: 'Открытая запись', BY_REQUEST: 'По запросу', CLOSED: 'Закрытая',
};

const ENROLLMENT_PRIVACY_OPTIONS: Record<string, { label: string; desc: string }> = {
  OPEN: { label: 'Открытая запись', desc: 'Любой студент может записаться' },
  BY_REQUEST: { label: 'По запросу', desc: 'Студент отправляет запрос, вы одобряете' },
  CLOSED: { label: 'Закрытая', desc: 'Только по приглашению или вашей записью' },
};

const COAUTHOR_PERM_HINTS: Record<string, { title: string; hint: string }> = {
  fullAccess: { title: 'Все права', hint: 'Полный доступ ко всем действиям с курсом' },
  canManageModules: { title: 'Модули', hint: 'Создание и редактирование модулей' },
  canManageLessons: { title: 'Уроки', hint: 'Создание и редактирование уроков' },
  canManageTests: { title: 'Тесты', hint: 'Создание и настройка тестов' },
  canManageAssignments: { title: 'Задания', hint: 'Создание и проверка заданий' },
  canEnrollStudents: { title: 'Запись студентов', hint: 'Приглашения, запросы и группы' },
  canIntegrate: { title: 'Интеграция', hint: 'Встраивание курсов на внешние сайты' },
};

type ManageTab = 'content' | 'coauthors' | 'requests' | 'invitations' | 'enroll';

const CourseDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const aiDraftKey = `course-details-ai-draft-v1-${id || 'unknown'}`;
  const { user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<ManageTab>('content');

  const [isEditingCourse, setIsEditingCourse] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editEnrollmentType, setEditEnrollmentType] = useState<EnrollmentType>(EnrollmentType.OPEN);
  const [editIsEmbeddable, setEditIsEmbeddable] = useState(false);

  const [showModuleForm, setShowModuleForm] = useState(false);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleDescription, setModuleDescription] = useState('');

  const [showLessonForm, setShowLessonForm] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonAIBrief, setLessonAIBrief] = useState('');
  const [lessonAIMode, setLessonAIMode] = useState<'balanced' | 'deep' | 'practice'>('deep');

  const [showTestForm, setShowTestForm] = useState<string | null>(null);
  const [testTitle, setTestTitle] = useState('');

  const [showAssignmentForm, setShowAssignmentForm] = useState<string | null>(null);
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentDescription, setAssignmentDescription] = useState('');
  const [assignmentType, setAssignmentType] = useState<AssignmentResponseType>(AssignmentResponseType.TEXT_WITH_FILE);
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null);
  const [editAssignmentTitle, setEditAssignmentTitle] = useState('');
  const [editAssignmentDescription, setEditAssignmentDescription] = useState('');
  const [editAssignmentType, setEditAssignmentType] = useState<AssignmentResponseType>(AssignmentResponseType.TEXT_WITH_FILE);

  const [isEnrolling, setIsEnrolling] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);

  // AI structure
  const [aiStructures, setAiStructures] = useState<CourseStructureSuggestion[]>([]);
  const [aiStructLoading, setAiStructLoading] = useState(false);
  const [showStructPanel, setShowStructPanel] = useState(false);
  const [structProgress, setStructProgress] = useState('');
  const [structurePrompt, setStructurePrompt] = useState('');

  // AI lesson title suggestions
  const [aiLessonTitles, setAiLessonTitles] = useState<string[]>([]);
  const [aiLessonTitleLoading, setAiLessonTitleLoading] = useState(false);
  const [showLessonTitlePanel, setShowLessonTitlePanel] = useState(false);

  // Co-authors
  const [coAuthorEmail, setCoAuthorEmail] = useState('');
  const [coAuthorPerms, setCoAuthorPerms] = useState({ canManageModules: false, canManageLessons: false, canManageTests: false, canManageAssignments: false, canEnrollStudents: false, canIntegrate: false, fullAccess: false });

  // Enrollment requests
  const [requests, setRequests] = useState<EnrollmentRequest[]>([]);

  // Invitations
  const [invitations, setInvitations] = useState<CourseInvitation[]>([]);

  // Enroll student
  const [enrollEmail, setEnrollEmail] = useState('');
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState('');

  const isAdmin = user?.role === UserRole.ADMIN;
  const isOwner = course?.isOwner ?? false;
  const isEnrolled = course?.isEnrolled ?? false;
  const isCoAuthor = course?.isCoAuthor ?? false;
  const perms = course?.coAuthorPermissions;

  const canManage = isOwner || isAdmin || isCoAuthor;
  const canManageModulesP = isOwner || isAdmin || (perms?.fullAccess || perms?.canManageModules) === true;
  const canManageLessonsP = isOwner || isAdmin || (perms?.fullAccess || perms?.canManageLessons) === true;
  const canManageTestsP = isOwner || isAdmin || (perms?.fullAccess || perms?.canManageTests) === true;
  const canManageAssignmentsP = isOwner || isAdmin || (perms?.fullAccess || perms?.canManageAssignments) === true;
  const canEnrollStudentsP = isOwner || isAdmin || (perms?.fullAccess || perms?.canEnrollStudents) === true;
  const canSelfEnroll = !canManage && !isEnrolled && user?.role !== UserRole.ADMIN && course?.status === CourseStatus.PUBLISHED;

  const writeAiDraft = useCallback((patch: Record<string, unknown>) => {
    try {
      const raw = functionalStorage.getItem(aiDraftKey);
      const prev = raw ? JSON.parse(raw) : {};
      functionalStorage.setItem(aiDraftKey, JSON.stringify({ ...prev, ...patch, updatedAt: Date.now() }));
    } catch { /* ignore draft storage errors */ }
  }, [aiDraftKey]);

  const fetchCourse = useCallback(async () => {
    if (!id) return;
    try {
      const response = await coursesApi.getById(id);
      setCourse(response.data);
      setEditTitle(response.data.title);
      setEditDescription(response.data.description || '');
      setEditEnrollmentType((response.data.enrollmentType as EnrollmentType) || EnrollmentType.OPEN);
      setEditIsEmbeddable(response.data.isEmbeddable ?? false);
    } catch {
      setError('Курс не найден');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchCourse(); }, [fetchCourse]);

  useEffect(() => {
    try {
      const raw = functionalStorage.getItem(aiDraftKey);
      if (!raw) return;
      const draft = JSON.parse(raw);
      setAiStructures(Array.isArray(draft.aiStructures) ? draft.aiStructures : []);
      setAiStructLoading(Boolean(draft.aiStructLoading));
      setShowStructPanel(Boolean(draft.showStructPanel));
      setStructProgress(draft.structProgress || '');
      setStructurePrompt(draft.structurePrompt || '');
      setAiLessonTitles(Array.isArray(draft.aiLessonTitles) ? draft.aiLessonTitles : []);
      setAiLessonTitleLoading(Boolean(draft.aiLessonTitleLoading));
      setShowLessonTitlePanel(Boolean(draft.showLessonTitlePanel));
      setLessonContent(draft.lessonContent || '');
      setLessonTitle(draft.lessonTitle || '');
      setLessonAIBrief(draft.lessonAIBrief || '');
      setLessonAIMode(draft.lessonAIMode || 'deep');
      setAiGenerating(Boolean(draft.aiGenerating));
      setShowLessonForm(draft.showLessonForm || null);
    } catch { /* ignore invalid draft */ }
  }, [aiDraftKey]);

  useEffect(() => {
    const draft = {
      aiStructures, aiStructLoading, showStructPanel, structProgress,
      structurePrompt,
      aiLessonTitles, aiLessonTitleLoading, showLessonTitlePanel,
      lessonContent, lessonTitle, lessonAIBrief, lessonAIMode, aiGenerating, showLessonForm,
    };
    try {
      const raw = functionalStorage.getItem(aiDraftKey);
      const prev = raw ? JSON.parse(raw) : {};
      const hasCurrentDraft = aiStructLoading || showStructPanel || aiStructures.length > 0
        || Boolean(structurePrompt.trim())
        || aiLessonTitleLoading || showLessonTitlePanel || aiLessonTitles.length > 0
        || aiGenerating || Boolean(showLessonForm) || Boolean(lessonContent) || Boolean(lessonTitle) || Boolean(lessonAIBrief);
      const hasPreviousDraft = prev.aiStructLoading || prev.showStructPanel || prev.aiStructures?.length > 0
        || prev.structurePrompt
        || prev.aiLessonTitleLoading || prev.showLessonTitlePanel || prev.aiLessonTitles?.length > 0
        || prev.aiGenerating || prev.showLessonForm || prev.lessonContent || prev.lessonTitle || prev.lessonAIBrief
        || prev.structureGenerationStatus || prev.lessonGenerationStatus;
      if (!hasCurrentDraft && !hasPreviousDraft) return;
      if (!hasCurrentDraft && hasPreviousDraft) return;
      functionalStorage.setItem(aiDraftKey, JSON.stringify({ ...prev, ...draft, updatedAt: Date.now() }));
    } catch { /* ignore draft storage errors */ }
  }, [
    aiDraftKey, aiStructures, aiStructLoading, showStructPanel, structProgress,
    structurePrompt,
    aiLessonTitles, aiLessonTitleLoading, showLessonTitlePanel,
    lessonContent, lessonTitle, lessonAIBrief, lessonAIMode, aiGenerating, showLessonForm,
  ]);

  const loadRequests = useCallback(async () => {
    if (!id || !canEnrollStudentsP) return;
    try {
      const r = await coursesApi.getEnrollmentRequests(id);
      setRequests(r.data);
    } catch { /* ignore */ }
  }, [id, canEnrollStudentsP]);

  const loadInvitations = useCallback(async () => {
    if (!id || !canEnrollStudentsP) return;
    try {
      const r = await coursesApi.getInvitations(id);
      setInvitations(r.data);
    } catch { /* ignore */ }
  }, [id, canEnrollStudentsP]);

  const loadGroups = useCallback(async () => {
    if (user?.role === UserRole.TEACHER || user?.role === UserRole.ADMIN) {
      try {
        const r = await groupsApi.getAll();
        setGroups(r.data);
      } catch { /* ignore */ }
    }
  }, [user?.role]);

  useEffect(() => {
    if (activeTab === 'requests') loadRequests();
    if (activeTab === 'invitations') loadInvitations();
    if (activeTab === 'enroll') loadGroups();
  }, [activeTab, loadRequests, loadInvitations, loadGroups]);

  // Course actions
  const handleUpdateCourse = async () => {
    if (!id || !editTitle.trim()) return;
    setActionLoading('course');
    try {
      await coursesApi.update(id, { title: editTitle, description: editDescription, enrollmentType: editEnrollmentType, isEmbeddable: editIsEmbeddable });
      setIsEditingCourse(false);
      await fetchCourse();
    } catch { setError('Ошибка обновления курса'); }
    finally { setActionLoading(''); }
  };

  const handleUpdateStatus = async (status: CourseStatus) => {
    if (!id) return;
    setActionLoading('status');
    try { await coursesApi.updateStatus(id, status); await fetchCourse(); }
    catch { setError('Ошибка смены статуса'); } finally { setActionLoading(''); }
  };

  const handleDeleteCourse = async () => {
    if (!id || !confirm('Удалить курс? Это действие необратимо.')) return;
    setActionLoading('delete');
    try { await coursesApi.delete(id); navigate('/courses'); }
    catch { setError('Ошибка удаления'); } finally { setActionLoading(''); }
  };

  const handleEnroll = async () => {
    if (!id) return;
    setIsEnrolling(true);
    try {
      await coursesApi.enroll(id);
      await fetchCourse();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка записи на курс');
    } finally { setIsEnrolling(false); }
  };

  // Module/Lesson/Test/Assignment CRUD
  const handleAddModule = async () => {
    if (!id || !moduleTitle.trim()) return;
    setActionLoading('module');
    try {
      const order = (course?.modules?.length || 0) + 1;
      await coursesApi.createModule(id, { title: moduleTitle, description: moduleDescription, order });
      setModuleTitle(''); setModuleDescription(''); setShowModuleForm(false);
      await fetchCourse();
    } catch { setError('Ошибка создания модуля'); } finally { setActionLoading(''); }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!confirm('Удалить модуль и все его уроки?')) return;
    setActionLoading(moduleId);
    try { await coursesApi.deleteModule(moduleId); await fetchCourse(); }
    catch { setError('Ошибка удаления модуля'); } finally { setActionLoading(''); }
  };

  const handleAddLesson = async (moduleId: string) => {
    if (!lessonTitle.trim()) return;
    setActionLoading('lesson');
    try {
      const mod = course?.modules?.find(m => m.id === moduleId);
      const order = (mod?.lessons?.length || 0) + 1;
      await coursesApi.createLesson(moduleId, { title: lessonTitle, content: lessonContent, order });
      setLessonTitle(''); setLessonContent(''); setShowLessonForm(null);
      writeAiDraft({
        aiGenerating: false,
        lessonGenerationStatus: null,
        lessonTitle: '',
        lessonContent: '',
        showLessonForm: null,
      });
      await fetchCourse();
    } catch { setError('Ошибка создания урока'); } finally { setActionLoading(''); }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!confirm('Удалить урок?')) return;
    setActionLoading(lessonId);
    try { await coursesApi.deleteLesson(lessonId); await fetchCourse(); }
    catch { setError('Ошибка удаления урока'); } finally { setActionLoading(''); }
  };

  const handleImageUpload = useCallback(async (file: File): Promise<string> => {
    const res = await uploadsApi.uploadImage(file);
    return res.data.url;
  }, []);

  const handleAIGenerateContent = async () => {
    if (!lessonTitle.trim()) return;
    setAiGenerating(true);
    writeAiDraft({
      aiGenerating: true,
      lessonGenerationStatus: 'running',
      lessonTitle,
      lessonContent,
      lessonAIBrief,
      lessonAIMode,
      showLessonForm,
    });
    try {
      const currentModule = course?.modules?.find(m => m.id === showLessonForm);
      const modeText = {
        balanced: 'Сбалансированный урок: теория, примеры, проверка понимания.',
        deep: 'Глубокий урок: подробное объяснение, термины, типичные ошибки, расширенные примеры.',
        practice: 'Практический урок: больше кейсов, заданий, чек-листов и пошаговых действий.',
      }[lessonAIMode];
      const description = [
        modeText,
        currentModule ? `Текущий модуль: ${currentModule.title}. ${currentModule.description || ''}` : '',
      ].filter(Boolean).join('\n');
      const res = await aiApi.generateLessonContent(lessonTitle, description, { courseId: id, prompt: lessonAIBrief || undefined });
      const content = res.data.content || '';
      setLessonContent(content);
      writeAiDraft({
        aiGenerating: false,
        lessonGenerationStatus: 'done',
        lessonTitle,
        lessonContent: content,
        lessonAIBrief,
        lessonAIMode,
        showLessonForm,
      });
    } catch {
      writeAiDraft({ aiGenerating: false, lessonGenerationStatus: 'error', showLessonForm });
      setError('Ошибка генерации контента AI');
    } finally { setAiGenerating(false); }
  };

  const handleSuggestStructure = async () => {
    if (!course) return;
    setAiStructLoading(true);
    setShowStructPanel(true);
    setAiStructures([]);
    writeAiDraft({
      aiStructLoading: true,
      structureGenerationStatus: 'running',
      showStructPanel: true,
      aiStructures: [],
      structurePrompt,
    });
    try {
      const res = await aiApi.suggestStructure(course.title, course.description || undefined, course.id, structurePrompt || undefined);
      const structures = res.data.structures || [];
      setAiStructures(structures);
      writeAiDraft({
        aiStructLoading: false,
        structureGenerationStatus: 'done',
        showStructPanel: true,
        aiStructures: structures,
        structurePrompt,
      });
    } catch {
      setAiStructures([]);
      writeAiDraft({
        aiStructLoading: false,
        structureGenerationStatus: 'error',
        showStructPanel: true,
        aiStructures: [],
      });
    }
    setAiStructLoading(false);
  };

  const handleApplyStructure = async (struct: CourseStructureSuggestion) => {
    if (!id) return;
    setShowStructPanel(false);
    setActionLoading('ai-structure');
    try {
      const existingCount = course?.modules?.length || 0;
      for (let mi = 0; mi < struct.modules.length; mi++) {
        const mod = struct.modules[mi];
        setStructProgress(`Модуль ${mi + 1}/${struct.modules.length}: ${mod.title}`);
        const modRes = await coursesApi.createModule(id, {
          title: mod.title, description: mod.description, order: existingCount + mi + 1,
        });
        const moduleId = modRes.data.id;
        for (let li = 0; li < mod.lessons.length; li++) {
          const les = mod.lessons[li];
          const lesRes = await coursesApi.createLesson(moduleId, { title: les.title, order: li + 1 });
          if (les.testTopic) {
            try { await testsApi.create(lesRes.data.id, { title: les.testTopic }); } catch {}
          }
        }
        if (mod.assignmentTopic) {
          try { await assignmentsApi.create(moduleId, { title: mod.assignmentTopic, order: 1 }); } catch {}
        }
      }
      await fetchCourse();
    } catch {
      setError('Ошибка создания структуры');
    } finally {
      setActionLoading('');
      setStructProgress('');
    }
  };

  const handleSuggestLessonTitles = async () => {
    if (!lessonTitle.trim()) return;
    setAiLessonTitleLoading(true);
    setShowLessonTitlePanel(true);
    setAiLessonTitles([]);
    try {
      const res = await aiApi.suggestTitles(lessonTitle, lessonTitle);
      setAiLessonTitles(res.data.titles);
    } catch {
      setAiLessonTitles([]);
    }
    setAiLessonTitleLoading(false);
  };

  const handleAddAssignment = async (moduleId: string) => {
    if (!assignmentTitle.trim()) return;
    setActionLoading('assignment');
    try {
      const mod = course?.modules?.find(m => m.id === moduleId);
      const order = (mod?.assignments?.length || 0) + 1;
      await assignmentsApi.create(moduleId, { title: assignmentTitle, description: assignmentDescription, responseType: assignmentType, order });
      setAssignmentTitle(''); setAssignmentDescription(''); setShowAssignmentForm(null);
      await fetchCourse();
    } catch { setError('Ошибка создания задания'); } finally { setActionLoading(''); }
  };

  const startEditAssignment = (assignment: Assignment) => {
    setShowAssignmentForm(null);
    setEditingAssignmentId(assignment.id);
    setEditAssignmentTitle(assignment.title);
    setEditAssignmentDescription(assignment.description || '');
    setEditAssignmentType(assignment.responseType || AssignmentResponseType.TEXT_WITH_FILE);
  };

  const cancelEditAssignment = () => {
    setEditingAssignmentId(null);
    setEditAssignmentTitle('');
    setEditAssignmentDescription('');
    setEditAssignmentType(AssignmentResponseType.TEXT_WITH_FILE);
  };

  const handleUpdateAssignment = async (assignmentId: string) => {
    if (!editAssignmentTitle.trim()) return;
    setActionLoading(`assignment-${assignmentId}`);
    try {
      await assignmentsApi.update(assignmentId, {
        title: editAssignmentTitle,
        description: editAssignmentDescription,
        responseType: editAssignmentType,
      });
      cancelEditAssignment();
      await fetchCourse();
    } catch { setError('Ошибка обновления задания'); } finally { setActionLoading(''); }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!confirm('Удалить задание?')) return;
    setActionLoading(assignmentId);
    try { await assignmentsApi.delete(assignmentId); await fetchCourse(); }
    catch { setError('Ошибка удаления задания'); } finally { setActionLoading(''); }
  };

  const handleAddTest = async (lessonId: string) => {
    if (!testTitle.trim()) return;
    setActionLoading('test');
    try {
      const res = await testsApi.create(lessonId, { title: testTitle });
      setTestTitle(''); setShowTestForm(null);
      const questionsPath = `/tests/${res.data.id}/questions`;
      const trail = course ? makeCourseTrail(course) : { returnTo: id ? `/courses/${id}` : '/courses', returnLabel: 'Вернуться к курсу', breadcrumbs: [{ label: 'Курсы', to: '/courses' }] };
      saveNavigationTrail(questionsPath, trail);
      navigate(questionsPath, { state: trail });
    } catch { setError('Ошибка создания теста'); } finally { setActionLoading(''); }
  };

  // Co-author actions
  const handleAddCoAuthor = async () => {
    if (!id || !coAuthorEmail.trim()) return;
    setActionLoading('coauthor');
    try {
      await coursesApi.addCoAuthor(id, { email: coAuthorEmail, ...coAuthorPerms });
      setCoAuthorEmail('');
      setCoAuthorPerms({ canManageModules: false, canManageLessons: false, canManageTests: false, canManageAssignments: false, canEnrollStudents: false, canIntegrate: false, fullAccess: false });
      await fetchCourse();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка добавления соавтора');
    } finally { setActionLoading(''); }
  };

  const handleRemoveCoAuthor = async (caId: string) => {
    if (!confirm('Удалить соавтора?')) return;
    setActionLoading(caId);
    try { await coursesApi.removeCoAuthor(caId); await fetchCourse(); }
    catch { setError('Ошибка удаления соавтора'); } finally { setActionLoading(''); }
  };

  // Enrollment request actions
  const handleApproveRequest = async (reqId: string) => {
    setActionLoading(reqId);
    try { await coursesApi.approveRequest(reqId); await loadRequests(); }
    catch { setError('Ошибка одобрения'); } finally { setActionLoading(''); }
  };

  const handleRejectRequest = async (reqId: string) => {
    setActionLoading(reqId);
    try { await coursesApi.rejectRequest(reqId); await loadRequests(); }
    catch { setError('Ошибка отклонения'); } finally { setActionLoading(''); }
  };

  // Invitation actions
  const handleCreateInvitation = async () => {
    if (!id) return;
    setActionLoading('invitation');
    try { await coursesApi.createInvitation(id); await loadInvitations(); }
    catch { setError('Ошибка создания приглашения'); } finally { setActionLoading(''); }
  };

  const handleDeleteInvitation = async (invId: string) => {
    setActionLoading(invId);
    try { await coursesApi.deleteInvitation(invId); await loadInvitations(); }
    catch { setError('Ошибка удаления'); } finally { setActionLoading(''); }
  };

  const copyInviteLink = (token: string) => {
    const link = `${window.location.origin}/invitations/${token}`;
    navigator.clipboard.writeText(link);
  };

  // Enroll student directly
  const handleEnrollStudent = async () => {
    if (!id || !enrollEmail.trim()) return;
    setActionLoading('enrollStudent');
    try {
      await coursesApi.enrollStudent(id, { email: enrollEmail });
      setEnrollEmail('');
      await fetchCourse();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка записи студента');
    } finally { setActionLoading(''); }
  };

  const handleEnrollGroup = async () => {
    if (!id || !selectedGroup) return;
    setActionLoading('enrollGroup');
    try {
      const res = await coursesApi.enrollGroup(id, selectedGroup);
      setSelectedGroup('');
      setError('');
      alert(`Записано: ${res.data.enrolled} из ${res.data.total} участников`);
      await fetchCourse();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка записи группы');
    } finally { setActionLoading(''); }
  };

  if (isLoading) {
    return <div className={styles.loading}><div className={styles.spinner} /><p>Загрузка курса...</p></div>;
  }

  if (error && !course) {
    return (
      <div className={styles.container}>
        <div className={styles.error}><h2>Ошибка</h2><p>{error}</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>Вернуться к курсам</button>
        </div>
      </div>
    );
  }

  if (!course) return null;

  const pendingRequests = requests.filter(r => r.status === 'PENDING');
  const courseContextStats = {
    modules: course.modules?.length || 0,
    lessons: course.modules?.reduce((sum, m) => sum + (m.lessons?.length || 0), 0) || 0,
    tests: course.modules?.reduce((sum, m) => sum + (m.lessons?.reduce((lessonSum, l) => lessonSum + (l.tests?.length || 0), 0) || 0), 0) || 0,
    assignments: course.modules?.reduce((sum, m) => sum + (m.assignments?.length || 0), 0) || 0,
  };

  return (
    <div className={styles.container}>
      {error && <div className={styles.errorBanner}>{error}<button onClick={() => setError('')}>x</button></div>}

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>Курсы</button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>{course.title}</span>
        </div>

        <div className={styles.titleRow}>
          {isEditingCourse && (isOwner || isAdmin) ? (
            <div className={styles.inlineForm}>
              <input value={editTitle} onChange={e => setEditTitle(e.target.value)} className={styles.inlineInput} placeholder="Название курса" />
              <textarea value={editDescription} onChange={e => setEditDescription(e.target.value)} className={styles.inlineTextarea} placeholder="Описание курса" rows={3} />
              <p className={styles.privacyFieldLabel}>Тип записи на курс</p>
              <div className={styles.privacyRadioGroup} role="radiogroup" aria-label="Тип записи на курс">
                {Object.entries(ENROLLMENT_PRIVACY_OPTIONS).map(([key, { label, desc }]) => (
                  <label
                    key={key}
                    className={`${styles.privacyOption} ${editEnrollmentType === key ? styles.privacyOptionActive : ''}`}
                  >
                    <input
                      type="radio"
                      name="editEnrollmentType"
                      checked={editEnrollmentType === key}
                      onChange={() => setEditEnrollmentType(key as EnrollmentType)}
                      className={styles.privacyRadio}
                    />
                    <div className={styles.privacyOptionText}>
                      <span className={styles.privacyOptionTitle}>{label}</span>
                      <span className={styles.privacyOptionDesc}>{desc}</span>
                    </div>
                  </label>
                ))}
              </div>
              <p className={styles.privacyFieldLabel}>Интеграция</p>
              <label className={styles.switchRow}>
                <span className={styles.switchLabel}>Доступен для интеграции</span>
                <div className={`${styles.switchTrack} ${editIsEmbeddable ? styles.switchTrackOn : ''}`} onClick={() => setEditIsEmbeddable(!editIsEmbeddable)}>
                  <div className={styles.switchThumb} />
                </div>
              </label>
              <p className={styles.embeddableHint}>Позволяет встраивать этот курс на внешние сайты через iframe</p>
              <div className={styles.inlineActions}>
                <button onClick={handleUpdateCourse} disabled={actionLoading === 'course'} className={styles.saveBtn}>Сохранить</button>
                <button onClick={() => { setIsEditingCourse(false); setEditTitle(course.title); setEditDescription(course.description || ''); }} className={styles.cancelBtn}>Отмена</button>
              </div>
            </div>
          ) : (
            <>
              <h1 className={styles.title}>{course.title}</h1>
              <span className={`${styles.statusBadge} ${styles[`status_${course.status}`]}`}>
                {STATUS_LABELS[course.status]}
              </span>
            </>
          )}
        </div>

        {!isEditingCourse && <p className={styles.description}>{course.description}</p>}

        <div className={styles.meta}>
          <span className={styles.metaItem}>Преподаватель: {course.creator.firstName} {course.creator.lastName}</span>
          {course._count && <span className={styles.metaItem}>{course._count.enrollments} студентов</span>}
          <span className={styles.metaItem}>Запись: {ENROLLMENT_TYPE_LABELS[course.enrollmentType || 'OPEN']}</span>
        </div>

        {(isOwner || isAdmin) && (
          <div className={styles.ownerActions}>
            {!isEditingCourse && (
              <button onClick={() => setIsEditingCourse(true)} className={styles.actionBtn}>Редактировать</button>
            )}
            {course.status === CourseStatus.DRAFT && (
              <button onClick={() => handleUpdateStatus(CourseStatus.PUBLISHED)} disabled={actionLoading === 'status'} className={styles.publishBtn}>Опубликовать</button>
            )}
            {course.status === CourseStatus.PUBLISHED && (
              <>
                <button onClick={() => handleUpdateStatus(CourseStatus.DRAFT)} disabled={actionLoading === 'status'} className={styles.actionBtn}>Снять с публикации</button>
                <button onClick={() => handleUpdateStatus(CourseStatus.ARCHIVED)} disabled={actionLoading === 'status'} className={styles.archiveBtn}>В архив</button>
              </>
            )}
            {course.status === CourseStatus.ARCHIVED && (
              <button onClick={() => handleUpdateStatus(CourseStatus.DRAFT)} disabled={actionLoading === 'status'} className={styles.actionBtn}>Восстановить</button>
            )}
            <button onClick={handleDeleteCourse} disabled={actionLoading === 'delete'} className={styles.deleteBtn}>Удалить курс</button>
          </div>
        )}

        {canSelfEnroll && (
          <div className={styles.enrollSection}>
            {course.enrollmentType === EnrollmentType.CLOSED ? (
              <div className={styles.closedBadge}>Запись на этот курс закрыта (только по приглашению)</div>
            ) : course.enrollmentRequestStatus === 'PENDING' ? (
              <div className={styles.pendingBadge}>Ваш запрос на запись отправлен и ожидает рассмотрения</div>
            ) : course.enrollmentRequestStatus === 'REJECTED' ? (
              <div className={styles.rejectedBadge}>Ваш запрос был отклонён.
                <button onClick={handleEnroll} disabled={isEnrolling} className={styles.enrollBtn}>Отправить повторно</button>
              </div>
            ) : (
              <button onClick={handleEnroll} disabled={isEnrolling} className={styles.enrollBtn}>
                {isEnrolling ? 'Запись...' : course.enrollmentType === EnrollmentType.BY_REQUEST ? 'Отправить запрос на запись' : 'Записаться на курс'}
              </button>
            )}
          </div>
        )}

        {isEnrolled && <div className={styles.enrolledBadge}>Вы записаны на этот курс</div>}
      </div>

      {/* Management Tabs */}
      {canManage && (
        <div className={styles.tabs}>
          <button className={`${styles.tab} ${activeTab === 'content' ? styles.tabActive : ''}`} onClick={() => setActiveTab('content')}>Содержание</button>
          {(isOwner || isAdmin) && (
            <button className={`${styles.tab} ${activeTab === 'coauthors' ? styles.tabActive : ''}`} onClick={() => setActiveTab('coauthors')}>
              Соавторы {course.coAuthors && course.coAuthors.length > 0 ? `(${course.coAuthors.length})` : ''}
            </button>
          )}
          {canEnrollStudentsP && course.enrollmentType === EnrollmentType.BY_REQUEST && (
            <button className={`${styles.tab} ${activeTab === 'requests' ? styles.tabActive : ''}`} onClick={() => setActiveTab('requests')}>
              Запросы {pendingRequests.length > 0 ? `(${pendingRequests.length})` : ''}
            </button>
          )}
          {canEnrollStudentsP && (
            <button className={`${styles.tab} ${activeTab === 'invitations' ? styles.tabActive : ''}`} onClick={() => setActiveTab('invitations')}>Приглашения</button>
          )}
          {canEnrollStudentsP && (
            <button className={`${styles.tab} ${activeTab === 'enroll' ? styles.tabActive : ''}`} onClick={() => setActiveTab('enroll')}>Запись студентов</button>
          )}
        </div>
      )}

      {/* Tab: Co-authors */}
      {activeTab === 'coauthors' && (isOwner || isAdmin) && (
        <div className={styles.content}>
          <h2 className={styles.sectionTitle}>Соавторы курса</h2>
          <div className={styles.inlineFormCard}>
            <input value={coAuthorEmail} onChange={e => setCoAuthorEmail(e.target.value)} className={styles.inlineInput} placeholder="Email преподавателя" />
            <p className={styles.permSectionLabel}>Права соавтора</p>
            <div className={styles.permGrid}>
              <label
                className={`${styles.permCard} ${styles.permCardFull} ${coAuthorPerms.fullAccess ? styles.permCardActive : ''}`}
              >
                <input
                  type="checkbox"
                  className={styles.permCheckbox}
                  checked={coAuthorPerms.fullAccess}
                  onChange={e => setCoAuthorPerms({ ...coAuthorPerms, fullAccess: e.target.checked })}
                />
                <span className={styles.permCardBody}>
                  <span className={styles.permCardTitle}>{COAUTHOR_PERM_HINTS.fullAccess.title}</span>
                  <span className={styles.permCardHint}>{COAUTHOR_PERM_HINTS.fullAccess.hint}</span>
                </span>
              </label>
              {!coAuthorPerms.fullAccess && (
                <>
                  {(['canManageModules', 'canManageLessons', 'canManageTests', 'canManageAssignments', 'canEnrollStudents', 'canIntegrate'] as const).map((key) => {
                    const meta = COAUTHOR_PERM_HINTS[key];
                    return (
                      <label
                        key={key}
                        className={`${styles.permCard} ${coAuthorPerms[key] ? styles.permCardActive : ''}`}
                      >
                        <input
                          type="checkbox"
                          className={styles.permCheckbox}
                          checked={coAuthorPerms[key]}
                          onChange={e => setCoAuthorPerms({ ...coAuthorPerms, [key]: e.target.checked })}
                        />
                        <span className={styles.permCardBody}>
                          <span className={styles.permCardTitle}>{meta.title}</span>
                          <span className={styles.permCardHint}>{meta.hint}</span>
                        </span>
                      </label>
                    );
                  })}
                </>
              )}
            </div>
            <button onClick={handleAddCoAuthor} disabled={!coAuthorEmail.trim() || actionLoading === 'coauthor'} className={styles.saveBtn}>Добавить соавтора</button>
          </div>

          {course.coAuthors && course.coAuthors.length > 0 ? (
            <div className={styles.coAuthorsList}>
              {course.coAuthors.map((ca: CourseCoAuthor) => (
                <div key={ca.id} className={styles.coAuthorItem}>
                  <div className={styles.coAuthorInfo}>
                    <span className={styles.coAuthorName}>{ca.user.firstName} {ca.user.lastName}</span>
                    <span className={styles.coAuthorEmail}>{ca.user.email}</span>
                    <div className={styles.permTags}>
                      {ca.fullAccess ? <span className={styles.permTag}>Все права</span> : (
                        <>
                          {ca.canManageModules && <span className={styles.permTag}>Модули</span>}
                          {ca.canManageLessons && <span className={styles.permTag}>Уроки</span>}
                          {ca.canManageTests && <span className={styles.permTag}>Тесты</span>}
                          {ca.canManageAssignments && <span className={styles.permTag}>Задания</span>}
                          {ca.canEnrollStudents && <span className={styles.permTag}>Запись</span>}
                          {ca.canIntegrate && <span className={styles.permTag}>Интеграция</span>}
                        </>
                      )}
                    </div>
                  </div>
                  <button onClick={() => handleRemoveCoAuthor(ca.id)} disabled={actionLoading === ca.id} className={styles.deleteBtnSmall}>Удалить</button>
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.emptyLessons}>Соавторы не добавлены</p>
          )}
        </div>
      )}

      {/* Tab: Enrollment Requests */}
      {activeTab === 'requests' && canEnrollStudentsP && (
        <div className={styles.content}>
          <h2 className={styles.sectionTitle}>Запросы на запись</h2>
          {requests.length > 0 ? (
            <div className={styles.requestsList}>
              {requests.map(r => (
                <div key={r.id} className={styles.requestItem}>
                  <div className={styles.requestInfo}>
                    <span className={styles.requestName}>{r.user.firstName} {r.user.lastName}</span>
                    <span className={styles.requestEmail}>{r.user.email}</span>
                    <span className={`${styles.requestStatus} ${styles[`reqStatus_${r.status}`]}`}>{r.status === 'PENDING' ? 'Ожидает' : r.status === 'APPROVED' ? 'Одобрен' : 'Отклонён'}</span>
                  </div>
                  {r.status === 'PENDING' && (
                    <div className={styles.requestActions}>
                      <button onClick={() => handleApproveRequest(r.id)} disabled={actionLoading === r.id} className={styles.approveBtn}>Одобрить</button>
                      <button onClick={() => handleRejectRequest(r.id)} disabled={actionLoading === r.id} className={styles.rejectBtn}>Отклонить</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.emptyLessons}>Нет запросов на запись</p>
          )}
        </div>
      )}

      {/* Tab: Invitations */}
      {activeTab === 'invitations' && canEnrollStudentsP && (
        <div className={styles.content}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Приглашения</h2>
            <button onClick={handleCreateInvitation} disabled={actionLoading === 'invitation'} className={styles.addBtn}>+ Создать приглашение</button>
          </div>
          {invitations.length > 0 ? (
            <div className={styles.invitationsList}>
              {invitations.map(inv => (
                <div key={inv.id} className={`${styles.invitationItem} ${inv.isUsed ? styles.invitationUsed : ''}`}>
                  <div className={styles.invitationInfo}>
                    <code className={styles.invitationToken}>{`${window.location.origin}/invitations/${inv.token}`}</code>
                    <span className={styles.invitationMeta}>
                      {inv.isUsed ? (inv.usedBy ? `Использовано: ${inv.usedBy.firstName} ${inv.usedBy.lastName}` : 'Отклонено') : 'Активно'}
                    </span>
                  </div>
                  <div className={styles.invitationActions}>
                    {!inv.isUsed && <button onClick={() => copyInviteLink(inv.token)} className={styles.smallBtn}>Копировать</button>}
                    <button onClick={() => handleDeleteInvitation(inv.id)} disabled={actionLoading === inv.id} className={styles.deleteBtnSmall}>Удалить</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className={styles.emptyLessons}>Приглашения не созданы</p>
          )}
        </div>
      )}

      {/* Tab: Enroll students */}
      {activeTab === 'enroll' && canEnrollStudentsP && (
        <div className={styles.content}>
          <h2 className={styles.sectionTitle}>Запись студентов</h2>
          <div className={styles.enrollBlock}>
            <h3 className={styles.enrollSubtitle}>Записать по email</h3>
            <div className={styles.enrollRow}>
              <input value={enrollEmail} onChange={e => setEnrollEmail(e.target.value)} className={styles.inlineInput} placeholder="Email студента" />
              <button onClick={handleEnrollStudent} disabled={!enrollEmail.trim() || actionLoading === 'enrollStudent'} className={styles.saveBtn}>Записать</button>
            </div>
          </div>
          {groups.length > 0 && (
            <div className={styles.enrollBlock}>
              <h3 className={styles.enrollSubtitle}>Записать группу</h3>
              <div className={styles.enrollRow}>
                <select value={selectedGroup} onChange={e => setSelectedGroup(e.target.value)} className={styles.inlineInput}>
                  <option value="">Выберите группу</option>
                  {groups.map(g => (
                    <option key={g.id} value={g.id}>{g.name} ({g._count?.members ?? 0} участников)</option>
                  ))}
                </select>
                <button onClick={handleEnrollGroup} disabled={!selectedGroup || actionLoading === 'enrollGroup'} className={styles.saveBtn}>Записать группу</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab: Content */}
      {activeTab === 'content' && (
        <div className={styles.content}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Модули курса</h2>
            {canManageModulesP && (
              <div className={styles.sectionHeaderActions}>
                <button
                  onClick={handleSuggestStructure}
                  disabled={aiStructLoading || actionLoading === 'ai-structure'}
                  className={styles.aiStructBtn}
                >
                  ✨ {aiStructLoading ? 'Генерация...' : actionLoading === 'ai-structure' ? structProgress || 'Создание...' : 'Сгенерировать с ИИ'}
                </button>
                <button onClick={() => setShowModuleForm(!showModuleForm)} className={styles.addBtn}>
                  {showModuleForm ? 'Отмена' : '+ Добавить модуль'}
                </button>
              </div>
            )}
          </div>

          {canManage && (
            <div className={styles.aiControlPanel}>
              <div>
                <p className={styles.aiControlEyebrow}>AI-контекст курса</p>
                <h3 className={styles.aiControlTitle}>Нейронка видит весь учебный план перед генерацией</h3>
              </div>
              <div className={styles.aiContextStats}>
                <span>{courseContextStats.modules} модулей</span>
                <span>{courseContextStats.lessons} уроков</span>
                <span>{courseContextStats.tests} тестов</span>
                <span>{courseContextStats.assignments} заданий</span>
              </div>
            </div>
          )}

          {canManageModulesP && (
            <div className={styles.aiPromptField}>
              <label className={styles.aiPromptLabel}>Промпт для структуры курса</label>
              <textarea
                value={structurePrompt}
                onChange={e => setStructurePrompt(e.target.value)}
                className={styles.aiPromptTextarea}
                rows={3}
                placeholder="Контекст для ИИ: какой уровень студентов, какие темы добавить или не трогать, сколько практики, формат курса..."
              />
            </div>
          )}

          {showStructPanel && (
            <div className={styles.aiStructPanel}>
              <div className={styles.aiStructPanelHeader}>
                <span className={styles.aiStructPanelTitle}>✨ Варианты структуры</span>
                <button onClick={() => setShowStructPanel(false)} className={styles.aiStructPanelClose}>✕</button>
              </div>
              {aiStructLoading ? (
                <div className={styles.aiStructLoading}><div className={styles.spinner} /><span>ИИ генерирует структуру...</span></div>
              ) : aiStructures.length === 0 ? (
                <div className={styles.aiStructEmpty}>Не удалось получить предложения. Попробуйте ещё раз.</div>
              ) : (
                <div className={styles.aiStructVariants}>
                  {aiStructures.map((struct, si) => (
                    <div key={si} className={styles.aiStructVariant}>
                      <div className={styles.aiStructVariantHead}>
                        <span className={styles.aiStructVariantLabel}>Вариант {si + 1}: {struct.label}</span>
                        <span className={styles.aiStructVariantMeta}>
                          {struct.modules.length} модулей · {struct.modules.reduce((s, m) => s + m.lessons.length, 0)} уроков
                        </span>
                        <button onClick={() => handleApplyStructure(struct)} className={styles.aiStructPickBtn}>Применить</button>
                      </div>
                      <div className={styles.aiStructVariantBody}>
                        {struct.modules.map((mod, mi) => (
                          <div key={mi} className={styles.aiStructModule}>
                            <div className={styles.aiStructModuleHead}>
                              <span className={styles.aiStructModuleNum}>{mi + 1}</span>
                              <strong>{mod.title}</strong>
                              {mod.description && <span className={styles.aiStructModuleDesc}> – {mod.description}</span>}
                            </div>
                            <div className={styles.aiStructItems}>
                              {mod.lessons.map((les, li) => (
                                <div key={li} className={styles.aiStructLesson}>📄 {les.title}{les.testTopic && <span className={styles.aiStructTestTag}>Тест: {les.testTopic}</span>}</div>
                              ))}
                              {mod.assignmentTopic && <div className={styles.aiStructLesson}>📝 <em>{mod.assignmentTopic}</em></div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {!aiStructLoading && aiStructures.length > 0 && (
                <div className={styles.aiStructFooter}>
                  <button onClick={handleSuggestStructure} className={styles.aiStructRegenBtn}>🔄 Заново</button>
                  <button onClick={() => setShowStructPanel(false)} className={styles.aiStructCloseBtn}>Закрыть</button>
                </div>
              )}
            </div>
          )}

          {showModuleForm && canManageModulesP && (
            <div className={styles.inlineFormCard}>
              <input value={moduleTitle} onChange={e => setModuleTitle(e.target.value)} className={styles.inlineInput} placeholder="Название модуля" />
              <textarea value={moduleDescription} onChange={e => setModuleDescription(e.target.value)} className={styles.inlineTextarea} placeholder="Описание (необязательно)" rows={2} />
              <button onClick={handleAddModule} disabled={!moduleTitle.trim() || actionLoading === 'module'} className={styles.saveBtn}>Создать модуль</button>
            </div>
          )}

          {course.modules && course.modules.length > 0 ? (
            <div className={styles.modules}>
              {course.modules.map((module: ModuleType, index: number) => (
                <div key={module.id} className={styles.module}>
                  <div className={styles.moduleHeader}>
                    <h3 className={styles.moduleTitle}>Модуль {index + 1}: {module.title}</h3>
                    {module.description && <p className={styles.moduleDescription}>{module.description}</p>}
                    {canManageModulesP && (
                      <button onClick={() => handleDeleteModule(module.id)} disabled={actionLoading === module.id} className={styles.deleteBtnSmall}>Удалить</button>
                    )}
                  </div>

                  <div className={styles.lessons}>
                    {module.lessons && module.lessons.length > 0 ? module.lessons.map((lesson, li) => (
                      <div key={lesson.id} className={styles.lesson}>
                        <div className={styles.lessonInfo}>
                          <h4 className={styles.lessonTitle}>Урок {li + 1}: {lesson.title}</h4>
                          {lesson.tests && lesson.tests.length > 0 && (
                            <div className={styles.lessonTests}>
                              {lesson.tests.map(test => (
                                <span key={test.id} className={`${styles.testBadge} ${test.status === 'PUBLISHED' ? styles.testPublished : styles.testDraft}`}>
                                  {test.title} ({test.status === 'PUBLISHED' ? 'Доступен' : 'Черновик'})
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className={styles.lessonActions}>
                          {canManage ? (
                            <>
                              <button onClick={() => navigate(`/lessons/${lesson.id}`)} className={styles.smallBtn}>Открыть</button>
                              {canManageTestsP && (!lesson.tests || lesson.tests.length === 0) && (
                                <button onClick={() => { setShowTestForm(lesson.id); setTestTitle(''); }} className={styles.smallBtn}>+ Тест</button>
                              )}
                              {lesson.tests && lesson.tests.length > 0 && canManageTestsP && (
                                <button
                                  onClick={() => {
                                    const questionsPath = `/tests/${lesson.tests![0].id}/questions`;
                                    const trail = course ? makeCourseTrail(course) : { returnTo: id ? `/courses/${id}` : '/courses', returnLabel: 'Вернуться к курсу', breadcrumbs: [{ label: 'Курсы', to: '/courses' }] };
                                    saveNavigationTrail(questionsPath, trail);
                                    navigate(questionsPath, { state: trail });
                                  }}
                                  className={styles.smallBtn}
                                >
                                  Вопросы
                                </button>
                              )}
                              {lesson.tests?.filter(t => t.status === 'PUBLISHED').map(test => (
                                <button key={test.id} onClick={() => navigate(`/tests/${test.id}/take`)} className={styles.smallBtnAccent}>Пройти тест</button>
                              ))}
                              {canManageLessonsP && (
                                <button onClick={() => handleDeleteLesson(lesson.id)} disabled={actionLoading === lesson.id} className={styles.deleteBtnSmall}>Удалить</button>
                              )}
                            </>
                          ) : (isEnrolled || canManage) ? (
                            <>
                              <button onClick={() => navigate(`/lessons/${lesson.id}`)} className={styles.smallBtn}>Перейти к уроку</button>
                              {lesson.tests?.filter(t => t.status === 'PUBLISHED').map(test => (
                                <button key={test.id} onClick={() => navigate(`/tests/${test.id}/take`)} className={styles.smallBtnAccent}>Пройти тест</button>
                              ))}
                            </>
                          ) : null}
                        </div>
                        {showTestForm === lesson.id && canManageTestsP && (
                          <div className={styles.inlineFormSmall}>
                            <input value={testTitle} onChange={e => setTestTitle(e.target.value)} className={styles.inlineInput} placeholder="Название теста" />
                            <div className={styles.inlineActions}>
                              <button onClick={() => handleAddTest(lesson.id)} disabled={!testTitle.trim() || actionLoading === 'test'} className={styles.saveBtn}>Создать</button>
                              <button onClick={() => setShowTestForm(null)} className={styles.cancelBtn}>Отмена</button>
                            </div>
                          </div>
                        )}
                      </div>
                    )) : (
                      <p className={styles.emptyLessons}>Уроки ещё не добавлены</p>
                    )}

                    {module.assignments && module.assignments.length > 0 && (
                      <div className={styles.assignmentsList}>
                        {module.assignments.map((assignment) => (
                          <div key={assignment.id} className={styles.assignmentBlock}>
                            <div className={styles.assignmentItem}>
                              <div className={styles.assignmentInfo}>
                                <span className={styles.assignmentIcon}>📋</span>
                                <div>
                                  <h4 className={styles.assignmentTitle}>{assignment.title}</h4>
                                  <span className={styles.assignmentMeta}>
                                    {assignment.responseType === 'TEXT_WITH_FILE' ? 'Текст + файл' : 'Только файл'}
                                    {assignment._count && ` · ${assignment._count.submissions} сдач`}
                                  </span>
                                </div>
                              </div>
                              <div className={styles.lessonActions}>
                                <button onClick={() => navigate(`/assignments/${assignment.id}`)} className={styles.smallBtn}>
                                  {canManage ? 'Открыть' : 'Перейти'}
                                </button>
                                {canManageAssignmentsP && (
                                  <>
                                    <button onClick={() => startEditAssignment(assignment)} className={styles.smallBtn}>
                                      Редактировать
                                    </button>
                                    <button onClick={() => handleDeleteAssignment(assignment.id)} disabled={actionLoading === assignment.id} className={styles.deleteBtnSmall}>Удалить</button>
                                  </>
                                )}
                              </div>
                            </div>
                            {editingAssignmentId === assignment.id && canManageAssignmentsP && (
                              <div className={styles.assignmentEditForm}>
                                <input value={editAssignmentTitle} onChange={e => setEditAssignmentTitle(e.target.value)} className={styles.inlineInput} placeholder="Название задания" />
                                <textarea value={editAssignmentDescription} onChange={e => setEditAssignmentDescription(e.target.value)} className={styles.inlineTextarea} placeholder="Описание задания" rows={3} />
                                <p className={styles.assignTypeLabel}>Формат ответа студента</p>
                                <div className={styles.assignTypeRow} role="radiogroup" aria-label="Формат ответа">
                                  <label className={`${styles.assignTypeOption} ${editAssignmentType === AssignmentResponseType.TEXT_WITH_FILE ? styles.assignTypeOptionActive : ''}`}>
                                    <input
                                      type="radio"
                                      name={`editAssignType-${assignment.id}`}
                                      className={styles.privacyRadio}
                                      checked={editAssignmentType === AssignmentResponseType.TEXT_WITH_FILE}
                                      onChange={() => setEditAssignmentType(AssignmentResponseType.TEXT_WITH_FILE)}
                                    />
                                    <span className={styles.assignTypeText}>
                                      <span className={styles.assignTypeTitle}>Текст + файл</span>
                                      <span className={styles.assignTypeHint}>Текстовый ответ и вложения</span>
                                    </span>
                                  </label>
                                  <label className={`${styles.assignTypeOption} ${editAssignmentType === AssignmentResponseType.FILE_ONLY ? styles.assignTypeOptionActive : ''}`}>
                                    <input
                                      type="radio"
                                      name={`editAssignType-${assignment.id}`}
                                      className={styles.privacyRadio}
                                      checked={editAssignmentType === AssignmentResponseType.FILE_ONLY}
                                      onChange={() => setEditAssignmentType(AssignmentResponseType.FILE_ONLY)}
                                    />
                                    <span className={styles.assignTypeText}>
                                      <span className={styles.assignTypeTitle}>Только файл</span>
                                      <span className={styles.assignTypeHint}>Ответ только вложениями</span>
                                    </span>
                                  </label>
                                </div>
                                <div className={styles.inlineActions}>
                                  <button onClick={() => handleUpdateAssignment(assignment.id)} disabled={!editAssignmentTitle.trim() || actionLoading === `assignment-${assignment.id}`} className={styles.saveBtn}>
                                    {actionLoading === `assignment-${assignment.id}` ? 'Сохранение...' : 'Сохранить'}
                                  </button>
                                  <button onClick={cancelEditAssignment} className={styles.cancelBtn}>Отмена</button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {canManage && (
                      <div className={styles.moduleAddActions}>
                        {showLessonForm === module.id ? (
                          <div className={styles.lessonFormCard}>
                            <div className={styles.lessonTitleRow}>
                              <input value={lessonTitle} onChange={e => setLessonTitle(e.target.value)} className={styles.inlineInput} placeholder="Название урока" />
                              <button
                                onClick={handleSuggestLessonTitles}
                                disabled={!lessonTitle.trim() || aiLessonTitleLoading}
                                className={styles.aiSmallBtn}
                                title="Улучшить название с ИИ"
                              >
                                ✨ {aiLessonTitleLoading ? '...' : 'Улучшить'}
                              </button>
                            </div>
                            {showLessonTitlePanel && (
                              <div className={styles.aiSuggestDropdown}>
                                {aiLessonTitleLoading ? (
                                  <div className={styles.aiStructLoading}><div className={styles.spinner} /><span>Генерация...</span></div>
                                ) : aiLessonTitles.length > 0 ? (
                                  <>
                                    {aiLessonTitles.map((t, i) => (
                                      <button key={i} className={styles.aiSuggestItem} onClick={() => { setLessonTitle(t); setShowLessonTitlePanel(false); }}>
                                        <span className={styles.aiSuggestNum}>{i + 1}</span> {t}
                                      </button>
                                    ))}
                                    <button className={styles.aiStructCloseBtn} onClick={() => setShowLessonTitlePanel(false)}>Оставить как есть</button>
                                  </>
                                ) : (
                                  <div className={styles.aiStructEmpty}>Не удалось получить предложения</div>
                                )}
                              </div>
                            )}
                            <div className={styles.aiRow}>
                              <div className={styles.aiModeGroup} role="radiogroup" aria-label="Режим генерации урока">
                                {([
                                  ['deep', 'Глубоко'],
                                  ['balanced', 'Баланс'],
                                  ['practice', 'Практика'],
                                ] as const).map(([mode, label]) => (
                                  <button
                                    key={mode}
                                    type="button"
                                    onClick={() => setLessonAIMode(mode)}
                                    className={`${styles.aiModeBtn} ${lessonAIMode === mode ? styles.aiModeBtnActive : ''}`}
                                  >
                                    {label}
                                  </button>
                                ))}
                              </div>
                              <textarea
                                value={lessonAIBrief}
                                onChange={e => setLessonAIBrief(e.target.value)}
                                className={styles.aiBriefInput}
                                rows={2}
                                placeholder="Промпт для ИИ: аудитория, глубина, практические кейсы, ограничения, стиль объяснения..."
                              />
                              <button onClick={handleAIGenerateContent} disabled={!lessonTitle.trim() || aiGenerating} className={styles.aiBtn}>
                                {aiGenerating ? 'AI генерирует с контекстом курса...' : 'Сгенерировать полный урок AI'}
                              </button>
                            </div>
                            <RichTextEditor content={lessonContent} onChange={setLessonContent} onImageUpload={handleImageUpload} placeholder="Содержание урока..." />
                            <div className={styles.inlineActions}>
                              <button onClick={() => handleAddLesson(module.id)} disabled={!lessonTitle.trim() || actionLoading === 'lesson'} className={styles.saveBtn}>Создать урок</button>
                              <button onClick={() => { setShowLessonForm(null); setLessonTitle(''); setLessonContent(''); }} className={styles.cancelBtn}>Отмена</button>
                            </div>
                          </div>
                        ) : showAssignmentForm === module.id ? (
                          <div className={styles.inlineFormCard}>
                            <input value={assignmentTitle} onChange={e => setAssignmentTitle(e.target.value)} className={styles.inlineInput} placeholder="Название задания" />
                            <textarea value={assignmentDescription} onChange={e => setAssignmentDescription(e.target.value)} className={styles.inlineTextarea} placeholder="Описание задания" rows={3} />
                            <p className={styles.assignTypeLabel}>Формат ответа студента</p>
                            <div className={styles.assignTypeRow} role="radiogroup" aria-label="Формат ответа">
                              <label className={`${styles.assignTypeOption} ${assignmentType === AssignmentResponseType.TEXT_WITH_FILE ? styles.assignTypeOptionActive : ''}`}>
                                <input
                                  type="radio"
                                  name={`assignType-${module.id}`}
                                  className={styles.privacyRadio}
                                  checked={assignmentType === AssignmentResponseType.TEXT_WITH_FILE}
                                  onChange={() => setAssignmentType(AssignmentResponseType.TEXT_WITH_FILE)}
                                />
                                <span className={styles.assignTypeText}>
                                  <span className={styles.assignTypeTitle}>Текст + файл</span>
                                  <span className={styles.assignTypeHint}>Текстовый ответ и вложения</span>
                                </span>
                              </label>
                              <label className={`${styles.assignTypeOption} ${assignmentType === AssignmentResponseType.FILE_ONLY ? styles.assignTypeOptionActive : ''}`}>
                                <input
                                  type="radio"
                                  name={`assignType-${module.id}`}
                                  className={styles.privacyRadio}
                                  checked={assignmentType === AssignmentResponseType.FILE_ONLY}
                                  onChange={() => setAssignmentType(AssignmentResponseType.FILE_ONLY)}
                                />
                                <span className={styles.assignTypeText}>
                                  <span className={styles.assignTypeTitle}>Только файл</span>
                                  <span className={styles.assignTypeHint}>Ответ только вложениями</span>
                                </span>
                              </label>
                            </div>
                            <div className={styles.inlineActions}>
                              <button onClick={() => handleAddAssignment(module.id)} disabled={!assignmentTitle.trim() || actionLoading === 'assignment'} className={styles.saveBtn}>Создать задание</button>
                              <button onClick={() => setShowAssignmentForm(null)} className={styles.cancelBtn}>Отмена</button>
                            </div>
                          </div>
                        ) : (
                          <div className={styles.addButtonsRow}>
                            {canManageLessonsP && (
                              <button onClick={() => { setShowLessonForm(module.id); setLessonTitle(''); setLessonContent(''); }} className={styles.addLessonBtn}>
                                + Добавить урок
                              </button>
                            )}
                            {canManageAssignmentsP && (
                              <button onClick={() => { setEditingAssignmentId(null); setShowAssignmentForm(module.id); setAssignmentTitle(''); setAssignmentDescription(''); setAssignmentType(AssignmentResponseType.TEXT_WITH_FILE); }} className={styles.addAssignmentBtn}>
                                + Добавить задание
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.empty}>
              <h3>Модули не добавлены</h3>
              <p>{canManage ? 'Добавьте первый модуль, чтобы начать наполнять курс' : 'Преподаватель ещё не добавил модули.'}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CourseDetailsPage;
