import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { coursesApi } from '../api/client';
import styles from './CreateCoursePage.module.css';

const CreateCoursePage: React.FC = () => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const { user } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await coursesApi.create(formData);
      navigate(`/courses/${response.data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка создания курса');
    } finally {
      setIsLoading(false);
    }
  };

  if (user?.role !== 'TEACHER') {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещен</h2>
          <p>Только преподаватели могут создавать курсы.</p>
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
            <label htmlFor="title" className={styles.label}>
              Название курса *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              className={styles.input}
              required
              placeholder="Введите название курса"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="description" className={styles.label}>
              Описание курса
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              className={styles.textarea}
              rows={6}
              placeholder="Опишите содержание курса, цели обучения и требования к студентам"
            />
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
              disabled={isLoading || !formData.title.trim()}
              className={styles.submitBtn}
            >
              {isLoading ? 'Создание...' : 'Создать курс'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateCoursePage;