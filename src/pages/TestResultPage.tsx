import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { testsApi } from '../api/client';
import type { TestAttemptSummary } from '../types';
import { marked } from 'marked';
import { functionalStorage } from '../utils/privacyStorage';
import styles from './TestResultPage.module.css';

interface AttemptAnswer {
  id: string;
  text: string;
  isCorrect: boolean | null;
  feedback: string | null;
  question: {
    id: string;
    text: string;
    type: string;
    correctAnswer: string;
    explanation?: string;
  };
  files?: { id: string; originalName: string; url: string; size: number }[];
}

interface AttemptData {
  id: string;
  score: number | null;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
  testId: string;
  test: {
    id: string;
    title: string;
    type?: string;
    questions: { id: string }[];
    lesson?: {
      module?: {
        course?: { id: string; title: string };
      };
    };
  };
  answers: AttemptAnswer[];
}

const TestResultPage: React.FC = () => {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const recommendationsDraftKey = `test-ai-recommendations-v1-${attemptId || 'unknown'}`;
  const checkDraftKey = `test-ai-check-v1-${attemptId || 'unknown'}`;

  const [attempt, setAttempt] = useState<AttemptData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAnswers, setShowAnswers] = useState(false);

  const [aiRecommendations, setAiRecommendations] = useState<string | null>(null);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
  const [recommendationsError, setRecommendationsError] = useState('');
  const [allAttempts, setAllAttempts] = useState<TestAttemptSummary[]>([]);

  const writeRecommendationsDraft = (patch: Record<string, unknown>) => {
    try {
      const raw = functionalStorage.getItem(recommendationsDraftKey);
      const prev = raw ? JSON.parse(raw) : {};
      functionalStorage.setItem(recommendationsDraftKey, JSON.stringify({ ...prev, ...patch, updatedAt: Date.now() }));
    } catch { /* ignore draft storage errors */ }
  };

  const writeCheckDraft = (patch: Record<string, unknown>) => {
    try {
      const raw = functionalStorage.getItem(checkDraftKey);
      const prev = raw ? JSON.parse(raw) : {};
      functionalStorage.setItem(checkDraftKey, JSON.stringify({ ...prev, ...patch, updatedAt: Date.now() }));
    } catch { /* ignore draft storage errors */ }
  };

  useEffect(() => {
    const fetchResult = async () => {
      if (!attemptId) return;
      try {
        const response = await testsApi.getAttemptResult(attemptId);
        setAttempt(response.data);
        try {
          const attRes = await testsApi.getMyAttempts(response.data.testId);
          setAllAttempts(attRes.data.filter((a: TestAttemptSummary) => a.completed));
        } catch {}
      } catch {
        setError('Не удалось загрузить результаты теста');
      } finally {
        setIsLoading(false);
      }
    };
    fetchResult();
  }, [attemptId]);

  useEffect(() => {
    try {
      const raw = functionalStorage.getItem(recommendationsDraftKey);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft.status === 'done' && typeof draft.recommendations === 'string') {
        setAiRecommendations(draft.recommendations);
        setIsLoadingRecommendations(false);
        setRecommendationsError('');
      } else if (draft.status === 'running') {
        setIsLoadingRecommendations(true);
      } else if (draft.status === 'error') {
        setIsLoadingRecommendations(false);
        setRecommendationsError(draft.error || 'Не удалось получить рекомендации. Попробуйте позже.');
      }
    } catch { /* ignore invalid draft */ }
  }, [recommendationsDraftKey]);

  useEffect(() => {
    if (!isLoadingRecommendations) return;
    const timer = window.setInterval(() => {
      try {
        const raw = functionalStorage.getItem(recommendationsDraftKey);
        if (!raw) return;
        const draft = JSON.parse(raw);
        if (draft.status === 'done' && typeof draft.recommendations === 'string') {
          setAiRecommendations(draft.recommendations);
          setRecommendationsError('');
          setIsLoadingRecommendations(false);
        }
        if (draft.status === 'error') {
          setRecommendationsError(draft.error || 'Не удалось получить рекомендации. Попробуйте позже.');
          setIsLoadingRecommendations(false);
        }
      } catch { /* ignore invalid draft */ }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLoadingRecommendations, recommendationsDraftKey]);

  const hasPendingAICheck = Boolean(
    attempt && attempt.test.type !== 'SURVEY' && attempt.answers.some(a => a.isCorrect === null),
  );

  useEffect(() => {
    if (!attemptId || !attempt || attempt.test.type === 'SURVEY') return;
    if (hasPendingAICheck) {
      writeCheckDraft({
        status: 'running',
        attemptId,
        testId: attempt.testId,
        pendingAnswers: attempt.answers.filter(a => a.isCorrect === null).length,
      });
      return;
    }
    writeCheckDraft({
      status: 'done',
      attemptId,
      testId: attempt.testId,
      score: attempt.score,
      checkedAt: Date.now(),
    });
  }, [attempt, attemptId, hasPendingAICheck]);

  useEffect(() => {
    if (!attemptId || !hasPendingAICheck) return;
    const timer = window.setInterval(async () => {
      try {
        const response = await testsApi.getAttemptResult(attemptId);
        setAttempt(response.data);
      } catch { /* keep current result */ }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [attemptId, hasPendingAICheck]);

  const loadAIRecommendations = async () => {
    if (!attempt || aiRecommendations) return;
    setIsLoadingRecommendations(true);
    setRecommendationsError('');
    writeRecommendationsDraft({
      status: 'running',
      attemptId: attempt.id,
      testId: attempt.testId,
      recommendations: null,
      error: '',
    });
    try {
      const response = await testsApi.getAIRecommendations(attempt.id);
      const recommendations = response.data.recommendations;
      setAiRecommendations(recommendations);
      writeRecommendationsDraft({
        status: 'done',
        attemptId: attempt.id,
        testId: attempt.testId,
        recommendations,
        error: '',
      });
    } catch {
      const errorText = 'Не удалось получить рекомендации. Попробуйте позже.';
      setRecommendationsError(errorText);
      writeRecommendationsDraft({
        status: 'error',
        attemptId: attempt.id,
        testId: attempt.testId,
        error: errorText,
      });
    } finally {
      setIsLoadingRecommendations(false);
    }
  };

  const refreshResults = async () => {
    if (!attemptId) return;
    try {
      const response = await testsApi.getAttemptResult(attemptId);
      setAttempt(response.data);
    } catch { /* ignore */ }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getScoreGrade = (score: number) => {
    if (score >= 90) return { grade: 'Отлично', emoji: '🏆', class: styles.gradeExcellent };
    if (score >= 75) return { grade: 'Хорошо', emoji: '👍', class: styles.gradeGood };
    if (score >= 60) return { grade: 'Удовлетворительно', emoji: '📚', class: styles.gradeSatisfactory };
    return { grade: 'Нужно повторить', emoji: '📖', class: styles.gradeFail };
  };

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка результатов...</p>
      </div>
    );
  }

  if (error || !attempt) {
    return (
      <div className={styles.container}>
        <div className={styles.errorCard}>
          <span className={styles.errorIcon}>❌</span>
          <h2>Результаты не найдены</h2>
          <p>{error || 'Возможно, попытка была удалена или произошла ошибка.'}</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>
            ← Вернуться к курсам
          </button>
        </div>
      </div>
    );
  }

  const isSurvey = attempt.test.type === 'SURVEY';
  const score = Math.round(attempt.score ?? 0);
  const totalQuestions = attempt.test.questions.length;
  const correctAnswers = attempt.answers.filter(a => a.isCorrect === true).length;
  const pendingAI = hasPendingAICheck;
  const scoreGrade = getScoreGrade(score);

  const courseId = attempt.test.lesson?.module?.course?.id;
  const courseName = attempt.test.lesson?.module?.course?.title || 'Курс';

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <Link to="/courses" className={styles.breadcrumbLink}>Курсы</Link>
          <span className={styles.breadcrumbSep}>›</span>
          {courseId ? (
            <Link to={`/courses/${courseId}`} className={styles.breadcrumbLink}>{courseName}</Link>
          ) : (
            <span className={styles.breadcrumbCurrent}>{courseName}</span>
          )}
          <span className={styles.breadcrumbSep}>›</span>
          <span className={styles.breadcrumbCurrent}>Результаты теста</span>
        </div>
      </div>

      <div className={styles.resultCard}>
        <div className={styles.resultHeader}>
          <h1 className={styles.testTitle}>{attempt.test.title}</h1>
          <span className={styles.completedDate}>Завершён: {formatDate(attempt.updatedAt)}</span>
        </div>

        <div className={styles.scoreSection}>
          {isSurvey ? (
            <div className={`${styles.scoreCircle} ${styles.gradeExcellent}`}>
              <span className={styles.scoreEmoji}>✅</span>
              <span className={styles.scoreValue}>Готово</span>
              <span className={styles.scoreLabel}>Спасибо за участие!</span>
            </div>
          ) : (
            <>
              <div className={`${styles.scoreCircle} ${scoreGrade.class}`}>
                <span className={styles.scoreEmoji}>{scoreGrade.emoji}</span>
                <span className={styles.scoreValue}>{score}%</span>
                <span className={styles.scoreLabel}>{scoreGrade.grade}</span>
              </div>

              <div className={styles.statsGrid}>
                <div className={styles.statItem}>
                  <span className={styles.statIcon}>✓</span>
                  <div className={styles.statInfo}>
                    <span className={styles.statValue}>{correctAnswers}/{totalQuestions}</span>
                    <span className={styles.statLabel}>правильных</span>
                  </div>
                </div>
                {pendingAI && (
                  <div className={styles.statItem}>
                    <span className={styles.statIcon}>⏳</span>
                    <div className={styles.statInfo}>
                      <span className={styles.statValue}>AI</span>
                      <span className={styles.statLabel}>проверяет</span>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {pendingAI && (
          <div className={styles.pendingBanner}>
            <span>⏳ Некоторые ответы ожидают AI-проверки. Оценка может измениться.</span>
            <button onClick={refreshResults} className={styles.refreshBtn}>Обновить</button>
          </div>
        )}

        <div className={styles.actions}>
          <button
            onClick={() => setShowAnswers(!showAnswers)}
            className={styles.toggleAnswersBtn}
          >
            {showAnswers ? '🙈 Скрыть ответы' : '👁 Показать ответы'}
          </button>
          <Link to={`/tests/${attempt.testId}/take`} className={styles.retakeBtn}>
            🔄 Пройти снова
          </Link>
        </div>
      </div>

      {showAnswers && (
        <div className={styles.answersSection}>
          <h2 className={styles.sectionTitle}>Разбор ответов</h2>
          <div className={styles.answersList}>
            {attempt.answers.map((answer, index) => (
              <div
                key={answer.id}
                className={`${styles.answerCard} ${isSurvey ? styles.pending : (answer.isCorrect === true ? styles.correct : answer.isCorrect === false ? styles.incorrect : styles.pending)}`}
              >
                <div className={styles.answerHeader}>
                  <span className={styles.questionNumber}>Вопрос {index + 1}</span>
                  {!isSurvey && (
                    <span className={`${styles.answerStatus} ${answer.isCorrect === true ? styles.statusCorrect : answer.isCorrect === false ? styles.statusIncorrect : styles.statusPending}`}>
                      {answer.isCorrect === true ? '✓ Верно' : answer.isCorrect === false ? '✗ Неверно' : '⏳ Проверяется'}
                    </span>
                  )}
                </div>

                <p className={styles.questionText}>{answer.question.text}</p>

                <div className={styles.answerDetails}>
                  <div className={styles.answerRow}>
                    <span className={styles.answerLabel}>Ваш ответ:</span>
                    <span className={`${styles.answerValue} ${answer.isCorrect === true ? styles.correctText : answer.isCorrect === false ? styles.incorrectText : ''}`}>
                      {answer.text}
                    </span>
                  </div>
                  {!isSurvey && answer.isCorrect === false && answer.question.type !== 'TEXT' && (
                    <div className={styles.answerRow}>
                      <span className={styles.answerLabel}>Правильный ответ:</span>
                      <span className={`${styles.answerValue} ${styles.correctText}`}>
                        {answer.question.correctAnswer}
                      </span>
                    </div>
                  )}
                </div>

                {answer.files && answer.files.length > 0 && (
                  <div className={styles.answerFiles}>
                    <span className={styles.filesLabel}>📎 Прикреплённые файлы:</span>
                    <div className={styles.filesList}>
                      {answer.files.map(f => (
                        <a key={f.id} href={f.url} download className={styles.fileLink}>
                          {f.originalName}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {answer.feedback && (
                  <div className={styles.feedback}>
                    <strong>💬 Обратная связь:</strong>
                    <p>{answer.feedback}</p>
                    {answer.question.explanation && (
                      <div className={styles.explanation}>
                        <strong>📖 Пояснение:</strong>
                        <p>{answer.question.explanation}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {!isSurvey && <div className={styles.aiSection}>
        <div className={styles.aiHeader}>
          <h2 className={styles.sectionTitle}>🤖 AI-Рекомендации</h2>
          {!aiRecommendations && (
            <button
              onClick={loadAIRecommendations}
              disabled={isLoadingRecommendations}
              className={styles.loadRecommendationsBtn}
            >
              {isLoadingRecommendations ? 'Генерация...' : '✨ Получить рекомендации'}
            </button>
          )}
        </div>

        {recommendationsError && (
          <div className={styles.recommendationsError}>{recommendationsError}</div>
        )}

        {aiRecommendations ? (
          <div className={styles.aiContent}>
            <div
              className={styles.recommendationsText}
              dangerouslySetInnerHTML={{ __html: marked.parse(aiRecommendations) as string }}
            />
          </div>
        ) : (
          <div className={styles.aiPlaceholder}>
            <span className={styles.aiIcon}>🎯</span>
            <p>Получите персонализированные рекомендации от AI на основе ваших ответов</p>
          </div>
        )}
      </div>}

      {allAttempts.length > 1 && (
        <div className={styles.historySection}>
          <h2 className={styles.sectionTitle}>📊 История попыток</h2>
          <div className={styles.attemptsList}>
            {allAttempts.map((att, idx) => (
              <Link
                key={att.id}
                to={`/tests/${att.id}/results`}
                className={`${styles.attemptItem} ${att.id === attemptId ? styles.currentAttempt : ''}`}
              >
                <span className={styles.attemptNum}>
                  {att.id === attemptId ? 'Текущая' : `Попытка ${allAttempts.length - idx}`}
                </span>
                <span className={styles.attemptScore}>{Math.round(att.score ?? 0)}%</span>
                <span className={styles.attemptDate}>{formatDate(att.updatedAt)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className={styles.bottomNav}>
        {courseId ? (
          <Link to={`/courses/${courseId}`} className={styles.backToCourseBtn}>
            ← Вернуться к курсу
          </Link>
        ) : attempt.test.lesson ? (
          <Link to="/courses" className={styles.backToCourseBtn}>
            ← Вернуться к курсам
          </Link>
        ) : (
          <Link to="/my-tests" className={styles.backToCourseBtn}>
            ← Вернуться к тестам
          </Link>
        )}
      </div>
    </div>
  );
};

export default TestResultPage;
