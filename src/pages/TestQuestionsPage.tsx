import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, QuestionType } from '../types';
import { testsApi, aiApi } from '../api/client';
import { functionalStorage } from '../utils/privacyStorage';
import styles from './TestQuestionsPage.module.css';

interface QuestionForm {
  id?: string;
  text: string;
  type: QuestionType;
  options: string[];
  correctAnswer: string;
  explanation?: string;
  showStats?: boolean;
  order: number;
}

const TestQuestionsPage: React.FC = () => {
  const { testId } = useParams<{ testId: string }>();
  const aiDraftKey = `test-questions-ai-draft-v1-${testId || 'unknown'}`;
  const { user } = useAuth();
  const navigate = useNavigate();

  const [test, setTest] = useState<{ id: string; title: string; status: string; maxAttempts?: number | null; type?: string; access?: string; lessonId?: string | null; lessonTitle?: string; courseId?: string; courseTitle?: string } | null>(null);
  const [questions, setQuestions] = useState<QuestionForm[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionForm | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [aiCount, setAiCount] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [lessonId, setLessonId] = useState<string | null>(null);
  const [maxAttemptsInput, setMaxAttemptsInput] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isPromptGenerating, setIsPromptGenerating] = useState(false);

  const writeAiDraft = (patch: Record<string, unknown>) => {
    try {
      const raw = functionalStorage.getItem(aiDraftKey);
      const prev = raw ? JSON.parse(raw) : {};
      functionalStorage.setItem(aiDraftKey, JSON.stringify({ ...prev, ...patch, updatedAt: Date.now() }));
    } catch { /* ignore draft storage errors */ }
  };

  useEffect(() => {
    try {
      const raw = functionalStorage.getItem(aiDraftKey);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (Array.isArray(draft.questions) && draft.questions.length > 0) {
        setQuestions(draft.questions);
      }
      setAiPrompt(draft.aiPrompt || '');
      setAiCount(Number.isFinite(draft.aiCount) ? draft.aiCount : 5);
      setIsGenerating(Boolean(draft.isGenerating));
      setIsPromptGenerating(Boolean(draft.isPromptGenerating));
    } catch { /* ignore invalid draft */ }
  }, [aiDraftKey]);

  useEffect(() => {
    try {
      const raw = functionalStorage.getItem(aiDraftKey);
      if (!raw) return;
      const prev = JSON.parse(raw);
      if (!prev.generationStatus) return;
      functionalStorage.setItem(aiDraftKey, JSON.stringify({
        ...prev,
        questions,
        aiPrompt,
        aiCount,
        isGenerating,
        isPromptGenerating,
        updatedAt: Date.now(),
      }));
    } catch { /* ignore draft storage errors */ }
  }, [aiDraftKey, questions, aiPrompt, aiCount, isGenerating, isPromptGenerating]);

  const questionTypeLabels: Record<string, { label: string; icon: string }> = {
    MULTIPLE_CHOICE: { label: 'Множественный выбор', icon: '🔘' },
    TRUE_FALSE: { label: 'Верно/Неверно', icon: '❌' },
    TEXT: { label: 'Текстовый ответ', icon: '📝' },
  };

  useEffect(() => {
    const fetchTest = async () => {
      if (!testId) return;
      try {
        const response = await testsApi.getById(testId);
        const data = response.data;
        setTest({
          id: data.id,
          title: data.title,
          status: data.status,
          maxAttempts: data.maxAttempts ?? null,
          type: data.type,
          access: data.access,
          lessonId: data.lessonId,
          lessonTitle: data.lesson?.title,
          courseId: data.lesson?.module?.course?.id,
          courseTitle: data.lesson?.module?.course?.title,
        });
        setMaxAttemptsInput(data.maxAttempts ? String(data.maxAttempts) : '');
        if (data.lessonId) setLessonId(data.lessonId);
        const serverQuestions = (data.questions || []).map((q: QuestionForm & { showStats?: boolean }, idx: number) => ({
          id: q.id,
          text: q.text,
          type: q.type,
          options: q.options || [],
          correctAnswer: q.correctAnswer || '',
          explanation: q.explanation || '',
          showStats: q.showStats ?? false,
          order: q.order ?? idx + 1,
        }));
        try {
          const rawDraft = functionalStorage.getItem(aiDraftKey);
          const draft = rawDraft ? JSON.parse(rawDraft) : null;
          const draftQuestions = Array.isArray(draft?.questions) ? draft.questions : [];
          setQuestions(draftQuestions.length > 0 ? draftQuestions : serverQuestions);
        } catch {
          setQuestions(serverQuestions);
        }
      } catch {
        setError('Тест не найден');
      } finally {
        setIsLoading(false);
      }
    };
    fetchTest();
  }, [aiDraftKey, testId]);

  const handleAddQuestion = () => {
    setEditingQuestion({
      text: '',
      type: QuestionType.MULTIPLE_CHOICE,
      options: ['', ''],
      correctAnswer: '',
      explanation: '',
      order: questions.length + 1,
    });
    setShowEditor(true);
  };

  const handleEditQuestion = (q: QuestionForm) => {
    setEditingQuestion({ ...q });
    setShowEditor(true);
  };

  const handleDeleteQuestion = (idx: number) => {
    setQuestions(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSaveQuestion = (saved: QuestionForm) => {
    if (editingQuestion?.id) {
      setQuestions(prev => prev.map(q => (q.id === saved.id ? saved : q)));
    } else {
      setQuestions(prev => [...prev, { ...saved, id: `new-${Date.now()}` }]);
    }
    setShowEditor(false);
    setEditingQuestion(null);
  };

  const handleSaveAllQuestions = async () => {
    if (!testId) return;
    setIsSaving(true);
    try {
      const isSurvey = test?.type === 'SURVEY';
      for (const q of questions) {
        if (q.id?.startsWith('new-') || !q.id) {
          await testsApi.createQuestion(testId, {
            text: q.text,
            type: q.type,
            options: q.options,
            correctAnswer: isSurvey ? undefined : q.correctAnswer,
            explanation: q.explanation,
            showStats: q.showStats,
            order: q.order,
          });
        }
      }
      const response = await testsApi.getById(testId);
      functionalStorage.removeItem(aiDraftKey);
      const data = response.data;
      setQuestions(
        (data.questions || []).map((q: QuestionForm & { showStats?: boolean }, idx: number) => ({
          id: q.id,
          text: q.text,
          type: q.type,
          options: q.options || [],
          correctAnswer: q.correctAnswer || '',
          explanation: q.explanation || '',
          showStats: q.showStats ?? false,
          order: q.order ?? idx + 1,
        })),
      );
    } catch {
      setError('Ошибка сохранения вопросов');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!testId) return;
    setIsPublishing(true);
    try {
      await testsApi.publish(testId);
      setTest(prev => (prev ? { ...prev, status: 'PUBLISHED' } : prev));
    } catch {
      setError('Ошибка публикации теста');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleAIGenerate = async () => {
    if (!lessonId) {
      setError('Урок не привязан к тесту. Генерация невозможна.');
      return;
    }
    setIsGenerating(true);
    writeAiDraft({
      isGenerating: true,
      generationStatus: 'running',
      questions,
      aiPrompt,
      aiCount,
    });
    try {
      const res = aiPrompt.trim()
        ? await aiApi.generateQuestionsByPrompt(aiPrompt, aiCount, test?.type === 'SURVEY', { lessonId, testId })
        : await testsApi.generateQuestions(lessonId, aiCount);
      const generated = (res.data as { questions?: QuestionForm[] }).questions || res.data;
      if (Array.isArray(generated)) {
        const newQs: QuestionForm[] = generated.map((q: QuestionForm, i: number) => ({
          id: `new-${Date.now()}-${i}`,
          text: q.text,
          type: q.type || QuestionType.MULTIPLE_CHOICE,
          options: q.options || [],
          correctAnswer: q.correctAnswer || '',
          explanation: q.explanation || '',
          order: questions.length + i + 1,
        }));
        const nextQuestions = [...questions, ...newQs];
        setQuestions(prev => [...prev, ...newQs]);
        setAiPrompt('');
        writeAiDraft({
          isGenerating: false,
          generationStatus: 'done',
          questions: nextQuestions,
          aiPrompt: '',
          aiCount,
        });
      }
    } catch (err: any) {
      writeAiDraft({ isGenerating: false, generationStatus: 'error', questions, aiPrompt, aiCount });
      setError(err?.response?.data?.message || 'Ошибка AI-генерации вопросов. Проверьте доступность AI Studio API.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAIGenerateByPrompt = async () => {
    if (!aiPrompt.trim()) return;
    setIsPromptGenerating(true);
    writeAiDraft({
      isPromptGenerating: true,
      generationStatus: 'running',
      questions,
      aiPrompt,
      aiCount,
    });
    try {
      const res = await aiApi.generateQuestionsByPrompt(aiPrompt, aiCount, test?.type === 'SURVEY', { testId });
      const generated = res.data.questions || [];
      if (Array.isArray(generated)) {
        const newQs: QuestionForm[] = generated.map((q: QuestionForm, i: number) => ({
          id: `new-${Date.now()}-${i}`,
          text: q.text,
          type: q.type || QuestionType.MULTIPLE_CHOICE,
          options: q.options || [],
          correctAnswer: q.correctAnswer || '',
          explanation: q.explanation || '',
          order: questions.length + i + 1,
        }));
        const nextQuestions = [...questions, ...newQs];
        setQuestions(prev => [...prev, ...newQs]);
        setAiPrompt('');
        writeAiDraft({
          isPromptGenerating: false,
          generationStatus: 'done',
          questions: nextQuestions,
          aiPrompt: '',
          aiCount,
        });
      }
    } catch (err: any) {
      writeAiDraft({ isPromptGenerating: false, generationStatus: 'error', questions, aiPrompt, aiCount });
      setError(err?.response?.data?.message || 'Ошибка AI-генерации. Проверьте доступность AI Studio API.');
    } finally {
      setIsPromptGenerating(false);
    }
  };

  const handleSaveMaxAttempts = async () => {
    if (!testId) return;
    setIsSavingSettings(true);
    try {
      const val = maxAttemptsInput.trim() === '' ? null : Number(maxAttemptsInput);
      await testsApi.update(testId, { maxAttempts: val });
      setTest(prev => prev ? { ...prev, maxAttempts: val } : prev);
    } catch {
      setError('Ошибка сохранения настроек');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const isTeacher = user?.role === UserRole.TEACHER;
  const canManage = isTeacher || user?.role === UserRole.ADMIN;
  const aiContextItems = [
    test?.courseTitle ? `Курс: ${test.courseTitle}` : '',
    test?.lessonTitle ? `Урок: ${test.lessonTitle}` : '',
    `${questions.length} вопросов уже в черновике`,
  ].filter(Boolean);
  const countOptions = [3, 5, 10, 15, 20, 30];

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        <p>Загрузка...</p>
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Ошибка</h2>
          <p>{error || 'Тест не найден'}</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>
            Вернуться к курсам
          </button>
        </div>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещён</h2>
          <p>Только преподаватели и администраторы могут редактировать тесты.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          {test.lessonId ? (
            <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>Курсы</button>
          ) : (
            <button onClick={() => navigate('/my-tests')} className={styles.breadcrumbLink}>Мои тесты</button>
          )}
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Вопросы {test.type === 'SURVEY' ? 'опроса' : 'теста'}</span>
        </div>
        <h1 className={styles.title}>
          Вопросы {test.type === 'SURVEY' ? 'опроса' : 'теста'}
          {test.type === 'SURVEY' && <span className={styles.surveyBadge}>Опрос</span>}
        </h1>
        <p className={styles.subtitle}>{test.title}</p>
        <Link to={`/tests/${test.id}/statistics`} className={styles.statsLink}>Статистика →</Link>
      </div>

      <div className={styles.settingsCard}>
        <h3 className={styles.settingsTitle}>Настройки {test.type === 'SURVEY' ? 'опроса' : 'теста'}</h3>
        <div className={styles.settingsRow}>
          <label className={styles.settingsLabel}>
            Макс. попыток:
            <input
              type="number"
              min="1"
              value={maxAttemptsInput}
              onChange={e => setMaxAttemptsInput(e.target.value)}
              placeholder="Без ограничений"
              className={styles.settingsInput}
            />
          </label>
          <button onClick={handleSaveMaxAttempts} disabled={isSavingSettings} className={styles.settingsSaveBtn}>
            {isSavingSettings ? 'Сохранение...' : 'Сохранить'}
          </button>
          <span className={styles.settingsHint}>
            {test.maxAttempts ? `Текущий лимит: ${test.maxAttempts}` : 'Без ограничений'}
          </span>
        </div>
      </div>

      <div className={styles.aiStudioPanel}>
        <div className={styles.aiStudioHeader}>
          <div>
            <p className={styles.aiStudioEyebrow}>AI-генерация под контролем</p>
            <h3 className={styles.aiStudioTitle}>Вопросы создаются с контекстом курса, урока и уже добавленных вопросов</h3>
          </div>
          <div className={styles.aiStudioMeta}>
            {aiContextItems.map((item) => <span key={item}>{item}</span>)}
          </div>
        </div>
        <div className={styles.aiStudioControls}>
          <textarea
            value={aiPrompt}
            onChange={e => setAiPrompt(e.target.value)}
            className={styles.aiPromptTextarea}
            rows={3}
            placeholder={lessonId ? 'Дополнительный фокус генерации: тема, сложность, что проверить, какие ошибки ловить...' : 'Опишите тему, цели проверки и желаемую сложность...'}
          />
          <select value={aiCount} onChange={e => setAiCount(Number(e.target.value))} className={styles.aiSelect}>
            {countOptions.map(count => <option key={count} value={count}>{count} вопросов</option>)}
          </select>
          <button
            onClick={lessonId ? handleAIGenerate : handleAIGenerateByPrompt}
            disabled={lessonId ? isGenerating : (isPromptGenerating || !aiPrompt.trim())}
            className={styles.aiGenBtn}
          >
            {(isGenerating || isPromptGenerating) ? 'AI собирает вопросы...' : 'Сгенерировать с полным контекстом'}
          </button>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.questionsList}>
          {questions.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>❓</div>
              <h3>Нет вопросов</h3>
              <p>Добавьте вопросы вручную или сгенерируйте с помощью AI</p>
              <div className={styles.emptyActions}>
                <button onClick={handleAddQuestion} className={styles.addFirstBtn}>+ Добавить вопрос</button>
                {lessonId && (
                  <div className={styles.aiGenRow}>
                    <select value={aiCount} onChange={e => setAiCount(Number(e.target.value))} className={styles.aiSelect}>
                      {countOptions.map(count => <option key={count} value={count}>{count} вопросов</option>)}
                    </select>
                    <button onClick={handleAIGenerate} disabled={isGenerating} className={styles.aiGenBtn}>
                      {isGenerating ? 'AI генерирует...' : 'Сгенерировать AI'}
                    </button>
                  </div>
                )}
                {!lessonId && (
                  <div className={styles.aiPromptBlock}>
                    <p className={styles.aiPromptLabel}>Генерация вопросов по теме (AI)</p>
                    <div className={styles.aiGenRow}>
                      <input type="text" value={aiPrompt} onChange={e => setAiPrompt(e.target.value)}
                        placeholder="Введите тему для генерации..." className={styles.aiPromptInput} />
                      <select value={aiCount} onChange={e => setAiCount(Number(e.target.value))} className={styles.aiSelect}>
                        {countOptions.map(count => <option key={count} value={count}>{count}</option>)}
                      </select>
                      <button onClick={handleAIGenerateByPrompt} disabled={isPromptGenerating || !aiPrompt.trim()} className={styles.aiGenBtn}>
                        {isPromptGenerating ? 'AI...' : '✨ Генерация'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className={styles.questionsHeader}>
                <h2>Вопросы ({questions.length})</h2>
                <div className={styles.questionsActions}>
                  <button onClick={handleAddQuestion} className={styles.addBtn}>+ Добавить вопрос</button>
                  {lessonId && (
                    <>
                      <select value={aiCount} onChange={e => setAiCount(Number(e.target.value))} className={styles.aiSelect}>
                        {countOptions.map(count => <option key={count} value={count}>{count}</option>)}
                      </select>
                      <button onClick={handleAIGenerate} disabled={isGenerating} className={styles.aiGenBtn}>
                        {isGenerating ? 'AI...' : 'AI'}
                      </button>
                    </>
                  )}
                  <button onClick={handleSaveAllQuestions} disabled={isSaving} className={styles.addBtn}>
                    {isSaving ? 'Сохранение...' : 'Сохранить все'}
                  </button>
                  {test.status === 'DRAFT' && (
                    <button onClick={handlePublish} disabled={isPublishing || questions.length === 0} className={styles.addBtn}>
                      {isPublishing ? 'Публикация...' : 'Опубликовать'}
                    </button>
                  )}
                </div>
              </div>
              {!lessonId && (
                <div className={styles.aiPromptBlock}>
                  <div className={styles.aiGenRow}>
                    <input type="text" value={aiPrompt} onChange={e => setAiPrompt(e.target.value)}
                      placeholder="Тема для AI-генерации вопросов..." className={styles.aiPromptInput} />
                    <select value={aiCount} onChange={e => setAiCount(Number(e.target.value))} className={styles.aiSelect}>
                      {countOptions.map(count => <option key={count} value={count}>{count}</option>)}
                    </select>
                    <button onClick={handleAIGenerateByPrompt} disabled={isPromptGenerating || !aiPrompt.trim()} className={styles.aiGenBtn}>
                      {isPromptGenerating ? 'AI генерирует...' : '✨ Генерация по теме'}
                    </button>
                  </div>
                </div>
              )}

              <div className={styles.questions}>
                {questions.map((question, index) => (
                  <div key={question.id || index} className={styles.questionCard}>
                    <div className={styles.questionHeader}>
                      <div className={styles.questionInfo}>
                        <span className={styles.questionNumber}>Вопрос {index + 1}</span>
                        <span className={styles.questionType}>
                          {questionTypeLabels[question.type]?.icon}{' '}
                          {questionTypeLabels[question.type]?.label}
                        </span>
                      </div>
                      <div className={styles.questionActions}>
                        <button onClick={() => handleEditQuestion(question)} className={styles.editBtn}>
                          Редактировать
                        </button>
                        <button onClick={() => handleDeleteQuestion(index)} className={styles.deleteBtn}>
                          Удалить
                        </button>
                      </div>
                    </div>
                    <div className={styles.questionText}>
                      {question.text || 'Текст вопроса не указан'}
                    </div>
                    {question.options.length > 0 && (
                      <div className={styles.questionOptions}>
                        <strong>Варианты:</strong>
                        <ul>
                          {question.options.map((opt, i) => (
                            <li key={i} className={styles.option}>
                              {opt === question.correctAnswer ? '✓ ' : ''}
                              {opt || `Вариант ${i + 1}`}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {showEditor && editingQuestion && (
          <QuestionEditor
            question={editingQuestion}
            isSurvey={test?.type === 'SURVEY'}
            onSave={handleSaveQuestion}
            onCancel={() => {
              setShowEditor(false);
              setEditingQuestion(null);
            }}
          />
        )}
      </div>
    </div>
  );
};

interface QuestionEditorProps {
  question: QuestionForm;
  isSurvey?: boolean;
  onSave: (q: QuestionForm) => void;
  onCancel: () => void;
}

const QuestionEditor: React.FC<QuestionEditorProps> = ({ question, isSurvey, onSave, onCancel }) => {
  const [form, setForm] = useState<QuestionForm>({ ...question });

  const handleChange = (field: keyof QuestionForm, value: string | string[] | QuestionType | number | boolean) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleOptionChange = (idx: number, value: string) => {
    const opts = [...form.options];
    opts[idx] = value;
    handleChange('options', opts);
  };

  const addOption = () => handleChange('options', [...form.options, '']);
  const removeOption = (idx: number) => handleChange('options', form.options.filter((_, i) => i !== idx));

  const needsOptions = form.type === QuestionType.MULTIPLE_CHOICE || form.type === QuestionType.TRUE_FALSE;

  return (
    <div className={styles.editorOverlay}>
      <div className={styles.editor}>
        <div className={styles.editorHeader}>
          <h3>{question.id ? 'Редактировать вопрос' : 'Добавить вопрос'}</h3>
          <button onClick={onCancel} className={styles.closeBtn}>✕</button>
        </div>

        <div className={styles.editorContent}>
          <div className={styles.field}>
            <label>Текст вопроса *</label>
            <textarea
              value={form.text}
              onChange={e => handleChange('text', e.target.value)}
              className={styles.textarea}
              rows={3}
              placeholder="Введите текст вопроса"
            />
          </div>

          <div className={styles.field}>
            <label>Тип вопроса *</label>
            <select
              value={form.type}
              onChange={e => {
                const t = e.target.value as QuestionType;
                handleChange('type', t);
                if (t === QuestionType.TRUE_FALSE) {
                  handleChange('options', ['Верно', 'Неверно']);
                }
              }}
              className={styles.select}
            >
              <option value="MULTIPLE_CHOICE">Множественный выбор</option>
              <option value="TRUE_FALSE">Верно/Неверно</option>
              {!isSurvey && <option value="TEXT">Текстовый ответ</option>}
            </select>
          </div>

          {needsOptions && (
            <div className={styles.field}>
              <label>Варианты ответов *</label>
              <div className={styles.optionsList}>
                {form.options.map((opt, idx) => (
                  <div key={idx} className={styles.optionRow}>
                    <input
                      type="text"
                      value={opt}
                      onChange={e => handleOptionChange(idx, e.target.value)}
                      className={styles.optionInput}
                      placeholder={`Вариант ${idx + 1}`}
                    />
                    {!isSurvey && (
                      <label className={styles.radioLabel}>
                        <input
                          type="radio"
                          name="correctAnswer"
                          checked={form.correctAnswer === opt && opt !== ''}
                          onChange={() => handleChange('correctAnswer', opt)}
                        />
                        Правильный
                      </label>
                    )}
                    <button
                      onClick={() => removeOption(idx)}
                      className={styles.removeOptionBtn}
                      disabled={form.options.length <= 2}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                {form.type !== QuestionType.TRUE_FALSE && (
                  <button onClick={addOption} className={styles.addOptionBtn}>
                    + Добавить вариант
                  </button>
                )}
              </div>
            </div>
          )}

          {!isSurvey && form.type === QuestionType.TEXT && (
            <div className={styles.field}>
              <label>Эталонный ответ</label>
              <textarea
                value={form.correctAnswer}
                onChange={e => handleChange('correctAnswer', e.target.value)}
                className={styles.textarea}
                rows={2}
                placeholder="Введите эталонный ответ для проверки AI"
              />
            </div>
          )}

          <div className={styles.field}>
            <label>Пояснение (необязательно)</label>
            <textarea
              value={form.explanation || ''}
              onChange={e => handleChange('explanation', e.target.value)}
              className={styles.textarea}
              rows={2}
              placeholder="Пояснение к правильному ответу"
            />
          </div>

          <div className={styles.toggleField}>
            <label className={styles.toggleLabel}>
              <span>Показывать статистику ответов</span>
              <div
                className={`${styles.toggleSwitch} ${form.showStats ? styles.toggleOn : ''}`}
                onClick={() => handleChange('showStats', !form.showStats)}
              >
                <div className={styles.toggleKnob} />
              </div>
            </label>
            <p className={styles.toggleHint}>Если включено, пользователь увидит процент выбора каждого варианта</p>
          </div>

          <div className={styles.editorActions}>
            <button onClick={onCancel} className={styles.cancelBtn}>Отмена</button>
            <button
              onClick={() => onSave(form)}
              className={styles.saveBtn}
              disabled={!form.text.trim()}
            >
              {question.id ? 'Сохранить' : 'Добавить'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestQuestionsPage;
