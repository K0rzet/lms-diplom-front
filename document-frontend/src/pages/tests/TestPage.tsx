import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as RadioGroup from '@radix-ui/react-radio-group';
import { Clock, CheckCircle, XCircle, ArrowLeft, ArrowRight, AlertCircle } from 'lucide-react';
import { Card, Button, Badge, Textarea } from '../../components/ui';
import styles from './TestPage.module.css';

interface Question {
  id: number;
  text: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'TEXT';
  options?: string[];
}

const mockTest = {
  id: 1,
  title: 'Тест по модулю "Функции и модули"',
  description: 'Проверьте свои знания по теме функций в Python',
  timeLimit: 15, // минут
  questions: [
    {
      id: 1,
      text: 'Какое ключевое слово используется для определения функции в Python?',
      type: 'MULTIPLE_CHOICE' as const,
      options: ['function', 'def', 'fn', 'func'],
    },
    {
      id: 2,
      text: 'Функция в Python может возвращать несколько значений',
      type: 'TRUE_FALSE' as const,
      options: ['Верно', 'Неверно'],
    },
    {
      id: 3,
      text: 'Что такое lambda-функция в Python?',
      type: 'MULTIPLE_CHOICE' as const,
      options: [
        'Анонимная функция',
        'Функция с несколькими возвращаемыми значениями',
        'Рекурсивная функция',
        'Встроенная функция',
      ],
    },
    {
      id: 4,
      text: 'Опишите, что происходит при вызове функции с аргументами по умолчанию',
      type: 'TEXT' as const,
    },
    {
      id: 5,
      text: 'Какой оператор используется для импорта модуля в Python?',
      type: 'MULTIPLE_CHOICE' as const,
      options: ['include', 'require', 'import', 'using'],
    },
  ],
};

export function TestPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState(mockTest.timeLimit * 60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [results, setResults] = useState<{
    score: number;
    total: number;
    feedback: string;
  } | null>(null);

  useEffect(() => {
    if (timeLeft <= 0 || isCompleted) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isCompleted]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswer = (questionId: number, answer: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    // Имитация отправки и получения результатов от AI
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    setResults({
      score: 4,
      total: mockTest.questions.length,
      feedback: 'Отличная работа! Вы хорошо усвоили материал по функциям. Обратите внимание на lambda-функции — попробуйте решить дополнительные практические задачи для закрепления.',
    });
    setIsCompleted(true);
    setIsSubmitting(false);
  };

  const question = mockTest.questions[currentQuestion];
  const answeredCount = Object.keys(answers).length;

  if (isCompleted && results) {
    return (
      <div className={styles.page}>
        <Card variant="gradient" padding="lg" className={styles.resultsCard}>
          <div className={styles.resultsHeader}>
            {results.score >= results.total * 0.7 ? (
              <CheckCircle size={64} className={styles.successIcon} />
            ) : (
              <XCircle size={64} className={styles.failIcon} />
            )}
            <h1 className={styles.resultsTitle}>
              {results.score >= results.total * 0.7 ? 'Тест пройден!' : 'Тест не пройден'}
            </h1>
          </div>
          
          <div className={styles.scoreSection}>
            <div className={styles.scoreCircle}>
              <span className={styles.scoreValue}>{results.score}</span>
              <span className={styles.scoreTotal}>из {results.total}</span>
            </div>
            <div className={styles.scorePercent}>
              {Math.round((results.score / results.total) * 100)}%
            </div>
          </div>

          <div className={styles.feedbackSection}>
            <h3>AI-анализ результатов</h3>
            <p>{results.feedback}</p>
          </div>

          <div className={styles.resultsActions}>
            <Button variant="secondary" onClick={() => navigate(-1)}>
              Вернуться к курсу
            </Button>
            <Button onClick={() => window.location.reload()}>
              Пройти заново
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <Button variant="ghost" onClick={() => navigate(-1)} leftIcon={<ArrowLeft size={18} />}>
            Выйти
          </Button>
          <h1 className={styles.title}>{mockTest.title}</h1>
        </div>
        <div className={styles.headerRight}>
          <div className={`${styles.timer} ${timeLeft < 60 ? styles.warning : ''}`}>
            <Clock size={18} />
            {formatTime(timeLeft)}
          </div>
        </div>
      </header>

      <div className={styles.content}>
        <div className={styles.mainContent}>
          <Card variant="gradient" padding="lg" className={styles.questionCard}>
            <div className={styles.questionHeader}>
              <Badge variant="primary">Вопрос {currentQuestion + 1} из {mockTest.questions.length}</Badge>
              <Badge variant={question.type === 'TEXT' ? 'info' : 'default'}>
                {question.type === 'MULTIPLE_CHOICE' && 'Выбор ответа'}
                {question.type === 'TRUE_FALSE' && 'Верно/Неверно'}
                {question.type === 'TEXT' && 'Развёрнутый ответ'}
              </Badge>
            </div>

            <h2 className={styles.questionText}>{question.text}</h2>

            <div className={styles.answerSection}>
              {question.type === 'TEXT' ? (
                <Textarea
                  placeholder="Введите ваш ответ..."
                  value={answers[question.id] || ''}
                  onChange={(e) => handleAnswer(question.id, e.target.value)}
                  rows={5}
                />
              ) : (
                <RadioGroup.Root
                  value={answers[question.id] || ''}
                  onValueChange={(value) => handleAnswer(question.id, value)}
                  className={styles.radioGroup}
                >
                  {question.options?.map((option, index) => (
                    <label key={index} className={styles.radioItem}>
                      <RadioGroup.Item value={option} className={styles.radioButton}>
                        <RadioGroup.Indicator className={styles.radioIndicator} />
                      </RadioGroup.Item>
                      <span>{option}</span>
                    </label>
                  ))}
                </RadioGroup.Root>
              )}
            </div>

            <div className={styles.navigation}>
              <Button
                variant="secondary"
                onClick={() => setCurrentQuestion((prev) => prev - 1)}
                disabled={currentQuestion === 0}
                leftIcon={<ArrowLeft size={18} />}
              >
                Назад
              </Button>

              {currentQuestion === mockTest.questions.length - 1 ? (
                <Button
                  onClick={handleSubmit}
                  isLoading={isSubmitting}
                  disabled={answeredCount < mockTest.questions.length}
                >
                  Завершить тест
                </Button>
              ) : (
                <Button
                  onClick={() => setCurrentQuestion((prev) => prev + 1)}
                  rightIcon={<ArrowRight size={18} />}
                >
                  Далее
                </Button>
              )}
            </div>
          </Card>
        </div>

        <aside className={styles.sidebar}>
          <Card variant="default" padding="md">
            <h3 className={styles.sidebarTitle}>Прогресс</h3>
            <div className={styles.progressInfo}>
              <span>{answeredCount} из {mockTest.questions.length} отвечено</span>
            </div>
            <div className={styles.questionsGrid}>
              {mockTest.questions.map((q, index) => (
                <button
                  key={q.id}
                  className={`${styles.questionDot} ${
                    answers[q.id] ? styles.answered : ''
                  } ${currentQuestion === index ? styles.current : ''}`}
                  onClick={() => setCurrentQuestion(index)}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </Card>

          {answeredCount < mockTest.questions.length && (
            <Card variant="default" padding="md" className={styles.warningCard}>
              <AlertCircle size={18} />
              <span>Ответьте на все вопросы перед завершением</span>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}






