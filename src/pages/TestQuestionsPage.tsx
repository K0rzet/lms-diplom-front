import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, QuestionType } from '../types';
import { testsApi } from '../api/client';
import styles from './TestQuestionsPage.module.css';

interface QuestionForm {
  id?: string;
  text: string;
  type: QuestionType;
  options: string[];
  correctAnswer: string;
  explanation?: string;
  order: number;
}

const TestQuestionsPage: React.FC = () => {
  const { testId } = useParams<{ testId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [test, setTest] = useState<{ id: string; title: string; status: string; maxAttempts?: number | null } | null>(null);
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
        setTest({ id: data.id, title: data.title, status: data.status, maxAttempts: data.maxAttempts ?? null });
        setMaxAttemptsInput(data.maxAttempts ? String(data.maxAttempts) : '');
        if (data.lessonId) setLessonId(data.lessonId);
        setQuestions(
          (data.questions || []).map((q: QuestionForm, idx: number) => ({
            id: q.id,
            text: q.text,
            type: q.type,
            options: q.options || [],
            correctAnswer: q.correctAnswer || '',
            explanation: q.explanation || '',
            order: q.order ?? idx + 1,
          })),
        );
      } catch {
        setError('Тест не найден');
      } finally {
        setIsLoading(false);
      }
    };
    fetchTest();
  }, [testId]);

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
      for (const q of questions) {
        if (q.id?.startsWith('new-') || !q.id) {
          await testsApi.createQuestion(testId, {
            text: q.text,
            type: q.type,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
          });
        }
      }
      const response = await testsApi.getById(testId);
      const data = response.data;
      setQuestions(
        (data.questions || []).map((q: QuestionForm, idx: number) => ({
          id: q.id,
          text: q.text,
          type: q.type,
          options: q.options || [],
          correctAnswer: q.correctAnswer || '',
          explanation: q.explanation || '',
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
    try {
      const res = await testsApi.generateQuestions(lessonId, aiCount);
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
        setQuestions(prev => [...prev, ...newQs]);
      }
    } catch {
      setError('Ошибка AI-генерации вопросов. Убедитесь, что Ollama запущена.');
    } finally {
      setIsGenerating(false);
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
          <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>
            Курсы
          </button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Вопросы теста</span>
        </div>
        <h1 className={styles.title}>Вопросы теста</h1>
        <p className={styles.subtitle}>{test.title}</p>
      </div>

      <div className={styles.settingsCard}>
        <h3 className={styles.settingsTitle}>Настройки теста</h3>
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
                      <option value={3}>3 вопроса</option>
                      <option value={5}>5 вопросов</option>
                      <option value={10}>10 вопросов</option>
                    </select>
                    <button onClick={handleAIGenerate} disabled={isGenerating} className={styles.aiGenBtn}>
                      {isGenerating ? 'AI генерирует...' : 'Сгенерировать AI'}
                    </button>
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
                        <option value={3}>3</option>
                        <option value={5}>5</option>
                        <option value={10}>10</option>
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
  onSave: (q: QuestionForm) => void;
  onCancel: () => void;
}

const QuestionEditor: React.FC<QuestionEditorProps> = ({ question, onSave, onCancel }) => {
  const [form, setForm] = useState<QuestionForm>({ ...question });

  const handleChange = (field: keyof QuestionForm, value: string | string[] | QuestionType | number) => {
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
              <option value="TEXT">Текстовый ответ</option>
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
                    <label className={styles.radioLabel}>
                      <input
                        type="radio"
                        name="correctAnswer"
                        checked={form.correctAnswer === opt && opt !== ''}
                        onChange={() => handleChange('correctAnswer', opt)}
                      />
                      Правильный
                    </label>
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

          {form.type === QuestionType.TEXT && (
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
