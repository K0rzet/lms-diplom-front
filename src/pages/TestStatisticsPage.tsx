import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { testsApi } from '../api/client';
import styles from './TestStatisticsPage.module.css';

interface OptionStat {
  option: string;
  count: number;
  percent: number;
  isCorrect?: boolean;
}

interface QuestionStat {
  questionId: string;
  text: string;
  type: string;
  showStats: boolean;
  total: number;
  options?: OptionStat[];
  textAnswers?: string[];
  correctCount?: number;
  incorrectCount?: number;
  correctPercent?: number;
}

interface StatsData {
  testId: string;
  title: string;
  type: string;
  totalAttempts: number;
  avgScore: number | null;
  questions: QuestionStat[];
}

const TestStatisticsPage: React.FC = () => {
  const { testId } = useParams<{ testId: string }>();
  const navigate = useNavigate();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!testId) return;
    testsApi.getStatistics(testId)
      .then(res => setStats(res.data))
      .catch(err => setError(err?.response?.data?.message || 'Нет доступа к статистике'))
      .finally(() => setIsLoading(false));
  }, [testId]);

  if (isLoading) {
    return <div className={styles.loading}><div className={styles.spinner} /><p>Загрузка статистики...</p></div>;
  }

  if (error || !stats) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Ошибка</h2>
          <p>{error || 'Статистика не найдена'}</p>
          <button onClick={() => navigate(-1)} className={styles.backBtn}>Назад</button>
        </div>
      </div>
    );
  }

  const isSurvey = stats.type === 'SURVEY';

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button onClick={() => navigate(-1)} className={styles.backLink}>← Назад</button>
        <h1 className={styles.title}>Статистика: {stats.title}</h1>
        <p className={styles.subtitle}>
          {isSurvey ? 'Опрос' : 'Тест'} – {stats.totalAttempts} прохождений
        </p>
      </div>

      <div className={styles.summaryCards}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Всего прохождений</span>
          <span className={styles.summaryValue}>{stats.totalAttempts}</span>
        </div>
        {!isSurvey && stats.avgScore !== null && (
          <div className={styles.summaryCard}>
            <span className={styles.summaryLabel}>Средний балл</span>
            <span className={styles.summaryValue}>{Math.round(stats.avgScore)}%</span>
          </div>
        )}
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Вопросов</span>
          <span className={styles.summaryValue}>{stats.questions.length}</span>
        </div>
      </div>

      <div className={styles.questions}>
        {stats.questions.map((q, idx) => (
          <div key={q.questionId} className={styles.questionCard}>
            <div className={styles.questionHeader}>
              <h3 className={styles.questionNum}>Вопрос {idx + 1}</h3>
              <span className={styles.questionTotal}>{q.total} ответов</span>
            </div>
            <p className={styles.questionText}>{q.text}</p>

            {q.options && q.options.length > 0 && (
              <div className={styles.optionBars}>
                {q.options.map((opt, i) => (
                  <div key={i} className={styles.optionRow}>
                    <div className={styles.optionInfo}>
                      <span className={styles.optionLabel}>
                        {!isSurvey && opt.isCorrect !== undefined && (opt.isCorrect ? '✓ ' : '')}
                        {opt.option}
                      </span>
                      <span className={styles.optionCount}>
                        {opt.count} ({opt.percent}%)
                      </span>
                    </div>
                    <div className={styles.barTrack}>
                      <div
                        className={`${styles.barFill} ${!isSurvey && opt.isCorrect ? styles.barCorrect : ''}`}
                        style={{ width: `${opt.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {q.textAnswers && q.textAnswers.length > 0 && (
              <div className={styles.textAnswers}>
                <h4>Текстовые ответы (последние {q.textAnswers.length}):</h4>
                <div className={styles.textAnswersList}>
                  {q.textAnswers.map((a, i) => (
                    <div key={i} className={styles.textAnswer}>{a}</div>
                  ))}
                </div>
              </div>
            )}

            {!isSurvey && q.correctCount !== undefined && (
              <div className={styles.correctBar}>
                <span>Правильных: {q.correctCount} ({q.correctPercent ?? 0}%)</span>
                <span>Неправильных: {q.incorrectCount ?? 0}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TestStatisticsPage;
