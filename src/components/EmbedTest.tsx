import React, { useState, useEffect } from 'react';
import { Test, Question, QuestionType, TestAttempt } from '../types';
import { testsApi } from '../api/client';
import styles from './EmbedTest.module.css';

interface EmbedTestProps {
  testId: string;
  apiKey?: string;
  onComplete?: (result: TestAttempt) => void;
  theme?: 'light' | 'dark';
  width?: string;
  height?: string;
}

const EmbedTest: React.FC<EmbedTestProps> = ({
  testId,
  apiKey,
  onComplete,
  theme = 'light',
  width = '100%',
  height = '600px'
}) => {
  const [test, setTest] = useState<Test | null>(null);
  const [attempt, setAttempt] = useState<TestAttempt | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchTest = async () => {
      try {
        const response = await testsApi.getById(testId);
        setTest(response.data);
        
        // Start test attempt
        const attemptResponse = await testsApi.start(testId);
        setAttempt(attemptResponse.data);
      } catch (err: any) {
        setError('Ошибка загрузки теста');
      } finally {
        setIsLoading(false);
      }
    };

    fetchTest();
  }, [testId]);

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const handleNext = () => {
    if (test?.questions && currentQuestionIndex < test.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (!test || !attempt) return;

    setIsSubmitting(true);
    try {
      const submitData = {
        answers: Object.entries(answers).map(([questionId, answer]) => ({
          questionId,
          answer
        }))
      };

      const response = await testsApi.submit(testId, submitData);
      setAttempt(response.data);
      
      if (onComplete) {
        onComplete(response.data);
      }
    } catch (err: any) {
      setError('Ошибка отправки ответов');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderQuestion = (question: Question) => {
    const currentAnswer = answers[question.id] || '';

    switch (question.type) {
      case QuestionType.MULTIPLE_CHOICE:
        return (
          <div className={styles.questionOptions}>
            {question.options.map((option, index) => (
              <label key={index} className={styles.option}>
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option}
                  checked={currentAnswer === option}
                  onChange={(e) => handleAnswerChange(question.id, e.target.value)}
                />
                <span className={styles.optionText}>{option}</span>
              </label>
            ))}
          </div>
        );

      case QuestionType.TRUE_FALSE:
        return (
          <div className={styles.questionOptions}>
            <label className={styles.option}>
              <input
                type="radio"
                name={`question-${question.id}`}
                value="true"
                checked={currentAnswer === 'true'}
                onChange={(e) => handleAnswerChange(question.id, e.target.value)}
              />
              <span className={styles.optionText}>Верно</span>
            </label>
            <label className={styles.option}>
              <input
                type="radio"
                name={`question-${question.id}`}
                value="false"
                checked={currentAnswer === 'false'}
                onChange={(e) => handleAnswerChange(question.id, e.target.value)}
              />
              <span className={styles.optionText}>Неверно</span>
            </label>
          </div>
        );

      case QuestionType.TEXT:
        return (
          <textarea
            value={currentAnswer}
            onChange={(e) => handleAnswerChange(question.id, e.target.value)}
            className={styles.textAnswer}
            placeholder="Введите ваш ответ..."
            rows={4}
          />
        );

      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className={`${styles.container} ${styles[theme]}`} style={{ width, height }}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Загрузка теста...</p>
        </div>
      </div>
    );
  }

  if (error || !test) {
    return (
      <div className={`${styles.container} ${styles[theme]}`} style={{ width, height }}>
        <div className={styles.error}>
          <h3>Ошибка</h3>
          <p>{error || 'Тест не найден'}</p>
        </div>
      </div>
    );
  }

  if (attempt?.completed) {
    return (
      <div className={`${styles.container} ${styles[theme]}`} style={{ width, height }}>
        <div className={styles.results}>
          <h2>Результаты теста</h2>
          <div className={styles.score}>
            <span className={styles.scoreValue}>
              {attempt.score?.toFixed(1)}%
            </span>
            <span className={styles.scoreLabel}>Правильных ответов</span>
          </div>
          <p className={styles.completionMessage}>
            Тест завершен! Спасибо за участие.
          </p>
        </div>
      </div>
    );
  }

  const currentQuestion = test.questions?.[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === (test.questions?.length || 0) - 1;
  const hasAnswer = currentQuestion && answers[currentQuestion.id];

  return (
    <div className={`${styles.container} ${styles[theme]}`} style={{ width, height }}>
      <div className={styles.header}>
        <h2 className={styles.testTitle}>{test.title}</h2>
        <div className={styles.progress}>
          <span className={styles.progressText}>
            Вопрос {currentQuestionIndex + 1} из {test.questions?.length || 0}
          </span>
          <div className={styles.progressBar}>
            <div 
              className={styles.progressFill}
              style={{ 
                width: `${((currentQuestionIndex + 1) / (test.questions?.length || 1)) * 100}%` 
              }}
            />
          </div>
        </div>
      </div>

      {currentQuestion && (
        <div className={styles.question}>
          <h3 className={styles.questionText}>{currentQuestion.text}</h3>
          {renderQuestion(currentQuestion)}
        </div>
      )}

      <div className={styles.navigation}>
        <button
          onClick={handlePrevious}
          disabled={currentQuestionIndex === 0}
          className={styles.navButton}
        >
          Назад
        </button>
        
        {isLastQuestion ? (
          <button
            onClick={handleSubmit}
            disabled={!hasAnswer || isSubmitting}
            className={styles.submitButton}
          >
            {isSubmitting ? 'Отправка...' : 'Завершить тест'}
          </button>
        ) : (
          <button
            onClick={handleNext}
            disabled={!hasAnswer}
            className={styles.navButton}
          >
            Далее
          </button>
        )}
      </div>
    </div>
  );
};

export default EmbedTest;