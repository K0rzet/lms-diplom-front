import { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { embedApi } from '../../api/client';
import styles from './Embed.module.css';

interface EmbedCourse {
  id: string;
  title: string;
  description?: string;
  creator: { firstName: string; lastName: string };
  studentsCount: number;
  modules: {
    id: string;
    title: string;
    description?: string;
    order: number;
    lessons: { id: string; title: string; order: number }[];
  }[];
}

const EmbedCoursePage = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const apiKey = searchParams.get('apiKey') || '';
  const [course, setCourse] = useState<EmbedCourse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    embedApi.getCourse(id)
      .then((res) => setCourse(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Не удалось загрузить курс'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className={styles.loader}>Загрузка курса...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!course) return <div className={styles.error}>Курс не найден</div>;

  const embedParams = apiKey ? `?apiKey=${apiKey}` : '';

  return (
    <div className={styles.embedContainer}>
      <div className={styles.header}>
        <h1 className={styles.title}>{course.title}</h1>
        <div className={styles.meta}>
          <span>Преподаватель: {course.creator.firstName} {course.creator.lastName}</span>
          <span>{course.studentsCount} студентов</span>
        </div>
        {course.description && <p className={styles.description}>{course.description}</p>}
      </div>

      <div className={styles.modulesList}>
        {course.modules.map((mod) => (
          <div key={mod.id} className={styles.moduleCard}>
            <h3 className={styles.moduleTitle}>Модуль {mod.order}: {mod.title}</h3>
            {mod.description && <p className={styles.moduleDesc}>{mod.description}</p>}
            <ul className={styles.lessonList}>
              {mod.lessons.map((lesson) => (
                <li key={lesson.id} className={styles.lessonItem}>
                  <Link to={`/embed/lesson/${lesson.id}${embedParams}`} className={styles.lessonLink}>
                    {lesson.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className={styles.branding}>Powered by <strong>EduMind</strong></div>
    </div>
  );
};

export default EmbedCoursePage;
