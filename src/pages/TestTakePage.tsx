import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Test, Question, QuestionType } from '../types';
import { testsApi } from '../api/client';
import styles from './TestTakePage.module.css';

interface Answer {
  questionId: string;
  answers: (string | number)[];
  textAnswer?: string;
}

const TestTakePage: React.FC = () => {
  const { testId } = useParams<{ testId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [test, setTest] = useState<Test | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    const fetchTest = async () => {
      if (!testId) return;
      
      try {
        const response = await testsApi.getById(testId);
        setTest(response.data);
        
        // Заглушка - в реальном приложении загружаем вопросы
        const mockQuestions: Question[] = [
          {
            id: '1',
            text: 'Что такое React?',
            type: QuestionType.MULTIPLE_CHOICE,
            options: ['JavaScript библиотека', 'Язык программирования', 'База данных', 'Операционная система'],
            correctAnswers: [0],
            order: 1,
            points: 1,
          },
          {
            id: '2',
            text: 'Какие из следующих утверждений верны?',
            type: QuestionType.CHECKBOX,
            options: ['React использует виртуальный DOM', 'React создан Facebook', 'React работает только с JavaScript', 'React поддерживает TypeScript'],
            correctAnswers: [0, 1, 3],
            order: 2,
            points: 2,
          },
          {
            id: '3',
            text: 'React - это библиотека для создания пользовательских интерфейсов',
            type: QuestionType.TRUE_FALSE,
            options: ['Верно', 'Неверно'],
            correctAnswers: [0],
            order: 3,
            points: 1,
          },
          {
            id: '4',
            text: 'Опишите основные преимущества React',
            type: QuestionType.TEXT,
            order: 4,
            points: 3,
          }
        ];
        
        setQuestions(mockQuestions);
        
        // Инициализируем ответы
        const initialAnswers: Answer[] = mockQuestions.map(q => ({
          questionId: q.id,
          answers: [],
          textAnswer: q.type === QuestionType.TEXT ? '' : undefined,
        }));
        setAnswers(initialAnswers);
        
        setIsLoading(false);
      } catch (err: any) {
        setError('Тест не найден');
        setIsLoading(false);
      }
    };

    fetchTest();
  }, [testId]);

  const handleAnswerChange = (questionId: string, answer: string | number, isMultiple: boolean = false) => {
    setAnswers(prev => prev.map(answerObj => {
      if (answerObj.questionId === questionId) {
        if (isMultiple) {
          const newAnswers = answerObj.answers.includes(answer)
            ? answerObj.answers.filter(a => a !== answer)
            : [...answerObj.answers, answer];
          return { ...answerObj, answers: newAnswers };
        } else {
          return { ...answerObj, answers: [answer] };
        }
      }
      return answerObj;
    }));
  };

  const handleTextAnswerChange = (questionId: string, text: string) => {
    setAnswers(prev => prev.map(answerObj => 
      answerObj.questionId === questionId 
        ? { ...answerObj, textAnswer: text }
        : answerObj
    ));
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    try {
      // В реальном приложении отправляем ответы на сервер
      await new Promise(resolve => setTimeout(resolve, 1000)); // Заглушка
      setIsCompleted(true);
    } catch (err: any) {
      setError('Ошибка отправки ответов');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getCurrentAnswer = (questionId: string) => {
    return answers.find(a => a.questionId === questionId);
  };

  const renderQuestion = (question: Question) => {
    const currentAnswer = getCurrentAnswer(question.id);
    
    switch (question.type) {
      case QuestionType.MULTIPLE_CHOICE:
      case QuestionType.TRUE_FALSE:
        return (
          <div className={styles.options}>
            {question.options?.map((option, index) => (
              <label key={index} className={styles.optionLabel}>
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={index}
                  checked={currentAnswer?.answers.includes(index) || false}
                  onChange={() => handleAnswerChange(question.id, index)}
                />
                <span className={styles.optionText}>{option}</span>
              </label>
            ))}
          </div>
        );
        
      case QuestionType.CHECKBOX:
        return (
          <div className={styles.options}>
            {question.options?.map((option, index) => (
              <label key={index} className={styles.optionLabel}>
                <input
                  type="checkbox"
                  checked={currentAnswer?.answers.includes(index) || false}
                  onChange={() => handleAnswerChange(question.id, index, true)}
                />
                <span className={styles.optionText}>{option}</span>
              </label>
            ))}
          </div>
        );
        
      case QuestionType.TEXT:
        return (
          <div className={styles.textAnswer}>
            <textarea
              value={currentAnswer?.textAnswer || ''}
              onChange={(e) => handleTextAnswerChange(question.id, e.target.value)}
              className={styles.textarea}
              rows={6}
              placeholder="Введите ваш ответ..."
            />
          </div>
        );
        
      default:
        return <div>Тип вопроса не поддерживается</div>;
    }
  };

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка теста...</p>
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

  if (isCompleted) {
    return (
      <div className={styles.container}>
        <div className={styles.completed}>
          <div className={styles.completedIcon}>✅</div>
          <h2>Тест завершен!</h2>
          <p>Спасибо за прохождение теста. Результаты будут доступны в вашем личном кабинете.</p>
          <div className={styles.completedActions}>
            <button onClick={() => navigate('/courses')} className={styles.backBtn}>
              Вернуться к курсам
            </button>
            <button onClick={() => navigate('/dashboard')} className={styles.dashboardBtn}>
              Перейти в дашборд
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>
            Курсы
          </button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Тест</span>
        </div>
        
        <h1 className={styles.title}>{test.title}</h1>
        {test.description && (
          <p className={styles.subtitle}>{test.description}</p>
        )}
      </div>

      <div className={styles.progress}>
        <div className={styles.progressBar}>
          <div 
            className={styles.progressFill} 
            style={{ width: `${progress}%` }}
          ></div>
        </div>
        <div className={styles.progressText}>
          Вопрос {currentQuestionIndex + 1} из {questions.length}
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.questionCard}>
          <div className={styles.questionHeader}>
            <h2 className={styles.questionTitle}>
              Вопрос {currentQuestionIndex + 1}
            </h2>
            <div className={styles.questionMeta}>
              <span className={styles.questionType}>
                {question.type === QuestionType.MULTIPLE_CHOICE && '🔘 Множественный выбор'}
                {question.type === QuestionType.CHECKBOX && '☑️ Несколько вариантов'}
                {question.type === QuestionType.TRUE_FALSE && '❌ Верно/Неверно'}
                {question.type === QuestionType.TEXT && '📝 Текстовый ответ'}
              </span>
              <span className={styles.questionPoints}>
                {currentQuestion.points} баллов
              </span>
            </div>
          </div>
          
          <div className={styles.questionContent}>
            <p className={styles.questionText}>{currentQuestion.text}</p>
            {renderQuestion(currentQuestion)}
          </div>
        </div>

        <div className={styles.navigation}>
          <button
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
            className={styles.navButton}
          >
            ← Предыдущий
          </button>
          
          <div className={styles.navCenter}>
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestionIndex(index)}
                className={`${styles.pageButton} ${
                  index === currentQuestionIndex ? styles.active : ''
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
          
          {currentQuestionIndex === questions.length - 1 ? (
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className={styles.submitButton}
            >
              {isSubmitting ? 'Отправка...' : 'Завершить тест'}
            </button>
          ) : (
            <button
              onClick={handleNext}
              className={styles.navButton}
            >
              Следующий →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestTakePage;