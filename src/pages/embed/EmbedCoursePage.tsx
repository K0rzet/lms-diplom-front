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
  const totalLessons = course.modules.reduce((s, m) => s + m.lessons.length, 0);

  return (
    <div className={styles.embedContainer}>
      <nav className={styles.embedNav}>
        <Link to={`/embed/catalog${embedParams}`} className={styles.backLink}>
          ← Каталог курсов
        </Link>
      </nav>

      <div className={styles.courseHero}>
        <h1 className={styles.courseTitle}>{course.title}</h1>
        <div className={styles.courseMeta}>
          <span className={styles.courseMetaItem}>
            👨‍🏫 {course.creator.firstName} {course.creator.lastName}
          </span>
          <span className={styles.courseMetaItem}>📦 {course.modules.length} модулей</span>
          <span className={styles.courseMetaItem}>📄 {totalLessons} уроков</span>
          <span className={styles.courseMetaItem}>👥 {course.studentsCount} студентов</span>
        </div>
        {course.description && <p className={styles.courseDesc}>{course.description}</p>}
      </div>

      <div className={styles.modulesList}>
        {course.modules.map((mod) => (
          <div key={mod.id} className={styles.moduleCard}>
            <div className={styles.moduleHeader}>
              <span className={styles.moduleOrder}>{mod.order}</span>
              <div>
                <h3 className={styles.moduleTitle}>{mod.title}</h3>
                {mod.description && <p className={styles.moduleDesc}>{mod.description}</p>}
              </div>
            </div>
            <ul className={styles.lessonList}>
              {mod.lessons.map((lesson, idx) => (
                <li key={lesson.id} className={styles.lessonItem}>
                  <Link to={`/embed/lesson/${lesson.id}${embedParams}`} className={styles.lessonLink}>
                    <span className={styles.lessonNum}>{idx + 1}</span>
                    <span>{lesson.title}</span>
                    <span className={styles.lessonArrow}>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className={styles.branding}>Powered by <strong>ФокусУма</strong></div>
    </div>
  );
};

export default EmbedCoursePage;
