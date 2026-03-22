import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, type Course } from '../types';
import { coursesApi } from '../api/client';
import styles from './EditCoursePage.module.css';

const EditCoursePage: React.FC = () => {
  const { id: courseId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState({ title: '', description: '', isEmbeddable: false });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCourse = async () => {
      if (!courseId) return;
      try {
        const response = await coursesApi.getById(courseId);
        setCourse(response.data);
        setFormData({
          title: response.data.title,
          description: response.data.description || '',
          isEmbeddable: response.data.isEmbeddable ?? false,
        });
      } catch {
        setError('Курс не найден');
      } finally {
        setIsLoading(false);
      }
    };
    fetchCourse();
  }, [courseId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    setError('');
    setIsSubmitting(true);
    try {
      await coursesApi.update(courseId, formData);
      navigate(`/courses/${courseId}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка обновления курса');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isTeacher = user?.role === UserRole.TEACHER;
  const isOwner = course?.creator?.id === user?.id;

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        <p>Загрузка...</p>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Ошибка</h2>
          <p>{error || 'Курс не найден'}</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>Вернуться к курсам</button>
        </div>
      </div>
    );
  }

  if (!isTeacher || !isOwner) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещён</h2>
          <p>Только владелец курса может редактировать курс.</p>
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
          <button onClick={() => navigate(`/courses/${courseId}`)} className={styles.breadcrumbLink}>{course.title}</button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Редактировать</span>
        </div>
        <h1 className={styles.title}>Редактировать курс</h1>
        <p className={styles.subtitle}>Внесите изменения в информацию о курсе</p>
      </div>

      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.errorMessage}>{error}</div>}

          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>Название курса *</label>
            <input type="text" id="title" name="title" value={formData.title} onChange={handleChange} className={styles.input} required placeholder="Введите название курса" />
          </div>

          <div className={styles.field}>
            <label htmlFor="description" className={styles.label}>Описание курса</label>
            <textarea id="description" name="description" value={formData.description} onChange={handleChange} className={styles.textarea} rows={6} placeholder="Опишите содержание курса, цели обучения и требования к студентам" />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Видимость курса</label>
            <label className={styles.toggleRow} style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formData.isEmbeddable}
                onChange={(e) => setFormData({ ...formData, isEmbeddable: e.target.checked })}
                style={{ accentColor: '#6366f1', width: 18, height: 18 }}
              />
              <span style={{ color: 'var(--color-text-primary)', fontWeight: 500 }}>Доступен для интеграции</span>
            </label>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem', marginTop: 4 }}>
              Позволяет встраивать этот курс на внешние сайты через iframe
            </p>
          </div>

          <div className={styles.actions}>
            <button type="button" onClick={() => navigate(`/courses/${courseId}`)} className={styles.cancelBtn}>Отмена</button>
            <button type="submit" disabled={isSubmitting || !formData.title.trim()} className={styles.submitBtn}>
              {isSubmitting ? 'Сохранение...' : 'Сохранить изменения'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditCoursePage;
