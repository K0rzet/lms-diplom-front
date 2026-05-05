import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { embedApi } from '../../api/client';
import styles from './Embed.module.css';

interface CatalogCourse {
  id: string;
  title: string;
  description?: string;
  creator: { firstName: string; lastName: string };
  studentsCount: number;
  modulesCount: number;
}

const stripHtml = (text: string) =>
  text.replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/gi, ' ').replace(/\s+/g, ' ').trim();

const EmbedCatalogPage = () => {
  const [searchParams] = useSearchParams();
  const apiKey = searchParams.get('apiKey') || '';
  const [courses, setCourses] = useState<CatalogCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    embedApi.getCatalog()
      .then((res) => setCourses(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className={styles.loader}>Загрузка каталога...</div>;

  const embedParams = apiKey ? `?apiKey=${apiKey}` : '';

  return (
    <div className={styles.embedContainer}>
      <div className={styles.courseHero} style={{ marginBottom: 24 }}>
        <h1 className={styles.courseTitle}>Каталог курсов</h1>
        <p className={styles.courseDesc}>Доступные курсы для изучения</p>
      </div>

      <div className={styles.catalogGrid}>
        {courses.map((course) => {
          const desc = course.description ? stripHtml(course.description) : '';
          return (
            <Link key={course.id} to={`/embed/course/${course.id}${embedParams}`} className={styles.catalogCard}>
              <h3 className={styles.catalogTitle}>{course.title}</h3>
              {desc && (
                <p className={styles.catalogDesc}>
                  {desc.length > 120 ? desc.slice(0, 120) + '...' : desc}
                </p>
              )}
              <div className={styles.catalogMeta}>
                <span>👨‍🏫 {course.creator.firstName} {course.creator.lastName}</span>
                <span>📦 {course.modulesCount} модулей</span>
                <span>👥 {course.studentsCount} студентов</span>
              </div>
            </Link>
          );
        })}
        {courses.length === 0 && <p className={styles.empty}>Нет доступных курсов</p>}
      </div>

      <div className={styles.branding}>Powered by <strong>ФокусУма</strong></div>
    </div>
  );
};

export default EmbedCatalogPage;
