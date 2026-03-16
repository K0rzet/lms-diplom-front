import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, QuestionType, Lesson } from '../types';
import { testsApi } from '../api/client';
import styles from './CreateTestPage.module.css';

const CreateTestPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId?: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [isIndependentTest, setIsIndependentTest] = useState(!lessonId);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchLesson = async () => {
      if (!lessonId) {
        setIsLoading(false);
        return;
      }
      
      try {
        // Заглушка - в реальном приложении нужен API для получения урока
        setLesson({
          id: lessonId,
          title: 'Урок',
          content: '',
          order: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        setIsLoading(false);
      } catch (err: any) {
        setError('Урок не найден');
        setIsLoading(false);
      }
    };

    fetchLesson();
  }, [lessonId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonId && !isIndependentTest) return;
    
    setError('');
    setIsSubmitting(true);

    try {
      if (isIndependentTest) {
        // Для независимого теста используем заглушку lessonId
        const response = await testsApi.create('independent', formData);
        navigate(`/tests/${response.data.id}/questions`);
      } else if (lessonId) {
        const response = await testsApi.create(lessonId, formData);
        navigate(`/tests/${response.data.id}/questions`);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка создания теста');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isTeacher = user?.role === UserRole.TEACHER;

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка...</p>
      </div>
    );
  }

  if (error && !isIndependentTest) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Ошибка</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>
            Вернуться к курсам
          </button>
        </div>
      </div>
    );
  }

  if (!isTeacher) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещен</h2>
          <p>Только преподаватели могут создавать тесты.</p>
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
          <span className={styles.breadcrumbCurrent}>Создать тест</span>
        </div>
        
        <h1 className={styles.title}>Создать новый тест</h1>
        <p className={styles.subtitle}>
          {isIndependentTest ? 'Независимый тест' : `Урок: ${lesson?.title || 'Загрузка...'}`}
        </p>
      </div>

      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.errorMessage}>{error}</div>}

          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>
              Название теста *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className={styles.input}
              required
              placeholder="Введите название теста"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="description" className={styles.label}>
              Описание теста
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className={styles.textarea}
              rows={4}
              placeholder="Опишите тест, инструкции для студентов..."
            />
          </div>

          <div className={styles.aiSection}>
            <h3 className={styles.aiTitle}>🤖 AI-генерация тестов (в разработке)</h3>
            <p className={styles.aiDescription}>
              В будущих версиях здесь будет возможность автоматически генерировать тесты:
            </p>
            
            <div className={styles.aiFeatures}>
              <div className={styles.aiFeature}>
                <h4>📝 Генерация вопросов</h4>
                <p>AI создаст вопросы на основе содержания урока</p>
                <button type="button" className={styles.aiButton} disabled>
                  🚧 Сгенерировать вопросы
                </button>
              </div>
              
              <div className={styles.aiFeature}>
                <h4>🎯 Адаптивная сложность</h4>
                <p>Автоматическая настройка сложности под уровень студентов</p>
                <button type="button" className={styles.aiButton} disabled>
                  🚧 Настроить сложность
                </button>
              </div>
              
              <div className={styles.aiFeature}>
                <h4>📊 Анализ ответов</h4>
                <p>AI будет анализировать текстовые ответы и давать обратную связь</p>
                <button type="button" className={styles.aiButton} disabled>
                  🚧 Включить AI-анализ
                </button>
              </div>
              
              <div className={styles.aiFeature}>
                <h4>🔄 Варианты тестов</h4>
                <p>Создание множественных вариантов одного теста</p>
                <button type="button" className={styles.aiButton} disabled>
                  🚧 Создать варианты
                </button>
              </div>
            </div>
          </div>

          <div className={styles.manualSection}>
            <h3 className={styles.manualTitle}>✏️ Ручное создание</h3>
            <p className={styles.manualDescription}>
              Пока AI-функции в разработке, вы можете создать тест вручную:
            </p>
            <div className={styles.questionTypes}>
              <div className={styles.questionType}>
                <h4>Множественный выбор</h4>
                <p>Вопросы с несколькими вариантами ответов</p>
              </div>
              <div className={styles.questionType}>
                <h4>Верно/Неверно</h4>
                <p>Простые вопросы с двумя вариантами ответа</p>
              </div>
              <div className={styles.questionType}>
                <h4>Текстовый ответ</h4>
                <p>Открытые вопросы для развернутых ответов</p>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              onClick={() => navigate('/courses')}
              className={styles.cancelBtn}
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formData.title.trim()}
              className={styles.submitBtn}
            >
              {isSubmitting ? 'Создание...' : 'Создать тест и добавить вопросы'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTestPage;