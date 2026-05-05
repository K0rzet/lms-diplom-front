import { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { embedApi } from '../../api/client';
import styles from './Embed.module.css';

interface EmbedQuestion {
  id: string;
  text: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'TEXT';
  options: string[];
  showStats?: boolean;
}

interface EmbedTestData {
  id: string;
  title: string;
  description?: string;
  type?: string;
  questions: EmbedQuestion[];
  course: { id: string; title: string } | null;
}

const EmbedTestPage = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const apiKey = searchParams.get('apiKey') || '';
  const externalUid = searchParams.get('uid') || '';

  const [test, setTest] = useState<EmbedTestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);

  useEffect(() => {
    if (!id) return;
    embedApi.getTest(id)
      .then((res) => setTest(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Не удалось загрузить тест'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = () => {
    setSubmitted(true);
    window.parent?.postMessage({
      type: 'edumind-test-complete',
      testId: id,
      answers,
      answeredCount: Object.keys(answers).length,
      totalQuestions: test?.questions.length || 0,
      externalUserId: externalUid || undefined,
      testType: test?.type || 'TEST',
    }, '*');
  };

  const isSurvey = test?.type === 'SURVEY';

  if (loading) return <div className={styles.loader}>Загрузка {isSurvey ? 'опроса' : 'теста'}...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!test) return <div className={styles.error}>Тест не найден</div>;

  if (submitted) {
    return (
      <div className={styles.embedContainer}>
        <div className={styles.resultCard}>
          <div className={styles.resultIcon}>&#10003;</div>
          <h2>{isSurvey ? 'Опрос завершён' : 'Тест завершён'}</h2>
          <p>Вы ответили на {Object.keys(answers).length} из {test.questions.length} вопросов</p>
          {isSurvey && <p>Спасибо за участие!</p>}
        </div>
        <div className={styles.branding}>Powered by <strong>ФокусУма</strong></div>
      </div>
    );
  }

  const question = test.questions[currentQuestion];

  return (
    <div className={styles.embedContainer}>
      {test.course && (
        <nav className={styles.embedNav}>
          <Link to={`/embed/course/${test.course.id}${apiKey ? `?apiKey=${apiKey}` : ''}`} className={styles.backLink}>
            ← {test.course.title}
          </Link>
        </nav>
      )}

      <div className={styles.header}>
        <h1 className={styles.title}>
          {test.title}
          {isSurvey && <span className={styles.surveyTag}>Опрос</span>}
        </h1>
        {test.description && <p className={styles.description}>{test.description}</p>}
        <div className={styles.progress}>Вопрос {currentQuestion + 1} из {test.questions.length}</div>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${((currentQuestion + 1) / test.questions.length) * 100}%` }} />
        </div>
        <div className={styles.stepDots}>
          {test.questions.map((q, idx) => (
            <button
              key={q.id}
              className={`${styles.stepDot} ${idx === currentQuestion ? styles.stepDotActive : ''} ${answers[q.id] ? styles.stepDotAnswered : ''}`}
              onClick={() => setCurrentQuestion(idx)}
              title={`Вопрос ${idx + 1}`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.questionCard}>
        <h3 className={styles.questionText}>{question.text}</h3>

        {(question.type === 'MULTIPLE_CHOICE' || question.type === 'TRUE_FALSE') && (
          <div className={styles.options}>
            {(question.type === 'TRUE_FALSE' && (!question.options || question.options.length === 0)
              ? ['Верно', 'Неверно']
              : question.options
            ).map((opt, idx) => (
              <label key={idx} className={`${styles.option} ${answers[question.id] === opt ? styles.optionSelected : ''}`}>
                <input type="radio" name={question.id} value={opt} checked={answers[question.id] === opt}
                  onChange={() => handleAnswer(question.id, opt)} />
                <span className={styles.optionLabel}>{opt}</span>
              </label>
            ))}
          </div>
        )}

        {question.type === 'TEXT' && (
          <textarea className={styles.textAnswer} placeholder="Введите ваш ответ..."
            value={answers[question.id] || ''} onChange={(e) => handleAnswer(question.id, e.target.value)} rows={4} />
        )}
      </div>

      <div className={styles.navigation}>
        <button className={styles.navBtn} onClick={() => setCurrentQuestion((p) => p - 1)} disabled={currentQuestion === 0}>
          Назад
        </button>
        {currentQuestion < test.questions.length - 1 ? (
          <button className={`${styles.navBtn} ${styles.navBtnPrimary}`} onClick={() => setCurrentQuestion((p) => p + 1)}>
            Далее
          </button>
        ) : (
          <button className={`${styles.navBtn} ${styles.navBtnSubmit}`} onClick={handleSubmit}>
            {isSurvey ? 'Отправить ответы' : 'Завершить тест'}
          </button>
        )}
      </div>

      <div className={styles.branding}>Powered by <strong>ФокусУма</strong></div>
    </div>
  );
};

export default EmbedTestPage;
