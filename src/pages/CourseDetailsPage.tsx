import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, CourseStatus, AssignmentResponseType, type Course, type Module as ModuleType } from '../types';
import { coursesApi, testsApi, uploadsApi, aiApi, assignmentsApi } from '../api/client';
import RichTextEditor from '../components/RichTextEditor';
import styles from './CourseDetailsPage.module.css';

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Черновик',
  PUBLISHED: 'Опубликован',
  ARCHIVED: 'В архиве',
};

const CourseDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [isEditingCourse, setIsEditingCourse] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const [showModuleForm, setShowModuleForm] = useState(false);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleDescription, setModuleDescription] = useState('');

  const [showLessonForm, setShowLessonForm] = useState<string | null>(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');

  const [showTestForm, setShowTestForm] = useState<string | null>(null);
  const [testTitle, setTestTitle] = useState('');

  const [showAssignmentForm, setShowAssignmentForm] = useState<string | null>(null);
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentDescription, setAssignmentDescription] = useState('');
  const [assignmentType, setAssignmentType] = useState<AssignmentResponseType>(AssignmentResponseType.TEXT_WITH_FILE);

  const [isEnrolling, setIsEnrolling] = useState(false);
  const [actionLoading, setActionLoading] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);

  const isTeacher = user?.role === UserRole.TEACHER;
  const isAdmin = user?.role === UserRole.ADMIN;
  const isOwner = course?.isOwner ?? false;
  const isEnrolled = course?.isEnrolled ?? false;
  const canManage = isOwner || isAdmin;

  const fetchCourse = useCallback(async () => {
    if (!id) return;
    try {
      const response = await coursesApi.getById(id);
      setCourse(response.data);
      setEditTitle(response.data.title);
      setEditDescription(response.data.description || '');
    } catch {
      setError('Курс не найден');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchCourse(); }, [fetchCourse]);

  const handleUpdateCourse = async () => {
    if (!id || !editTitle.trim()) return;
    setActionLoading('course');
    try {
      await coursesApi.update(id, { title: editTitle, description: editDescription });
      setIsEditingCourse(false);
      await fetchCourse();
    } catch { setError('Ошибка обновления курса'); }
    finally { setActionLoading(''); }
  };

  const handleUpdateStatus = async (status: CourseStatus) => {
    if (!id) return;
    setActionLoading('status');
    try {
      await coursesApi.updateStatus(id, status);
      await fetchCourse();
    } catch { setError('Ошибка смены статуса'); }
    finally { setActionLoading(''); }
  };

  const handleDeleteCourse = async () => {
    if (!id || !confirm('Удалить курс? Это действие необратимо.')) return;
    setActionLoading('delete');
    try {
      await coursesApi.delete(id);
      navigate('/courses');
    } catch { setError('Ошибка удаления'); }
    finally { setActionLoading(''); }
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

  const handleAddModule = async () => {
    if (!id || !moduleTitle.trim()) return;
    setActionLoading('module');
    try {
      const order = (course?.modules?.length || 0) + 1;
      await coursesApi.createModule(id, { title: moduleTitle, description: moduleDescription, order });
      setModuleTitle(''); setModuleDescription(''); setShowModuleForm(false);
      await fetchCourse();
    } catch { setError('Ошибка создания модуля'); }
    finally { setActionLoading(''); }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!confirm('Удалить модуль и все его уроки?')) return;
    setActionLoading(moduleId);
    try { await coursesApi.deleteModule(moduleId); await fetchCourse(); }
    catch { setError('Ошибка удаления модуля'); }
    finally { setActionLoading(''); }
  };

  const handleAddLesson = async (moduleId: string) => {
    if (!lessonTitle.trim()) return;
    setActionLoading('lesson');
    try {
      const mod = course?.modules?.find(m => m.id === moduleId);
      const order = (mod?.lessons?.length || 0) + 1;
      await coursesApi.createLesson(moduleId, { title: lessonTitle, content: lessonContent, order });
      setLessonTitle(''); setLessonContent(''); setShowLessonForm(null);
      await fetchCourse();
    } catch { setError('Ошибка создания урока'); }
    finally { setActionLoading(''); }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!confirm('Удалить урок?')) return;
    setActionLoading(lessonId);
    try { await coursesApi.deleteLesson(lessonId); await fetchCourse(); }
    catch { setError('Ошибка удаления урока'); }
    finally { setActionLoading(''); }
  };

  const handleImageUpload = useCallback(async (file: File): Promise<string> => {
    const res = await uploadsApi.uploadImage(file);
    return res.data.url;
  }, []);

  const handleAIGenerateContent = async () => {
    if (!lessonTitle.trim()) return;
    setAiGenerating(true);
    try {
      const res = await aiApi.generateLessonContent(lessonTitle);
      setLessonContent(res.data.content);
    } catch { setError('Ошибка генерации контента AI'); }
    finally { setAiGenerating(false); }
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
    } catch { setError('Ошибка создания задания'); }
    finally { setActionLoading(''); }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!confirm('Удалить задание?')) return;
    setActionLoading(assignmentId);
    try { await assignmentsApi.delete(assignmentId); await fetchCourse(); }
    catch { setError('Ошибка удаления задания'); }
    finally { setActionLoading(''); }
  };

  const handleAddTest = async (lessonId: string) => {
    if (!testTitle.trim()) return;
    setActionLoading('test');
    try {
      const res = await testsApi.create(lessonId, { title: testTitle });
      setTestTitle(''); setShowTestForm(null);
      navigate(`/tests/${res.data.id}/questions`);
    } catch { setError('Ошибка создания теста'); }
    finally { setActionLoading(''); }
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

  return (
    <div className={styles.container}>
      {error && <div className={styles.errorBanner}>{error}<button onClick={() => setError('')}>x</button></div>}

      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>Курсы</button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>{course.title}</span>
        </div>

        <div className={styles.titleRow}>
          {isEditingCourse && canManage ? (
            <div className={styles.inlineForm}>
              <input value={editTitle} onChange={e => setEditTitle(e.target.value)} className={styles.inlineInput} placeholder="Название курса" />
              <textarea value={editDescription} onChange={e => setEditDescription(e.target.value)} className={styles.inlineTextarea} placeholder="Описание курса" rows={3} />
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
        </div>

        {canManage && (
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

        {!canManage && !isEnrolled && user?.role === UserRole.STUDENT && course.status === CourseStatus.PUBLISHED && (
          <div className={styles.enrollSection}>
            <button onClick={handleEnroll} disabled={isEnrolling} className={styles.enrollBtn}>
              {isEnrolling ? 'Запись...' : 'Записаться на курс'}
            </button>
          </div>
        )}

        {isEnrolled && <div className={styles.enrolledBadge}>Вы записаны на этот курс</div>}
      </div>

      <div className={styles.content}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Модули курса</h2>
          {canManage && (
            <button onClick={() => setShowModuleForm(!showModuleForm)} className={styles.addBtn}>
              {showModuleForm ? 'Отмена' : '+ Добавить модуль'}
            </button>
          )}
        </div>

        {showModuleForm && canManage && (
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
                  {canManage && (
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
                            {(!lesson.tests || lesson.tests.length === 0) && (
                              <button onClick={() => { setShowTestForm(lesson.id); setTestTitle(''); }} className={styles.smallBtn}>+ Тест</button>
                            )}
                            {lesson.tests && lesson.tests.length > 0 && (
                              <button onClick={() => navigate(`/tests/${lesson.tests![0].id}/questions`)} className={styles.smallBtn}>Вопросы</button>
                            )}
                            <button onClick={() => handleDeleteLesson(lesson.id)} disabled={actionLoading === lesson.id} className={styles.deleteBtnSmall}>Удалить</button>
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
                      {showTestForm === lesson.id && canManage && (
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

                  {/* Assignments */}
                  {module.assignments && module.assignments.length > 0 && (
                    <div className={styles.assignmentsList}>
                      {module.assignments.map((assignment) => (
                        <div key={assignment.id} className={styles.assignmentItem}>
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
                            {canManage && (
                              <button onClick={() => handleDeleteAssignment(assignment.id)} disabled={actionLoading === assignment.id} className={styles.deleteBtnSmall}>Удалить</button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {canManage && (
                    <div className={styles.moduleAddActions}>
                      {showLessonForm === module.id ? (
                        <div className={styles.lessonFormCard}>
                          <input value={lessonTitle} onChange={e => setLessonTitle(e.target.value)} className={styles.inlineInput} placeholder="Название урока" />
                          <div className={styles.aiRow}>
                            <button onClick={handleAIGenerateContent} disabled={!lessonTitle.trim() || aiGenerating} className={styles.aiBtn}>
                              {aiGenerating ? 'AI генерирует...' : 'Сгенерировать контент AI'}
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
                          <div className={styles.radioGroup}>
                            <label className={styles.radioLabel}>
                              <input type="radio" checked={assignmentType === AssignmentResponseType.TEXT_WITH_FILE} onChange={() => setAssignmentType(AssignmentResponseType.TEXT_WITH_FILE)} />
                              Текст + файл
                            </label>
                            <label className={styles.radioLabel}>
                              <input type="radio" checked={assignmentType === AssignmentResponseType.FILE_ONLY} onChange={() => setAssignmentType(AssignmentResponseType.FILE_ONLY)} />
                              Только файл
                            </label>
                          </div>
                          <div className={styles.inlineActions}>
                            <button onClick={() => handleAddAssignment(module.id)} disabled={!assignmentTitle.trim() || actionLoading === 'assignment'} className={styles.saveBtn}>Создать задание</button>
                            <button onClick={() => setShowAssignmentForm(null)} className={styles.cancelBtn}>Отмена</button>
                          </div>
                        </div>
                      ) : (
                        <div className={styles.addButtonsRow}>
                          <button onClick={() => { setShowLessonForm(module.id); setLessonTitle(''); setLessonContent(''); }} className={styles.addLessonBtn}>
                            + Добавить урок
                          </button>
                          <button onClick={() => { setShowAssignmentForm(module.id); setAssignmentTitle(''); setAssignmentDescription(''); }} className={styles.addAssignmentBtn}>
                            + Добавить задание
                          </button>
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
    </div>
  );
};

export default CourseDetailsPage;
