import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import type { Test, Question, TestAttemptSummary } from '../types';
import { QuestionType, TestType } from '../types';
import { testsApi } from '../api/client';
import styles from './TestTakePage.module.css';

interface UserAnswer {
  questionId: string;
  answer: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

type Phase = 'info' | 'test';

const TestTakePage: React.FC = () => {
  const { testId } = useParams<{ testId: string }>();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<Phase>('info');
  const [test, setTest] = useState<Test | null>(null);
  const [attempts, setAttempts] = useState<TestAttemptSummary[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<UserAnswer[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [textFiles, setTextFiles] = useState<Record<string, File[]>>({});
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [questionStats, setQuestionStats] = useState<Record<string, Record<string, { count: number; percent: number }>>>({});

  const fetchInfo = useCallback(async () => {
    if (!testId) return;
    try {
      const [testRes, attemptsRes, statsRes] = await Promise.all([
        testsApi.getById(testId),
        testsApi.getMyAttempts(testId).catch(() => ({ data: [] })),
        testsApi.getQuestionStats(testId).catch(() => ({ data: {} })),
      ]);
      setTest(testRes.data);
      setQuestions(testRes.data.questions || []);
      setAttempts(attemptsRes.data);
      setQuestionStats(statsRes.data || {});
    } catch {
      setError('Тест не найден');
    } finally {
      setIsLoading(false);
    }
  }, [testId]);

  useEffect(() => { fetchInfo(); }, [fetchInfo]);

  const handleStartTest = async () => {
    if (!testId) return;
    setIsStarting(true);
    setError('');
    try {
      const res = await testsApi.start(testId);
      setAttemptId(res.data.id);
      setAnswers((questions).map(q => ({ questionId: q.id, answer: '' })));
      setTextFiles({});
      setCurrentQuestionIndex(0);
      setPhase('test');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Не удалось начать тест');
    } finally {
      setIsStarting(false);
    }
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers(prev => prev.map(a => a.questionId === questionId ? { ...a, answer: value } : a));
  };

  const handleSubmit = async () => {
    if (!attemptId) return;
    setIsSubmitting(true);
    try {
      const payload = { answers: answers.map(a => ({ questionId: a.questionId, answer: a.answer })) };
      const result = await testsApi.submit(testId!, payload);
      const resultAnswers = result.data?.answers;
      if (resultAnswers && Object.keys(textFiles).length > 0) {
        for (const ans of resultAnswers) {
          const files = textFiles[ans.question?.id || ''];
          if (files && files.length > 0) {
            for (const file of files) {
              try { await testsApi.uploadAnswerFile(ans.id, file); } catch {}
            }
          }
        }
      }
      navigate(`/tests/${attemptId}/results`);
    } catch {
      setError('Ошибка отправки ответов');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTextFileAdd = (questionId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) setTextFiles(prev => ({ ...prev, [questionId]: [...(prev[questionId] || []), ...Array.from(files)] }));
    const input = fileInputRefs.current[questionId];
    if (input) input.value = '';
  };

  const handleTextFileRemove = (questionId: string, idx: number) => {
    setTextFiles(prev => ({ ...prev, [questionId]: (prev[questionId] || []).filter((_, i) => i !== idx) }));
  };

  const renderQuestion = (question: Question) => {
    const current = answers.find(a => a.questionId === question.id);
    const qStats = question.showStats ? questionStats[question.id] : null;
    if (question.type === QuestionType.MULTIPLE_CHOICE || question.type === QuestionType.TRUE_FALSE) {
      const opts = question.type === QuestionType.TRUE_FALSE && (!question.options || question.options.length === 0)
        ? ['Верно', 'Неверно'] : question.options || [];
      return (
        <div className={styles.options}>
          {opts.map((option, idx) => (
            <label key={idx} className={`${styles.optionLabel} ${current?.answer === option ? styles.selected : ''}`}>
              <input type="radio" name={`q-${question.id}`} value={option} checked={current?.answer === option} onChange={() => handleAnswerChange(question.id, option)} />
              <span className={styles.optionText}>
                {option}
                {qStats && qStats[option] && (
                  <span className={styles.statBadge}>{qStats[option].percent}%</span>
                )}
              </span>
            </label>
          ))}
        </div>
      );
    }
    const qFiles = textFiles[question.id] || [];
    return (
      <div className={styles.textAnswer}>
        <textarea value={current?.answer || ''} onChange={e => handleAnswerChange(question.id, e.target.value)} className={styles.textarea} rows={6} placeholder="Введите ваш ответ..." />
        <div className={styles.attachArea}>
          <label className={styles.attachBtn}>
            + Прикрепить файл
            <input ref={el => { fileInputRefs.current[question.id] = el; }} type="file" multiple onChange={e => handleTextFileAdd(question.id, e)} style={{ display: 'none' }} />
          </label>
          {qFiles.length > 0 && (
            <div className={styles.attachedFiles}>
              {qFiles.map((f, i) => (
                <div key={i} className={styles.attachedChip}>
                  <span className={styles.attachedName}>{f.name}</span>
                  <span className={styles.attachedSize}>{formatFileSize(f.size)}</span>
                  <button onClick={() => handleTextFileRemove(question.id, i)} className={styles.attachedRemove}>x</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (isLoading) {
    return <div className={styles.loading}><div className={styles.spinner} /><p>Загрузка теста...</p></div>;
  }

  if ((error && phase === 'info' && !test) || !test || questions.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Ошибка</h2>
          <p>{error || 'Тест не найден или не содержит вопросов'}</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>Вернуться к курсам</button>
        </div>
      </div>
    );
  }

  const isSurvey = test.type === TestType.SURVEY;

  if (phase === 'info') {
    const completedAttempts = attempts.filter(a => a.completed);
    const maxAttempts = test.maxAttempts;
    const canStart = maxAttempts === null || maxAttempts === undefined || completedAttempts.length < maxAttempts;
    const bestScore = !isSurvey && completedAttempts.length > 0
      ? Math.max(...completedAttempts.map(a => Math.round(a.score ?? 0)))
      : null;

    return (
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.breadcrumb}>
            <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>Курсы</button>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span className={styles.breadcrumbCurrent}>Тест</span>
          </div>
          <h1 className={styles.title}>{test.title}</h1>
          {test.description && <p className={styles.subtitle}>{test.description}</p>}
        </div>

        <div className={styles.infoCard}>
          <div className={styles.infoGrid}>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Вопросов</span>
              <span className={styles.infoValue}>{questions.length}</span>
            </div>
            <div className={styles.infoItem}>
              <span className={styles.infoLabel}>Попыток</span>
              <span className={styles.infoValue}>
                {completedAttempts.length}{maxAttempts ? ` / ${maxAttempts}` : ' (без ограничений)'}
              </span>
            </div>
            {bestScore !== null && (
              <div className={styles.infoItem}>
                <span className={styles.infoLabel}>Лучший результат</span>
                <span className={styles.infoValue}>{bestScore}%</span>
              </div>
            )}
          </div>

          {error && <div className={styles.errorBanner}>{error}</div>}

          {canStart ? (
            <button onClick={handleStartTest} disabled={isStarting} className={styles.startBtn}>
              {isStarting ? 'Загрузка...' : completedAttempts.length > 0 ? (isSurvey ? 'Пройти ещё раз' : 'Пройти ещё раз') : (isSurvey ? 'Начать опрос' : 'Начать тест')}
            </button>
          ) : (
            <div className={styles.limitReached}>
              Достигнут лимит попыток ({maxAttempts}). Больше попыток нет.
            </div>
          )}
        </div>

        {completedAttempts.length > 0 && (
          <div className={styles.historySection}>
            <h2 className={styles.historyTitle}>История попыток</h2>
            <div className={styles.historyList}>
              {completedAttempts.map((a, i) => (
                <Link key={a.id} to={`/tests/${a.id}/results`} className={styles.historyItem}>
                  <span className={styles.historyNum}>Попытка {completedAttempts.length - i}</span>
                  {!isSurvey && <span className={styles.historyScore}>{Math.round(a.score ?? 0)}%</span>}
                  {isSurvey && <span className={styles.historyScore}>Пройден</span>}
                  <span className={styles.historyDate}>{formatDate(a.updatedAt)}</span>
                  <span className={styles.historyArrow}>→</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Test phase
  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>Курсы</button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Тест</span>
        </div>
        <h1 className={styles.title}>{test.title}</h1>
      </div>

      <div className={styles.progress}>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${progress}%` }} />
        </div>
        <div className={styles.progressText}>Вопрос {currentQuestionIndex + 1} из {questions.length}</div>
      </div>

      <div className={styles.content}>
        <div className={styles.questionCard}>
          <div className={styles.questionHeader}>
            <h2 className={styles.questionTitle}>Вопрос {currentQuestionIndex + 1}</h2>
            <div className={styles.questionMeta}>
              <span className={styles.questionType}>
                {currentQuestion.type === QuestionType.MULTIPLE_CHOICE && 'Множественный выбор'}
                {currentQuestion.type === QuestionType.TRUE_FALSE && 'Верно/Неверно'}
                {currentQuestion.type === QuestionType.TEXT && 'Текстовый ответ'}
              </span>
            </div>
          </div>
          <div className={styles.questionContent}>
            <p className={styles.questionText}>{currentQuestion.text}</p>
            {renderQuestion(currentQuestion)}
          </div>
        </div>

        <div className={styles.navigation}>
          <button onClick={() => setCurrentQuestionIndex(i => i - 1)} disabled={currentQuestionIndex === 0} className={styles.navButton}>Предыдущий</button>
          <div className={styles.navCenter}>
            {questions.map((_, idx) => (
              <button key={idx} onClick={() => setCurrentQuestionIndex(idx)} className={`${styles.pageButton} ${idx === currentQuestionIndex ? styles.active : ''}`}>{idx + 1}</button>
            ))}
          </div>
          {currentQuestionIndex === questions.length - 1 ? (
            <button onClick={handleSubmit} disabled={isSubmitting} className={styles.submitButton}>
              {isSubmitting ? 'Отправка...' : isSurvey ? 'Отправить ответы' : 'Завершить тест'}
            </button>
          ) : (
            <button onClick={() => setCurrentQuestionIndex(i => i + 1)} className={styles.navButton}>Следующий</button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestTakePage;
