import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { testsApi } from '../api/client';
import {
  getNavigationTrailFromLocation,
  saveNavigationTrail,
  type NavigationTrailState,
} from '../utils/navigationTrail';
import styles from './CreateTestPage.module.css';

const CreateTestPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId?: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const navigationTrail: NavigationTrailState = getNavigationTrailFromLocation(location) || {
    returnTo: lessonId ? `/lessons/${lessonId}` : '/courses',
    returnLabel: lessonId ? 'Вернуться к уроку' : 'Вернуться к курсам',
    breadcrumbs: [{ label: 'Курсы', to: '/courses' }],
  };

  const [formData, setFormData] = useState({ title: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  useEffect(() => {
    saveNavigationTrail(location.pathname, navigationTrail);
  }, [location.pathname, navigationTrail]);

  const handleCancel = () => {
    if (navigationTrail.returnTo) {
      navigate(navigationTrail.returnTo);
      return;
    }
    navigate(-1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonId) return;
    setError('');
    setIsSubmitting(true);
    try {
      const response = await testsApi.create(lessonId, formData);
      const questionsPath = `/tests/${response.data.id}/questions`;
      saveNavigationTrail(questionsPath, navigationTrail);
      navigate(questionsPath, { state: navigationTrail });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка создания теста');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user?.role !== UserRole.TEACHER && user?.role !== UserRole.ADMIN) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещён</h2>
          <p>Только преподаватели и администраторы могут создавать тесты.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          {navigationTrail.breadcrumbs?.map((item) => (
            item.to ? (
              <span key={`${item.label}-${item.to}`} className={styles.breadcrumbItem}>
                <button onClick={() => navigate(item.to!)} className={styles.breadcrumbLink}>{item.label}</button>
                <span className={styles.breadcrumbSeparator}>/</span>
              </span>
            ) : null
          ))}
          <span className={styles.breadcrumbCurrent}>Создать тест</span>
        </div>
        <h1 className={styles.title}>Создать новый тест</h1>
      </div>

      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.errorMessage}>{error}</div>}

          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>Название теста *</label>
            <input type="text" id="title" name="title" value={formData.title} onChange={handleChange} className={styles.input} required placeholder="Введите название теста" />
          </div>

          <div className={styles.field}>
            <label htmlFor="description" className={styles.label}>Описание теста</label>
            <textarea id="description" name="description" value={formData.description} onChange={handleChange} className={styles.textarea} rows={4} placeholder="Опишите тест, инструкции для студентов..." />
          </div>

          <div className={styles.manualSection}>
            <h3 className={styles.manualTitle}>Типы вопросов</h3>
            <p className={styles.manualDescription}>
              После создания теста вы сможете добавить вопросы следующих типов:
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
                <p>Открытые вопросы с проверкой AI</p>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <button type="button" onClick={handleCancel} className={styles.cancelBtn}>Отмена</button>
            <button type="submit" disabled={isSubmitting || !formData.title.trim()} className={styles.submitBtn}>
              {isSubmitting ? 'Создание...' : 'Создать тест и добавить вопросы'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTestPage;
