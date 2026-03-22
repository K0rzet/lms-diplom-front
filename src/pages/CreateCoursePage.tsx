import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, EnrollmentType } from '../types';
import { coursesApi } from '../api/client';
import styles from './CreateCoursePage.module.css';

const ENROLLMENT_LABELS: Record<string, { label: string; desc: string }> = {
  OPEN: { label: 'Открытая запись', desc: 'Любой студент может записаться' },
  BY_REQUEST: { label: 'По запросу', desc: 'Студент отправляет запрос, преподаватель одобряет' },
  CLOSED: { label: 'Закрытая', desc: 'Только по приглашению или записи от преподавателя' },
};

const CreateCoursePage: React.FC = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [enrollmentType, setEnrollmentType] = useState<EnrollmentType>(EnrollmentType.OPEN);
  const [isEmbeddable, setIsEmbeddable] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const response = await coursesApi.create({ title, description, enrollmentType, isEmbeddable });
      navigate(`/courses/${response.data.id}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка создания курса');
    } finally {
      setIsLoading(false);
    }
  };

  if (user?.role !== UserRole.TEACHER && user?.role !== UserRole.ADMIN) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещён</h2>
          <p>Только преподаватели и администраторы могут создавать курсы.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Создать новый курс</h1>
        <p className={styles.subtitle}>Заполните информацию о курсе</p>
      </div>

      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.errorMessage}>{error}</div>}

          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>Название курса *</label>
            <input type="text" id="title" value={title} onChange={e => setTitle(e.target.value)} className={styles.input} required placeholder="Введите название курса" />
          </div>

          <div className={styles.field}>
            <label htmlFor="description" className={styles.label}>Описание курса</label>
            <textarea id="description" value={description} onChange={e => setDescription(e.target.value)} className={styles.textarea} rows={6} placeholder="Опишите содержание курса, цели обучения и требования к студентам" />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Тип записи на курс</label>
            <div className={styles.enrollmentTypes} role="radiogroup" aria-label="Тип записи на курс">
              {Object.entries(ENROLLMENT_LABELS).map(([key, { label, desc }]) => (
                <label
                  key={key}
                  className={`${styles.enrollmentOption} ${enrollmentType === key ? styles.enrollmentOptionActive : ''}`}
                >
                  <input
                    type="radio"
                    name="enrollmentType"
                    value={key}
                    checked={enrollmentType === key}
                    onChange={() => setEnrollmentType(key as EnrollmentType)}
                    className={styles.radioInput}
                  />
                  <div className={styles.enrollmentContent}>
                    <span className={styles.enrollmentLabel}>{label}</span>
                    <span className={styles.enrollmentDesc}>{desc}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Видимость курса</label>
            <div className={styles.switchRow}>
              <span className={styles.switchLabel}>Доступен для интеграции</span>
              <div className={`${styles.switchTrack} ${isEmbeddable ? styles.switchTrackOn : ''}`} onClick={() => setIsEmbeddable(!isEmbeddable)}>
                <div className={styles.switchThumb} />
              </div>
            </div>
            <span className={styles.enrollmentDesc}>
              Позволяет встраивать этот курс на внешние сайты через iframe
            </span>
          </div>

          <div className={styles.actions}>
            <button type="button" onClick={() => navigate('/courses')} className={styles.cancelBtn}>Отмена</button>
            <button type="submit" disabled={isLoading || !title.trim()} className={styles.submitBtn}>
              {isLoading ? 'Создание...' : 'Создать курс'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateCoursePage;
