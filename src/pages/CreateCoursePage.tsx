import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, EnrollmentType } from '../types';
import { coursesApi, aiApi, testsApi, assignmentsApi } from '../api/client';
import type { CourseStructureSuggestion } from '../api/client';
import { functionalStorage } from '../utils/privacyStorage';
import styles from './CreateCoursePage.module.css';

const ENROLLMENT_LABELS: Record<string, { label: string; desc: string }> = {
  OPEN: { label: 'Открытая запись', desc: 'Любой студент может записаться' },
  BY_REQUEST: { label: 'По запросу', desc: 'Студент отправляет запрос, преподаватель одобряет' },
  CLOSED: { label: 'Закрытая', desc: 'Только по приглашению или записи от преподавателя' },
};

const CreateCoursePage: React.FC = () => {
  const AI_DRAFT_KEY = 'create-course-ai-draft-v1';
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [structurePrompt, setStructurePrompt] = useState('');
  const [enrollmentType, setEnrollmentType] = useState<EnrollmentType>(EnrollmentType.OPEN);
  const [isEmbeddable, setIsEmbeddable] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  // AI titles
  const [aiTitles, setAiTitles] = useState<string[]>([]);
  const [aiTitlesLoading, setAiTitlesLoading] = useState(false);
  const [showTitleSuggestions, setShowTitleSuggestions] = useState(false);

  // AI descriptions
  const [aiDescriptions, setAiDescriptions] = useState<string[]>([]);
  const [aiDescLoading, setAiDescLoading] = useState(false);
  const [showDescSuggestions, setShowDescSuggestions] = useState(false);

  // AI structure
  const [aiStructures, setAiStructures] = useState<CourseStructureSuggestion[]>([]);
  const [aiStructLoading, setAiStructLoading] = useState(false);
  const [showStructPanel, setShowStructPanel] = useState(false);
  const [selectedStructure, setSelectedStructure] = useState<CourseStructureSuggestion | null>(null);
  const [creationProgress, setCreationProgress] = useState('');

  const writeAiDraft = (patch: Record<string, unknown>) => {
    try {
      const raw = functionalStorage.getItem(AI_DRAFT_KEY);
      const prev = raw ? JSON.parse(raw) : {};
      functionalStorage.setItem(AI_DRAFT_KEY, JSON.stringify({ ...prev, ...patch, updatedAt: Date.now() }));
    } catch { /* ignore draft storage errors */ }
  };

  useEffect(() => {
    try {
      const raw = functionalStorage.getItem(AI_DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      setAiTitles(Array.isArray(draft.aiTitles) ? draft.aiTitles : []);
      setShowTitleSuggestions(Boolean(draft.showTitleSuggestions));
      setAiDescriptions(Array.isArray(draft.aiDescriptions) ? draft.aiDescriptions : []);
      setShowDescSuggestions(Boolean(draft.showDescSuggestions));
      setAiStructures(Array.isArray(draft.aiStructures) ? draft.aiStructures : []);
      setShowStructPanel(Boolean(draft.showStructPanel));
      setSelectedStructure(draft.selectedStructure || null);
      setStructurePrompt(draft.structurePrompt || '');
      setAiTitlesLoading(Boolean(draft.aiTitlesLoading));
      setAiDescLoading(Boolean(draft.aiDescLoading));
      setAiStructLoading(Boolean(draft.aiStructLoading));
    } catch { /* ignore invalid draft */ }
  }, []);

  useEffect(() => {
    const draft = {
      aiTitles, showTitleSuggestions, aiDescriptions, showDescSuggestions,
      aiStructures, showStructPanel, selectedStructure, structurePrompt,
      aiTitlesLoading, aiDescLoading, aiStructLoading,
    };
    try {
      const raw = functionalStorage.getItem(AI_DRAFT_KEY);
      const prev = raw ? JSON.parse(raw) : {};
      const hasCurrentDraft = aiTitlesLoading || aiDescLoading || aiStructLoading
        || showTitleSuggestions || showDescSuggestions || showStructPanel
        || aiTitles.length > 0 || aiDescriptions.length > 0 || aiStructures.length > 0 || selectedStructure
        || Boolean(structurePrompt.trim());
      const hasPreviousDraft = prev.aiTitlesLoading || prev.aiDescLoading || prev.aiStructLoading
        || prev.showTitleSuggestions || prev.showDescSuggestions || prev.showStructPanel
        || prev.aiTitles?.length > 0 || prev.aiDescriptions?.length > 0 || prev.aiStructures?.length > 0 || prev.selectedStructure
        || prev.structurePrompt;
      if (!hasCurrentDraft && !hasPreviousDraft) return;
      if (!hasCurrentDraft && hasPreviousDraft) return;
      functionalStorage.setItem(AI_DRAFT_KEY, JSON.stringify({ ...prev, ...draft, updatedAt: Date.now() }));
    } catch { /* ignore draft storage errors */ }
  }, [
    aiTitles, showTitleSuggestions, aiDescriptions, showDescSuggestions,
    aiStructures, showStructPanel, selectedStructure, structurePrompt,
    aiTitlesLoading, aiDescLoading, aiStructLoading,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const response = await coursesApi.create({ title, description, enrollmentType, isEmbeddable });
      const courseId = response.data.id;

      if (selectedStructure) {
        await createStructure(courseId, selectedStructure);
      }

      navigate(`/courses/${courseId}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка создания курса');
    } finally {
      setIsLoading(false);
      setCreationProgress('');
    }
  };

  const createStructure = async (courseId: string, struct: CourseStructureSuggestion) => {
    for (let mi = 0; mi < struct.modules.length; mi++) {
      const mod = struct.modules[mi];
      setCreationProgress(`Модуль ${mi + 1}/${struct.modules.length}: ${mod.title}`);

      const modRes = await coursesApi.createModule(courseId, {
        title: mod.title,
        description: mod.description,
        order: mi + 1,
      });
      const moduleId = modRes.data.id;

      for (let li = 0; li < mod.lessons.length; li++) {
        const lesson = mod.lessons[li];
        setCreationProgress(`Урок ${li + 1}/${mod.lessons.length} в модуле «${mod.title}»`);

        const lessonRes = await coursesApi.createLesson(moduleId, {
          title: lesson.title,
          order: li + 1,
        });

        if (lesson.testTopic) {
          try {
            await testsApi.create(lessonRes.data.id, {
              title: lesson.testTopic,
              description: `Тест по теме: ${lesson.testTopic}`,
            });
          } catch { /* тест не критичен */ }
        }
      }

      if (mod.assignmentTopic) {
        try {
          await assignmentsApi.create(moduleId, {
            title: mod.assignmentTopic,
            description: `Задание по модулю: ${mod.title}`,
            order: 1,
          });
        } catch { /* задание не критично */ }
      }
    }
  };

  // AI handlers
  const handleSuggestTitles = async () => {
    setAiTitlesLoading(true);
    setShowTitleSuggestions(true);
    setAiTitles([]);
    writeAiDraft({ aiTitlesLoading: true, showTitleSuggestions: true, aiTitles: [] });
    try {
      const res = await aiApi.suggestTitles(title, title);
      const titles = res.data.titles || [];
      setAiTitles(titles);
      writeAiDraft({ aiTitlesLoading: false, showTitleSuggestions: true, aiTitles: titles });
    } catch {
      setAiTitles([]);
      writeAiDraft({ aiTitlesLoading: false, showTitleSuggestions: true, aiTitles: [] });
    }
    setAiTitlesLoading(false);
  };

  const handleSuggestDescriptions = async () => {
    setAiDescLoading(true);
    setShowDescSuggestions(true);
    setAiDescriptions([]);
    writeAiDraft({ aiDescLoading: true, showDescSuggestions: true, aiDescriptions: [] });
    try {
      const res = await aiApi.suggestDescriptions(title || 'Новый курс', description || undefined);
      const descriptions = res.data.descriptions || [];
      setAiDescriptions(descriptions);
      writeAiDraft({ aiDescLoading: false, showDescSuggestions: true, aiDescriptions: descriptions });
    } catch {
      setAiDescriptions([]);
      writeAiDraft({ aiDescLoading: false, showDescSuggestions: true, aiDescriptions: [] });
    }
    setAiDescLoading(false);
  };

  const handleSuggestStructure = async () => {
    setAiStructLoading(true);
    setShowStructPanel(true);
    setAiStructures([]);
    writeAiDraft({ aiStructLoading: true, showStructPanel: true, aiStructures: [], structurePrompt });
    try {
      const res = await aiApi.suggestStructure(title, description || undefined, undefined, structurePrompt || undefined);
      const structures = res.data.structures || [];
      setAiStructures(structures);
      writeAiDraft({ aiStructLoading: false, showStructPanel: true, aiStructures: structures, structurePrompt });
    } catch {
      setAiStructures([]);
      writeAiDraft({ aiStructLoading: false, showStructPanel: true, aiStructures: [] });
    }
    setAiStructLoading(false);
  };

  const pickTitle = (t: string) => {
    setTitle(t);
    setShowTitleSuggestions(false);
    writeAiDraft({ showTitleSuggestions: false });
  };

  const pickDescription = (d: string) => {
    setDescription(d);
    setShowDescSuggestions(false);
    writeAiDraft({ showDescSuggestions: false });
  };

  const pickStructure = (s: CourseStructureSuggestion) => {
    setSelectedStructure(s);
    setShowStructPanel(false);
    writeAiDraft({ selectedStructure: s, showStructPanel: false });
  };

  const hasTitle = title.trim().length > 0;

  if (user?.role !== UserRole.TEACHER && user?.role !== UserRole.ADMIN) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещён</h2>
          <p>Только преподаватели и администраторы могут создавать курсы.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Создать новый курс</h1>
        <p className={styles.subtitle}>Заполните информацию о курсе</p>
      </div>

      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.errorMessage}>{error}</div>}

          {/* ─── Название ─── */}
          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label htmlFor="title" className={styles.label}>Название курса *</label>
              <button
                type="button"
                className={styles.aiBtn}
                onClick={handleSuggestTitles}
                disabled={aiTitlesLoading || !hasTitle}
                title={!hasTitle ? 'Сначала введите название' : 'Улучшить название с помощью ИИ'}
              >
                <span className={styles.aiIcon}>✨</span>
                {aiTitlesLoading ? 'Генерация...' : 'Улучшить с ИИ'}
              </button>
            </div>
            <input
              type="text"
              id="title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className={styles.input}
              required
              placeholder="Введите название курса"
            />

            {showTitleSuggestions && (
              <div className={styles.suggestionsPanel}>
                <div className={styles.suggestionsHeader}>
                  <span className={styles.suggestionsTitle}>✨ Предложения ИИ</span>
                  <button type="button" className={styles.suggestionsClose} onClick={() => setShowTitleSuggestions(false)}>✕</button>
                </div>
                {aiTitlesLoading ? (
                  <div className={styles.suggestionsLoading}>
                    <div className={styles.aiSpinner} />
                    <span>ИИ генерирует варианты названий...</span>
                  </div>
                ) : aiTitles.length === 0 ? (
                  <div className={styles.suggestionsEmpty}>Не удалось получить предложения. Попробуйте ещё раз.</div>
                ) : (
                  <div className={styles.suggestionsList}>
                    {aiTitles.map((t, i) => (
                      <button key={i} type="button" className={styles.suggestionItem} onClick={() => pickTitle(t)}>
                        <span className={styles.suggestionNum}>{i + 1}</span>
                        <span className={styles.suggestionText}>{t}</span>
                        <span className={styles.suggestionPick}>Выбрать</span>
                      </button>
                    ))}
                  </div>
                )}
                {!aiTitlesLoading && aiTitles.length > 0 && (
                  <div className={styles.suggestionsFooter}>
                    <button type="button" className={styles.regenerateBtn} onClick={handleSuggestTitles}>🔄 Сгенерировать заново</button>
                    <button type="button" className={styles.keepBtn} onClick={() => setShowTitleSuggestions(false)}>Оставить как есть</button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ─── Описание ─── */}
          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label htmlFor="description" className={styles.label}>Описание курса</label>
              <button
                type="button"
                className={styles.aiBtn}
                onClick={handleSuggestDescriptions}
                disabled={aiDescLoading || !hasTitle}
                title={!hasTitle ? 'Сначала введите название' : 'Сгенерировать описание с ИИ'}
              >
                <span className={styles.aiIcon}>✨</span>
                {aiDescLoading ? 'Генерация...' : description.trim() ? 'Улучшить с ИИ' : 'Сгенерировать с ИИ'}
              </button>
            </div>
            <textarea
              id="description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              className={styles.textarea}
              rows={6}
              placeholder="Опишите содержание курса, цели обучения и требования к студентам"
            />

            {showDescSuggestions && (
              <div className={styles.suggestionsPanel}>
                <div className={styles.suggestionsHeader}>
                  <span className={styles.suggestionsTitle}>✨ Предложения ИИ</span>
                  <button type="button" className={styles.suggestionsClose} onClick={() => setShowDescSuggestions(false)}>✕</button>
                </div>
                {aiDescLoading ? (
                  <div className={styles.suggestionsLoading}>
                    <div className={styles.aiSpinner} />
                    <span>ИИ генерирует варианты описания...</span>
                  </div>
                ) : aiDescriptions.length === 0 ? (
                  <div className={styles.suggestionsEmpty}>Не удалось получить предложения. Попробуйте ещё раз.</div>
                ) : (
                  <div className={styles.suggestionsList}>
                    {aiDescriptions.map((d, i) => (
                      <button key={i} type="button" className={`${styles.suggestionItem} ${styles.suggestionItemDesc}`} onClick={() => pickDescription(d)}>
                        <div className={styles.suggestionDescHeader}>
                          <span className={styles.suggestionNum}>{i + 1}</span>
                          <span className={styles.suggestionLabel}>{i === 0 ? 'Академический стиль' : 'Современный стиль'}</span>
                          <span className={styles.suggestionPick}>Выбрать</span>
                        </div>
                        <p className={styles.suggestionDescText}>{d}</p>
                      </button>
                    ))}
                  </div>
                )}
                {!aiDescLoading && aiDescriptions.length > 0 && (
                  <div className={styles.suggestionsFooter}>
                    <button type="button" className={styles.regenerateBtn} onClick={handleSuggestDescriptions}>🔄 Сгенерировать заново</button>
                    <button type="button" className={styles.keepBtn} onClick={() => setShowDescSuggestions(false)}>Оставить как есть</button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ─── Структура курса (ИИ) ─── */}
          <div className={styles.field}>
            <div className={styles.labelRow}>
              <label className={styles.label}>Структура курса</label>
              <button
                type="button"
                className={styles.aiBtn}
                onClick={handleSuggestStructure}
                disabled={aiStructLoading || !hasTitle}
                title={!hasTitle ? 'Сначала введите название' : 'Сгенерировать структуру с ИИ'}
              >
                <span className={styles.aiIcon}>✨</span>
                {aiStructLoading ? 'Генерация...' : 'Сгенерировать структуру'}
              </button>
            </div>

            <textarea
              value={structurePrompt}
              onChange={e => setStructurePrompt(e.target.value)}
              className={`${styles.textarea} ${styles.aiPromptInput}`}
              rows={3}
              placeholder="Промпт для ИИ: контекст курса, аудитория, формат занятий, обязательные темы, ограничения..."
            />

            {selectedStructure ? (
              <div className={styles.structurePreview}>
                <div className={styles.structurePreviewHeader}>
                  <span className={styles.structurePreviewBadge}>✨ {selectedStructure.label}</span>
                  <div className={styles.structurePreviewActions}>
                    <button type="button" className={styles.regenerateBtn} onClick={handleSuggestStructure}>🔄 Изменить</button>
                    <button type="button" className={styles.keepBtn} onClick={() => setSelectedStructure(null)}>✕ Убрать</button>
                  </div>
                </div>
                {selectedStructure.modules.map((mod, mi) => (
                  <div key={mi} className={styles.structureModule}>
                    <div className={styles.structureModuleHeader}>
                      <span className={styles.structureModuleNum}>{mi + 1}</span>
                      <div>
                        <strong>{mod.title}</strong>
                        {mod.description && <span className={styles.structureModuleDesc}> – {mod.description}</span>}
                      </div>
                    </div>
                    <div className={styles.structureItems}>
                      {mod.lessons.map((les, li) => (
                        <div key={li} className={styles.structureLesson}>
                          <span className={styles.structureLessonIcon}>📄</span>
                          <span>{les.title}</span>
                          {les.testTopic && <span className={styles.structureTestTag}>Тест: {les.testTopic}</span>}
                        </div>
                      ))}
                      {mod.assignmentTopic && (
                        <div className={styles.structureLesson}>
                          <span className={styles.structureLessonIcon}>📝</span>
                          <span className={styles.structureAssignment}>Задание: {mod.assignmentTopic}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.structureHint}>
                ИИ может предложить готовую структуру курса с модулями, уроками, заданиями и тестами. Вы выбираете вариант, а после создания курса структура будет создана автоматически.
              </p>
            )}

            {showStructPanel && (
              <div className={styles.suggestionsPanel}>
                <div className={styles.suggestionsHeader}>
                  <span className={styles.suggestionsTitle}>✨ Варианты структуры курса</span>
                  <button type="button" className={styles.suggestionsClose} onClick={() => setShowStructPanel(false)}>✕</button>
                </div>

                {aiStructLoading ? (
                  <div className={styles.suggestionsLoading}>
                    <div className={styles.aiSpinner} />
                    <span>ИИ генерирует структуру курса...</span>
                  </div>
                ) : aiStructures.length === 0 ? (
                  <div className={styles.suggestionsEmpty}>Не удалось получить предложения. Попробуйте ещё раз.</div>
                ) : (
                  <div className={styles.structureVariants}>
                    {aiStructures.map((struct, si) => (
                      <div key={si} className={styles.structureVariant}>
                        <div className={styles.structureVariantHeader}>
                          <span className={styles.structureVariantLabel}>
                            Вариант {si + 1}: {struct.label}
                          </span>
                          <span className={styles.structureVariantMeta}>
                            {struct.modules.length} модулей · {struct.modules.reduce((s, m) => s + m.lessons.length, 0)} уроков
                          </span>
                          <button
                            type="button"
                            className={styles.structurePickBtn}
                            onClick={() => pickStructure(struct)}
                          >
                            Выбрать этот вариант
                          </button>
                        </div>

                        <div className={styles.structureVariantBody}>
                          {struct.modules.map((mod, mi) => (
                            <div key={mi} className={styles.structureModule}>
                              <div className={styles.structureModuleHeader}>
                                <span className={styles.structureModuleNum}>{mi + 1}</span>
                                <div>
                                  <strong>{mod.title}</strong>
                                  {mod.description && <span className={styles.structureModuleDesc}> – {mod.description}</span>}
                                </div>
                              </div>
                              <div className={styles.structureItems}>
                                {mod.lessons.map((les, li) => (
                                  <div key={li} className={styles.structureLesson}>
                                    <span className={styles.structureLessonIcon}>📄</span>
                                    <span>{les.title}</span>
                                    {les.testTopic && <span className={styles.structureTestTag}>Тест: {les.testTopic}</span>}
                                  </div>
                                ))}
                                {mod.assignmentTopic && (
                                  <div className={styles.structureLesson}>
                                    <span className={styles.structureLessonIcon}>📝</span>
                                    <span className={styles.structureAssignment}>Задание: {mod.assignmentTopic}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!aiStructLoading && aiStructures.length > 0 && (
                  <div className={styles.suggestionsFooter}>
                    <button type="button" className={styles.regenerateBtn} onClick={handleSuggestStructure}>🔄 Сгенерировать заново</button>
                    <button type="button" className={styles.keepBtn} onClick={() => setShowStructPanel(false)}>Не использовать</button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Тип записи на курс</label>
            <div className={styles.enrollmentTypes} role="radiogroup" aria-label="Тип записи на курс">
              {Object.entries(ENROLLMENT_LABELS).map(([key, { label, desc }]) => (
                <label key={key} className={`${styles.enrollmentOption} ${enrollmentType === key ? styles.enrollmentOptionActive : ''}`}>
                  <input type="radio" name="enrollmentType" value={key} checked={enrollmentType === key}
                    onChange={() => setEnrollmentType(key as EnrollmentType)} className={styles.radioInput} />
                  <div className={styles.enrollmentContent}>
                    <span className={styles.enrollmentLabel}>{label}</span>
                    <span className={styles.enrollmentDesc}>{desc}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Видимость курса</label>
            <div className={styles.switchRow}>
              <span className={styles.switchLabel}>Доступен для интеграции</span>
              <div className={`${styles.switchTrack} ${isEmbeddable ? styles.switchTrackOn : ''}`} onClick={() => setIsEmbeddable(!isEmbeddable)}>
                <div className={styles.switchThumb} />
              </div>
            </div>
            <span className={styles.enrollmentDesc}>Позволяет встраивать этот курс на внешние сайты через iframe</span>
          </div>

          <div className={styles.actions}>
            <button type="button" onClick={() => navigate('/courses')} className={styles.cancelBtn}>Отмена</button>
            <button type="submit" disabled={isLoading || !hasTitle} className={styles.submitBtn}>
              {isLoading
                ? creationProgress || 'Создание...'
                : selectedStructure
                  ? `Создать курс (+ ${selectedStructure.modules.length} модулей)`
                  : 'Создать курс'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateCoursePage;
