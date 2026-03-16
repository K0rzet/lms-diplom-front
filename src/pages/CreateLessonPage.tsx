import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, Module } from '../types';
import { coursesApi } from '../api/client';
import styles from './CreateLessonPage.module.css';

const CreateLessonPage: React.FC = () => {
  const { moduleId } = useParams<{ moduleId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [module, setModule] = useState<Module | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    order: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchModule = async () => {
      if (!moduleId) return;
      
      try {
        // Заглушка - в реальном приложении нужен API для получения модуля
        setModule({
          id: moduleId,
          title: 'Модуль',
          description: '',
          order: 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        setIsLoading(false);
      } catch (err: any) {
        setError('Модуль не найден');
        setIsLoading(false);
      }
    };

    fetchModule();
  }, [moduleId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'order' ? parseInt(value, 10) || 1 : value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moduleId) return;
    
    setError('');
    setIsSubmitting(true);

    try {
      const response = await coursesApi.createLesson(moduleId, formData);
      // Временно перенаправляем на курсы, так как нет courseId в ответе
      navigate('/courses');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка создания урока');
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

  if (error || !module) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Ошибка</h2>
          <p>{error || 'Модуль не найден'}</p>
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
          <p>Только преподаватели могут создавать уроки.</p>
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
          <span className={styles.breadcrumbCurrent}>Создать урок</span>
        </div>
        
        <h1 className={styles.title}>Создать новый урок</h1>
        <p className={styles.subtitle}>Модуль: {module.title}</p>
      </div>

      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.errorMessage}>{error}</div>}

          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>
              Название урока *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className={styles.input}
              required
              placeholder="Введите название урока"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="content" className={styles.label}>
              Содержание урока
            </label>
            <textarea
              id="content"
              name="content"
              value={formData.content}
              onChange={handleChange}
              className={styles.textarea}
              rows={8}
              placeholder="Введите содержание урока, лекционный материал, инструкции..."
            />
            <small className={styles.helpText}>
              Поддерживается Markdown разметка. В будущем здесь будет AI-генерация контента.
            </small>
          </div>

          <div className={styles.field}>
            <label htmlFor="order" className={styles.label}>
              Порядок урока *
            </label>
            <input
              type="number"
              id="order"
              name="order"
              value={formData.order}
              onChange={handleChange}
              className={styles.input}
              required
              min="1"
              placeholder="1"
            />
            <small className={styles.helpText}>
              Определяет порядок отображения урока в модуле
            </small>
          </div>

          <div className={styles.aiSection}>
            <h3 className={styles.aiTitle}>🤖 AI-помощник (в разработке)</h3>
            <p className={styles.aiDescription}>
              В будущих версиях здесь будет возможность:
            </p>
            <ul className={styles.aiFeatures}>
              <li>Автоматическая генерация контента урока на основе темы</li>
              <li>Создание интерактивных элементов</li>
              <li>Генерация вопросов для самопроверки</li>
              <li>Адаптация контента под уровень студента</li>
            </ul>
            <button type="button" className={styles.aiButton} disabled>
              🚧 AI-генерация контента (скоро)
            </button>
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
              {isSubmitting ? 'Создание...' : 'Создать урок'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateLessonPage;