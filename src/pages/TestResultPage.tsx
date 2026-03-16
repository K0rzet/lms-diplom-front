import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { testsApi } from '../api/client';
import styles from './TestResultPage.module.css';

interface TestResult {
  id: string;
  testId: string;
  testTitle: string;
  courseName: string;
  courseId: string;
  score: number;
  totalQuestions: number;
  correctAnswers: number;
  completedAt: string;
  timeSpent: number; // в секундах
  answers: {
    questionId: string;
    questionText: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    feedback: string;
    explanation?: string;
  }[];
  aiRecommendations?: string;
  previousAttempts?: {
    id: string;
    score: number;
    completedAt: string;
  }[];
}

const TestResultPage: React.FC = () => {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  
  const [result, setResult] = useState<TestResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAnswers, setShowAnswers] = useState(false);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);

  useEffect(() => {
    const fetchResult = async () => {
      if (!attemptId) return;
      
      try {
        const response = await testsApi.getAttemptResult(attemptId);
        setResult(response.data);
      } catch (err) {
        console.error('Ошибка загрузки результатов:', err);
        // Fallback данные для демонстрации
        setResult({
          id: attemptId,
          testId: 'test-1',
          testTitle: 'Тест: Основы программирования',
          courseName: 'Основы программирования',
          courseId: 'course-1',
          score: 80,
          totalQuestions: 5,
          correctAnswers: 4,
          completedAt: new Date().toISOString(),
          timeSpent: 420,
          answers: [
            {
              questionId: '1',
              questionText: 'Что такое переменная в программировании?',
              userAnswer: 'Контейнер для хранения данных',
              correctAnswer: 'Контейнер для хранения данных',
              isCorrect: true,
              feedback: 'Отлично! Правильный ответ.',
            },
            {
              questionId: '2',
              questionText: 'Какой оператор используется для сравнения в JavaScript?',
              userAnswer: '=',
              correctAnswer: '===',
              isCorrect: false,
              feedback: 'Неверно. Оператор = используется для присваивания. Для сравнения используйте == или ===.',
              explanation: 'Оператор === сравнивает значение и тип, а == только значение.',
            },
            {
              questionId: '3',
              questionText: 'Что выведет console.log(typeof null)?',
              userAnswer: 'object',
              correctAnswer: 'object',
              isCorrect: true,
              feedback: 'Правильно! Это известная особенность JavaScript.',
            },
            {
              questionId: '4',
              questionText: 'Функция, которая вызывает сама себя, называется...',
              userAnswer: 'Рекурсивной',
              correctAnswer: 'Рекурсивной',
              isCorrect: true,
              feedback: 'Верно!',
            },
            {
              questionId: '5',
              questionText: 'Что такое массив?',
              userAnswer: 'Упорядоченная коллекция элементов',
              correctAnswer: 'Упорядоченная коллекция элементов',
              isCorrect: true,
              feedback: 'Отлично!',
            },
          ],
          aiRecommendations: `### Анализ ваших результатов

**Отлично!** Вы показали хороший результат - 80% правильных ответов.

#### Что нужно улучшить:

1. **Операторы сравнения в JavaScript**
   - Изучите разницу между \`=\`, \`==\` и \`===\`
   - Обратите внимание на строгое и нестрогое сравнение
   
#### Рекомендуемые материалы:

- 📖 Раздел "Операторы" в уроке 3
- 🎥 Видео: "Сравнение в JavaScript"
- 💻 Практические задания по операторам

#### Следующие шаги:

Рекомендуем пройти тест ещё раз после изучения дополнительных материалов для закрепления знаний.`,
          previousAttempts: [
            { id: 'prev-1', score: 60, completedAt: new Date(Date.now() - 86400000).toISOString() },
          ],
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchResult();
  }, [attemptId]);

  const loadAIRecommendations = async () => {
    if (!result || result.aiRecommendations) return;
    
    setIsLoadingRecommendations(true);
    try {
      const response = await testsApi.getAIRecommendations(result.id);
      setResult({ ...result, aiRecommendations: response.data.recommendations });
    } catch (err) {
      console.error('Ошибка загрузки рекомендаций:', err);
    } finally {
      setIsLoadingRecommendations(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins} мин ${secs} сек`;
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

  if (!result) {
    return (
      <div className={styles.container}>
        <div className={styles.errorCard}>
          <span className={styles.errorIcon}>❌</span>
          <h2>Результаты не найдены</h2>
          <p>Возможно, попытка была удалена или произошла ошибка.</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>
            ← Вернуться к курсам
          </button>
        </div>
      </div>
    );
  }

  const scoreGrade = getScoreGrade(result.score);

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <Link to="/courses" className={styles.breadcrumbLink}>Курсы</Link>
          <span className={styles.breadcrumbSep}>›</span>
          <Link to={`/courses/${result.courseId}`} className={styles.breadcrumbLink}>
            {result.courseName}
          </Link>
          <span className={styles.breadcrumbSep}>›</span>
          <span className={styles.breadcrumbCurrent}>Результаты теста</span>
        </div>
      </div>

      {/* Result Card */}
      <div className={styles.resultCard}>
        <div className={styles.resultHeader}>
          <h1 className={styles.testTitle}>{result.testTitle}</h1>
          <span className={styles.completedDate}>Завершён: {formatDate(result.completedAt)}</span>
        </div>

        <div className={styles.scoreSection}>
          <div className={`${styles.scoreCircle} ${scoreGrade.class}`}>
            <span className={styles.scoreEmoji}>{scoreGrade.emoji}</span>
            <span className={styles.scoreValue}>{result.score}%</span>
            <span className={styles.scoreLabel}>{scoreGrade.grade}</span>
          </div>

          <div className={styles.statsGrid}>
            <div className={styles.statItem}>
              <span className={styles.statIcon}>✓</span>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{result.correctAnswers}/{result.totalQuestions}</span>
                <span className={styles.statLabel}>правильных</span>
              </div>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statIcon}>⏱</span>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{formatTime(result.timeSpent)}</span>
                <span className={styles.statLabel}>затрачено</span>
              </div>
            </div>
            {result.previousAttempts && result.previousAttempts.length > 0 && (
              <div className={styles.statItem}>
                <span className={styles.statIcon}>📈</span>
                <div className={styles.statInfo}>
                  <span className={styles.statValue}>
                    {result.score > result.previousAttempts[0].score ? '+' : ''}
                    {result.score - result.previousAttempts[0].score}%
                  </span>
                  <span className={styles.statLabel}>прогресс</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className={styles.actions}>
          <button 
            onClick={() => setShowAnswers(!showAnswers)}
            className={styles.toggleAnswersBtn}
          >
            {showAnswers ? '🙈 Скрыть ответы' : '👁 Показать ответы'}
          </button>
          <Link to={`/tests/${result.testId}/take`} className={styles.retakeBtn}>
            🔄 Пройти снова
          </Link>
        </div>
      </div>

      {/* Answers Review */}
      {showAnswers && (
        <div className={styles.answersSection}>
          <h2 className={styles.sectionTitle}>Разбор ответов</h2>
          <div className={styles.answersList}>
            {result.answers.map((answer, index) => (
              <div 
                key={answer.questionId} 
                className={`${styles.answerCard} ${answer.isCorrect ? styles.correct : styles.incorrect}`}
              >
                <div className={styles.answerHeader}>
                  <span className={styles.questionNumber}>Вопрос {index + 1}</span>
                  <span className={`${styles.answerStatus} ${answer.isCorrect ? styles.statusCorrect : styles.statusIncorrect}`}>
                    {answer.isCorrect ? '✓ Верно' : '✗ Неверно'}
                  </span>
                </div>
                
                <p className={styles.questionText}>{answer.questionText}</p>
                
                <div className={styles.answerDetails}>
                  <div className={styles.answerRow}>
                    <span className={styles.answerLabel}>Ваш ответ:</span>
                    <span className={`${styles.answerValue} ${answer.isCorrect ? styles.correctText : styles.incorrectText}`}>
                      {answer.userAnswer}
                    </span>
                  </div>
                  {!answer.isCorrect && (
                    <div className={styles.answerRow}>
                      <span className={styles.answerLabel}>Правильный ответ:</span>
                      <span className={`${styles.answerValue} ${styles.correctText}`}>
                        {answer.correctAnswer}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className={styles.feedback}>
                  <strong>💬 Обратная связь:</strong>
                  <p>{answer.feedback}</p>
                  {answer.explanation && (
                    <div className={styles.explanation}>
                      <strong>📖 Пояснение:</strong>
                      <p>{answer.explanation}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* AI Recommendations */}
      <div className={styles.aiSection}>
        <div className={styles.aiHeader}>
          <h2 className={styles.sectionTitle}>🤖 AI-Рекомендации</h2>
          {!result.aiRecommendations && (
            <button 
              onClick={loadAIRecommendations}
              disabled={isLoadingRecommendations}
              className={styles.loadRecommendationsBtn}
            >
              {isLoadingRecommendations ? 'Генерация...' : '✨ Получить рекомендации'}
            </button>
          )}
        </div>
        
        {result.aiRecommendations ? (
          <div className={styles.aiContent}>
            <div className={styles.recommendationsText}>
              {result.aiRecommendations.split('\n').map((line, index) => {
                if (line.startsWith('### ')) {
                  return <h3 key={index}>{line.substring(4)}</h3>;
                } else if (line.startsWith('#### ')) {
                  return <h4 key={index}>{line.substring(5)}</h4>;
                } else if (line.startsWith('**') && line.endsWith('**')) {
                  return <p key={index}><strong>{line.slice(2, -2)}</strong></p>;
                } else if (line.startsWith('- ')) {
                  return <li key={index}>{line.substring(2)}</li>;
                } else if (line.match(/^\d+\.\s/)) {
                  return <div key={index} className={styles.numberedItem}>{line}</div>;
                } else if (line.trim() === '') {
                  return <br key={index} />;
                } else {
                  return <p key={index}>{line}</p>;
                }
              })}
            </div>
          </div>
        ) : (
          <div className={styles.aiPlaceholder}>
            <span className={styles.aiIcon}>🎯</span>
            <p>Получите персонализированные рекомендации от AI на основе ваших ответов</p>
          </div>
        )}
      </div>

      {/* Previous Attempts */}
      {result.previousAttempts && result.previousAttempts.length > 0 && (
        <div className={styles.historySection}>
          <h2 className={styles.sectionTitle}>📊 История попыток</h2>
          <div className={styles.attemptsList}>
            <div className={`${styles.attemptItem} ${styles.currentAttempt}`}>
              <span className={styles.attemptBadge}>Текущая</span>
              <span className={styles.attemptScore}>{result.score}%</span>
              <span className={styles.attemptDate}>{formatDate(result.completedAt)}</span>
            </div>
            {result.previousAttempts.map((attempt, index) => (
              <div key={attempt.id} className={styles.attemptItem}>
                <span className={styles.attemptNumber}>Попытка {result.previousAttempts!.length - index}</span>
                <span className={styles.attemptScore}>{attempt.score}%</span>
                <span className={styles.attemptDate}>{formatDate(attempt.completedAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <div className={styles.bottomNav}>
        <Link to={`/courses/${result.courseId}`} className={styles.backToCourseBtn}>
          ← Вернуться к курсу
        </Link>
      </div>
    </div>
  );
};

export default TestResultPage;

