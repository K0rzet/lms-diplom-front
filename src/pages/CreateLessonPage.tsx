import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { coursesApi } from '../api/client';
import styles from './CreateLessonPage.module.css';

const CreateLessonPage: React.FC = () => {
  const { moduleId } = useParams<{ moduleId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({ title: '', content: '', order: 1 });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: name === 'order' ? parseInt(value, 10) || 1 : value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moduleId) return;
    setError('');
    setIsSubmitting(true);
    try {
      await coursesApi.createLesson(moduleId, formData);
      navigate(-1);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка создания урока');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user?.role !== UserRole.TEACHER) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещён</h2>
          <p>Только преподаватели могут создавать уроки.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>Курсы</button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Создать урок</span>
        </div>
        <h1 className={styles.title}>Создать новый урок</h1>
      </div>

      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.errorMessage}>{error}</div>}

          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>Название урока *</label>
            <input type="text" id="title" name="title" value={formData.title} onChange={handleChange} className={styles.input} required placeholder="Введите название урока" />
          </div>

          <div className={styles.field}>
            <label htmlFor="content" className={styles.label}>Содержание урока</label>
            <textarea id="content" name="content" value={formData.content} onChange={handleChange} className={styles.textarea} rows={8} placeholder="Введите содержание урока, лекционный материал..." />
          </div>

          <div className={styles.field}>
            <label htmlFor="order" className={styles.label}>Порядок урока *</label>
            <input type="number" id="order" name="order" value={formData.order} onChange={handleChange} className={styles.input} required min="1" />
            <small className={styles.helpText}>Определяет порядок отображения урока в модуле</small>
          </div>

          <div className={styles.actions}>
            <button type="button" onClick={() => navigate(-1)} className={styles.cancelBtn}>Отмена</button>
            <button type="submit" disabled={isSubmitting || !formData.title.trim()} className={styles.submitBtn}>
              {isSubmitting ? 'Создание...' : 'Создать урок'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateLessonPage;
