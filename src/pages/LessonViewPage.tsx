import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { coursesApi, uploadsApi, aiApi } from '../api/client';
import RichTextEditor from '../components/RichTextEditor';
import { functionalStorage } from '../utils/privacyStorage';
import { makeLessonTrail } from '../utils/navigationTrail';
import styles from './LessonViewPage.module.css';

interface Attachment {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  createdAt: string;
}

interface LessonData {
  id: string;
  title: string;
  content: string;
  order: number;
  moduleId: string;
  moduleName: string;
  courseId: string;
  courseName: string;
  isCompleted?: boolean;
  tests: {
    id: string;
    title: string;
    description?: string;
    status: string;
    questionsCount: number;
    userAttempts?: number;
    bestScore?: number;
  }[];
  prevLesson?: { id: string; title: string };
  nextLesson?: { id: string; title: string };
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

function getFileIcon(mimeType: string): string {
  if (mimeType.startsWith('image/')) return '🖼️';
  if (mimeType.startsWith('video/')) return '🎬';
  if (mimeType.includes('pdf')) return '📄';
  if (mimeType.includes('word') || mimeType.includes('document')) return '📝';
  if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return '📊';
  if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return '📑';
  return '📎';
}

const BACKEND_URL = '';

const LessonViewPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const aiDraftKey = `lesson-content-ai-draft-v1-${lessonId || 'unknown'}`;
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [editTitle, setEditTitle] = useState('');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiTitleSuggestions, setAiTitleSuggestions] = useState<string[]>([]);
  const [aiTitleLoading, setAiTitleLoading] = useState(false);
  const [showTitleSuggestions, setShowTitleSuggestions] = useState(false);
  const [lessonAIPrompt, setLessonAIPrompt] = useState('');
  const [lightboxImage, setLightboxImage] = useState<Attachment | null>(null);

  const isTeacher = user?.role === UserRole.TEACHER;
  const isAdmin = user?.role === UserRole.ADMIN;
  const canManage = isTeacher || isAdmin;

  const writeAiDraft = useCallback((patch: Record<string, unknown>) => {
    try {
      const raw = functionalStorage.getItem(aiDraftKey);
      const prev = raw ? JSON.parse(raw) : {};
      functionalStorage.setItem(aiDraftKey, JSON.stringify({ ...prev, ...patch, updatedAt: Date.now() }));
    } catch { /* ignore draft storage errors */ }
  }, [aiDraftKey]);

  const fetchLesson = useCallback(async () => {
    if (!lessonId) return;
    try {
      const response = await coursesApi.getLesson(lessonId);
      setLesson(response.data);
      try {
        const rawDraft = functionalStorage.getItem(aiDraftKey);
        const draft = rawDraft ? JSON.parse(rawDraft) : null;
        const hasActiveDraft = draft?.generationStatus === 'running' || draft?.generationStatus === 'done';
        if (hasActiveDraft && typeof draft.editContent === 'string') {
          setEditContent(draft.editContent);
          setIsEditing(true);
          setAiGenerating(Boolean(draft.aiGenerating));
          setLessonAIPrompt(draft.lessonAIPrompt || '');
        } else {
          setEditContent(response.data.content || '');
        }
      } catch {
        setEditContent(response.data.content || '');
      }
    } catch {
      setError('Не удалось загрузить урок');
    } finally {
      setIsLoading(false);
    }
  }, [aiDraftKey, lessonId]);

  const fetchAttachments = useCallback(async () => {
    if (!lessonId) return;
    try {
      const res = await uploadsApi.getAttachments(lessonId);
      setAttachments(res.data);
    } catch { /* no attachments */ }
  }, [lessonId]);

  useEffect(() => { fetchLesson(); fetchAttachments(); }, [fetchLesson, fetchAttachments]);

  const handleMarkComplete = async () => {
    if (!lessonId || !lesson) return;
    setIsCompleting(true);
    try {
      await coursesApi.completeLesson(lessonId);
      setLesson({ ...lesson, isCompleted: true });
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    } catch { /* ignore */ }
    finally { setIsCompleting(false); }
  };

  const handleSaveContent = async () => {
    if (!lessonId) return;
    setIsSaving(true);
    try {
      await coursesApi.updateLesson(lessonId, { content: editContent });
      functionalStorage.removeItem(aiDraftKey);
      setIsEditing(false);
      await fetchLesson();
    } catch { setError('Ошибка сохранения'); }
    finally { setIsSaving(false); }
  };

  const handleImageUpload = useCallback(async (file: File): Promise<string> => {
    const res = await uploadsApi.uploadImage(file);
    return res.data.url;
  }, []);

  const handleAIGenerateContent = async () => {
    if (!lesson) return;
    setAiGenerating(true);
    writeAiDraft({
      aiGenerating: true,
      generationStatus: 'running',
      isEditing: true,
      editContent,
      lessonTitle: lesson.title,
      lessonId: lesson.id,
      courseId: lesson.courseId,
      lessonAIPrompt,
    });
    try {
      const res = await aiApi.generateLessonContent(
        lesson.title,
        `Текущий модуль: ${lesson.moduleName}. Обнови материал с учётом места урока в курсе и уже существующих тестов.`,
        { courseId: lesson.courseId, lessonId: lesson.id, prompt: lessonAIPrompt || undefined },
      );
      const content = res.data.content || '';
      setEditContent(content);
      writeAiDraft({
        aiGenerating: false,
        generationStatus: 'done',
        isEditing: true,
        editContent: content,
        lessonTitle: lesson.title,
        lessonId: lesson.id,
        courseId: lesson.courseId,
        lessonAIPrompt,
      });
    } catch {
      writeAiDraft({ aiGenerating: false, generationStatus: 'error', isEditing: true });
      setError('Ошибка генерации контента AI');
    }
    finally { setAiGenerating(false); }
  };

  const handleSuggestTitle = async () => {
    if (!lesson || !editTitle.trim()) return;
    setAiTitleLoading(true);
    setShowTitleSuggestions(true);
    setAiTitleSuggestions([]);
    try {
      const res = await aiApi.suggestTitles(editTitle, editTitle);
      setAiTitleSuggestions(res.data.titles);
    } catch { setAiTitleSuggestions([]); }
    setAiTitleLoading(false);
  };

  const handleSaveTitle = async () => {
    if (!lessonId || !editTitle.trim()) return;
    setIsSaving(true);
    try {
      await coursesApi.updateLesson(lessonId, { title: editTitle });
      setIsEditingTitle(false);
      await fetchLesson();
    } catch { setError('Ошибка сохранения названия'); }
    finally { setIsSaving(false); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !lessonId) return;
    setIsUploading(true);
    try {
      await uploadsApi.attachToLesson(lessonId, file);
      await fetchAttachments();
    } catch { setError('Ошибка загрузки файла'); }
    finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAttachment = async (id: string) => {
    if (!confirm('Удалить файл?')) return;
    try {
      await uploadsApi.deleteAttachment(id);
      setAttachments(prev => prev.filter(a => a.id !== id));
    } catch { setError('Ошибка удаления файла'); }
  };

  if (isLoading) {
    return <div className={styles.loading}><div className={styles.spinner} /><p>Загрузка урока...</p></div>;
  }

  if (error && !lesson) {
    return (
      <div className={styles.container}>
        <div className={styles.errorCard}>
          <h2>Урок не найден</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>Вернуться к курсам</button>
        </div>
      </div>
    );
  }

  if (!lesson) return null;

  const images = attachments.filter(a => a.mimeType.startsWith('image/'));
  const videos = attachments.filter(a => a.mimeType.startsWith('video/'));
  const documents = attachments.filter(a => !a.mimeType.startsWith('image/') && !a.mimeType.startsWith('video/'));

  return (
    <div className={styles.container}>
      {showConfetti && <div className={styles.confetti} />}

      <div className={styles.topBar}>
        <div className={styles.breadcrumb}>
          <Link to={`/courses/${lesson.courseId}`} className={styles.backToCourseBtn}>К курсу</Link>
          <Link to="/courses" className={styles.breadcrumbLink}>Курсы</Link>
          <span className={styles.breadcrumbSep}>/</span>
          <Link to={`/courses/${lesson.courseId}`} className={styles.breadcrumbLink}>{lesson.courseName}</Link>
          <span className={styles.breadcrumbSep}>/</span>
          <span className={styles.breadcrumbCurrent}>{lesson.moduleName}</span>
        </div>
        <div className={styles.progressIndicator}>
          {lesson.isCompleted
            ? <span className={styles.completedBadge}>Пройден</span>
            : <span className={styles.inProgressBadge}>В процессе</span>}
        </div>
      </div>

      <div className={styles.mainGrid}>
        <article className={styles.lessonArticle}>
          <header className={styles.lessonHeader}>
            <div className={styles.lessonNumber}>Урок {lesson.order}</div>
            {isEditingTitle && canManage ? (
              <div className={styles.titleEditRow}>
                <input value={editTitle} onChange={e => setEditTitle(e.target.value)} className={styles.titleEditInput} />
                <button onClick={handleSuggestTitle} disabled={!editTitle.trim() || aiTitleLoading} className={styles.aiSmallBtn}>
                  ✨ {aiTitleLoading ? '...' : 'Улучшить'}
                </button>
                <button onClick={handleSaveTitle} disabled={isSaving || !editTitle.trim()} className={styles.saveContentBtn}>
                  {isSaving ? '...' : '✓'}
                </button>
                <button onClick={() => setIsEditingTitle(false)} className={styles.cancelContentBtn}>✕</button>
                {showTitleSuggestions && (
                  <div className={styles.titleSuggestDropdown}>
                    {aiTitleLoading ? (
                      <div className={styles.titleSuggestLoading}><div className={styles.spinner} /> Генерация...</div>
                    ) : aiTitleSuggestions.length > 0 ? (
                      <>
                        {aiTitleSuggestions.map((t, i) => (
                          <button key={i} className={styles.titleSuggestItem} onClick={() => { setEditTitle(t); setShowTitleSuggestions(false); }}>
                            {i + 1}. {t}
                          </button>
                        ))}
                        <button className={styles.titleSuggestClose} onClick={() => setShowTitleSuggestions(false)}>Оставить как есть</button>
                      </>
                    ) : (
                      <div className={styles.titleSuggestLoading}>Не удалось</div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <h1 className={styles.lessonTitle} onClick={() => { if (canManage) { setEditTitle(lesson.title); setIsEditingTitle(true); } }} style={canManage ? { cursor: 'pointer' } : undefined} title={canManage ? 'Нажмите для редактирования' : undefined}>
                {lesson.title}
              </h1>
            )}
            {canManage && (
              <div className={styles.lessonHeaderActions}>
                <Link
                  to={`/lessons/${lesson.id}/create-test`}
                  state={makeLessonTrail(lesson)}
                  className={styles.createTestBtn}
                >
                  + Создать тест
                </Link>
                <button onClick={() => { setIsEditing(!isEditing); setEditContent(lesson.content || ''); }} className={styles.editContentBtn}>
                  {isEditing ? 'Отменить' : 'Редактировать'}
                </button>
              </div>
            )}
          </header>

          {isEditing && canManage ? (
            <div className={styles.editorSection}>
              <div className={styles.editorAiBar}>
                <textarea
                  value={lessonAIPrompt}
                  onChange={e => {
                    setLessonAIPrompt(e.target.value);
                    writeAiDraft({ lessonAIPrompt: e.target.value });
                  }}
                  className={styles.aiPromptInput}
                  rows={2}
                  placeholder="Промпт для ИИ: что учесть при генерации, нужный контекст, стиль, ограничения..."
                />
                <button onClick={handleAIGenerateContent} disabled={aiGenerating} className={styles.aiGenBtn}>
                  ✨ {aiGenerating ? 'Генерация...' : editContent.trim() ? 'Перегенерировать контент с ИИ' : 'Сгенерировать контент с ИИ'}
                </button>
              </div>
              <RichTextEditor content={editContent} onChange={setEditContent} onImageUpload={handleImageUpload} />
              <div className={styles.editorActions}>
                <button onClick={handleSaveContent} disabled={isSaving} className={styles.saveContentBtn}>
                  {isSaving ? 'Сохранение...' : 'Сохранить'}
                </button>
                <button onClick={() => setIsEditing(false)} className={styles.cancelContentBtn}>Отмена</button>
              </div>
            </div>
          ) : (
            <div className={styles.lessonBody} dangerouslySetInnerHTML={{ __html: lesson.content || '<p>Содержание урока пока не добавлено.</p>' }} />
          )}

          {/* Attachments */}
          {(attachments.length > 0 || canManage) && (
            <div className={styles.attachmentsSection}>
              <div className={styles.attachmentsHeader}>
                <h2 className={styles.attachmentsTitle}>Материалы урока</h2>
                {canManage && (
                  <label className={styles.uploadBtn}>
                    {isUploading ? 'Загрузка...' : '+ Загрузить файл'}
                    <input ref={fileInputRef} type="file" onChange={handleFileUpload} style={{ display: 'none' }} accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx" />
                  </label>
                )}
              </div>

              {images.length > 0 && (
                <div className={styles.imageGallery}>
                  {images.map(img => (
                    <div key={img.id} className={styles.imageItem}>
                      <img
                        src={`${BACKEND_URL}${img.url}`}
                        alt={img.originalName}
                        className={styles.galleryImage}
                        onClick={() => setLightboxImage(img)}
                      />
                      <div className={styles.imageActions}>
                        <a href={`${BACKEND_URL}${img.url}`} download className={styles.imgActionBtn} title="Скачать" onClick={e => e.stopPropagation()}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        </a>
                        {canManage && (
                          <button onClick={(e) => { e.stopPropagation(); handleDeleteAttachment(img.id); }} className={styles.imgActionBtn} title="Удалить">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        )}
                      </div>
                      <div className={styles.imageCaption}>
                        <span className={styles.imageName}>{img.originalName}</span>
                        <span className={styles.imageMeta}>{formatFileSize(img.size)} · {formatDate(img.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {videos.length > 0 && (
                <div className={styles.videoList}>
                  {videos.map(vid => (
                    <div key={vid.id} className={styles.videoItem}>
                      <video controls className={styles.videoPlayer} preload="metadata">
                        <source src={`${BACKEND_URL}${vid.url}`} type={vid.mimeType} />
                      </video>
                      <div className={styles.videoMeta}>
                        <div className={styles.videoMetaInfo}>
                          <span className={styles.videoName}>{vid.originalName}</span>
                          <span className={styles.fileSize}>{formatFileSize(vid.size)} · {formatDate(vid.createdAt)}</span>
                        </div>
                        <div className={styles.videoMetaActions}>
                          <a href={`${BACKEND_URL}${vid.url}`} download className={styles.downloadBtn}>Скачать</a>
                          {canManage && <button onClick={() => handleDeleteAttachment(vid.id)} className={styles.deleteFileBtn}>Удалить</button>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {documents.length > 0 && (
                <div className={styles.documentList}>
                  {documents.map(doc => (
                    <div key={doc.id} className={styles.documentItem}>
                      <span className={styles.docIcon}>{getFileIcon(doc.mimeType)}</span>
                      <div className={styles.docInfo}>
                        <a href={`${BACKEND_URL}${doc.url}`} target="_blank" rel="noopener noreferrer" className={styles.docLink}>{doc.originalName}</a>
                        <span className={styles.fileSize}>{formatFileSize(doc.size)} · {formatDate(doc.createdAt)}</span>
                      </div>
                      <div className={styles.docActions}>
                        <a href={`${BACKEND_URL}${doc.url}`} download className={styles.downloadBtn}>Скачать</a>
                        {canManage && <button onClick={() => handleDeleteAttachment(doc.id)} className={styles.deleteFileBtn}>Удалить</button>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {attachments.length === 0 && canManage && (
                <p className={styles.noAttachments}>Нет прикреплённых материалов. Загрузите файлы: изображения, видео, PDF, документы Office.</p>
              )}
            </div>
          )}

          {user?.role === UserRole.STUDENT && !lesson.isCompleted && (
            <div className={styles.completeSection}>
              <button onClick={handleMarkComplete} disabled={isCompleting} className={styles.completeBtn}>
                {isCompleting ? 'Сохранение...' : 'Отметить урок как пройденный'}
              </button>
            </div>
          )}

          <div className={styles.lessonNav}>
            {lesson.prevLesson ? (
              <Link to={`/lessons/${lesson.prevLesson.id}`} className={styles.navPrev}>
                <span className={styles.navLabel}>Предыдущий</span>
                <span className={styles.navTitle}>{lesson.prevLesson.title}</span>
              </Link>
            ) : <div />}
            {lesson.nextLesson && (
              <Link to={`/lessons/${lesson.nextLesson.id}`} className={styles.navNext}>
                <span className={styles.navLabel}>Следующий</span>
                <span className={styles.navTitle}>{lesson.nextLesson.title}</span>
              </Link>
            )}
          </div>
        </article>

        <aside className={styles.sidebar}>
          {lesson.tests.length > 0 && (
            <div className={styles.sidebarCard}>
              <h3 className={styles.sidebarTitle}>Тесты</h3>
              <div className={styles.testsList}>
                {lesson.tests.map(test => (
                  <div key={test.id} className={styles.testItem}>
                    <h4>{test.title}</h4>
                    <span className={styles.questionsCount}>{test.questionsCount} вопросов</span>
                    {test.bestScore !== undefined && (
                      <div className={styles.testScore}>Лучший: <strong>{test.bestScore}%</strong></div>
                    )}
                    <button onClick={() => navigate(`/tests/${test.id}/take`)} className={styles.testBtn} disabled={test.status !== 'PUBLISHED'}>
                      {test.userAttempts && test.userAttempts > 0 ? 'Пройти снова' : 'Начать тест'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className={styles.sidebarCard}>
            <h3 className={styles.sidebarTitle}>AI-Помощник</h3>
            <p className={styles.aiTeaser}>Не понимаете что-то? Спросите AI!</p>
            <button className={styles.aiChatBtn} onClick={() => window.dispatchEvent(new CustomEvent('openChat', { detail: { lessonTitle: lesson.title, courseTitle: lesson.courseName, lessonId: lesson.id, courseId: lesson.courseId } }))}>
              Спросить AI по уроку
            </button>
          </div>

          <div className={styles.sidebarCard}>
            <Link to={`/courses/${lesson.courseId}`} className={styles.courseLink}>К курсу</Link>
          </div>
        </aside>
      </div>

      {lightboxImage && (
        <div className={styles.lightboxOverlay} onClick={() => setLightboxImage(null)}>
          <div className={styles.lightboxContent} onClick={e => e.stopPropagation()}>
            <img src={`${BACKEND_URL}${lightboxImage.url}`} alt={lightboxImage.originalName} className={styles.lightboxImg} />
            <div className={styles.lightboxBar}>
              <div className={styles.lightboxInfo}>
                <span className={styles.lightboxName}>{lightboxImage.originalName}</span>
                <span className={styles.lightboxMeta}>{formatFileSize(lightboxImage.size)} · {formatDate(lightboxImage.createdAt)}</span>
              </div>
              <div className={styles.lightboxActions}>
                <a href={`${BACKEND_URL}${lightboxImage.url}`} download className={styles.lightboxBtn}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  Скачать
                </a>
                <button onClick={() => setLightboxImage(null)} className={styles.lightboxCloseBtn}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LessonViewPage;
