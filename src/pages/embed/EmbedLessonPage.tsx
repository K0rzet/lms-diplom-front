import { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { marked } from 'marked';
import { embedApi } from '../../api/client';
import styles from './Embed.module.css';

interface EmbedLesson {
  id: string;
  title: string;
  content?: string;
  course: { id: string; title: string };
  module: { id: string; title: string };
  attachments: { id: string; originalName: string; mimeType: string; url: string }[];
  tests: { id: string; title: string; description?: string }[];
}

const EmbedLessonPage = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const apiKey = searchParams.get('apiKey') || '';
  const [lesson, setLesson] = useState<EmbedLesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    embedApi.getLesson(id)
      .then((res) => setLesson(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Не удалось загрузить урок'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className={styles.loader}>Загрузка урока...</div>;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!lesson) return <div className={styles.error}>Урок не найден</div>;

  const embedParams = apiKey ? `?apiKey=${apiKey}` : '';
  const htmlContent = lesson.content ? marked.parse(lesson.content) : '';

  return (
    <div className={styles.embedContainer}>
      <nav className={styles.embedNav}>
        <Link to={`/embed/course/${lesson.course.id}${embedParams}`} className={styles.backLink}>
          ← {lesson.course.title}
        </Link>
        <div className={styles.breadcrumbTrail}>
          <Link to={`/embed/catalog${embedParams}`} className={styles.breadcrumbLink}>Каталог</Link>
          <span className={styles.breadcrumbSep}>›</span>
          <Link to={`/embed/course/${lesson.course.id}${embedParams}`} className={styles.breadcrumbLink}>
            {lesson.course.title}
          </Link>
          <span className={styles.breadcrumbSep}>›</span>
          <span className={styles.breadcrumbCurrent}>{lesson.module.title}</span>
        </div>
      </nav>

      <div className={styles.header}>
        <h1 className={styles.title}>{lesson.title}</h1>
      </div>

      {lesson.content && (
        <div className={styles.lessonContent} dangerouslySetInnerHTML={{ __html: htmlContent as string }} />
      )}

      {lesson.attachments.length > 0 && (
        <div className={styles.attachmentsSection}>
          <h3 className={styles.sectionHeading}>📎 Материалы</h3>
          <div className={styles.attachmentsList}>
            {lesson.attachments.map((a) => (
              <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer" className={styles.attachmentItem}>
                <span className={styles.attachmentIcon}>
                  {a.mimeType.includes('pdf') ? '📕' : a.mimeType.includes('image') ? '🖼️' : '📄'}
                </span>
                <span className={styles.attachmentName}>{a.originalName}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {lesson.tests.length > 0 && (
        <div className={styles.testsSection}>
          <h3 className={styles.sectionHeading}>✅ Тесты</h3>
          <div className={styles.testsList}>
            {lesson.tests.map((t) => (
              <Link key={t.id} to={`/embed/test/${t.id}${embedParams}`} className={styles.testCard}>
                <span className={styles.testTitle}>{t.title}</span>
                {t.description && <span className={styles.testDesc}>{t.description}</span>}
                <span className={styles.testAction}>Пройти тест →</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className={styles.branding}>Powered by <strong>ФокусУма</strong></div>
    </div>
  );
};

export default EmbedLessonPage;
