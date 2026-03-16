import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, Course } from '../types';
import { coursesApi } from '../api/client';
import styles from './CreateModulePage.module.css';

const CreateModulePage: React.FC = () => {
  const { id: courseId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    order: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchCourse = async () => {
      if (!courseId) return;
      
      try {
        const response = await coursesApi.getById(courseId);
        setCourse(response.data);
      } catch (err: any) {
        setError('Курс не найден');
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourse();
  }, [courseId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: name === 'order' ? parseInt(value, 10) || 1 : value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return;
    
    setError('');
    setIsSubmitting(true);

    try {
      const response = await coursesApi.createModule(courseId, formData);
      navigate(`/courses/${courseId}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка создания модуля');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isTeacher = user?.role === UserRole.TEACHER;
  const isOwner = course?.creator.firstName === user?.firstName;

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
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
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>
            Вернуться к курсам
          </button>
        </div>
      </div>
    );
  }

  if (!isTeacher || !isOwner) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещен</h2>
          <p>Только владелец курса может создавать модули.</p>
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
          <button onClick={() => navigate(`/courses/${courseId}`)} className={styles.breadcrumbLink}>
            {course.title}
          </button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>Создать модуль</span>
        </div>
        
        <h1 className={styles.title}>Создать новый модуль</h1>
        <p className={styles.subtitle}>Курс: {course.title}</p>
      </div>

      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.errorMessage}>{error}</div>}

          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>
              Название модуля *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className={styles.input}
              required
              placeholder="Введите название модуля"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="description" className={styles.label}>
              Описание модуля
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className={styles.textarea}
              rows={4}
              placeholder="Опишите содержание модуля"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="order" className={styles.label}>
              Порядок модуля *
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
              Определяет порядок отображения модуля в курсе
            </small>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              onClick={() => navigate(`/courses/${courseId}`)}
              className={styles.cancelBtn}
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formData.title.trim()}
              className={styles.submitBtn}
            >
              {isSubmitting ? 'Создание...' : 'Создать модуль'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateModulePage;