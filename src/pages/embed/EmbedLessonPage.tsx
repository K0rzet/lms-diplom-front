import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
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

  const htmlContent = lesson.content ? marked.parse(lesson.content) : '';

  return (
    <div className={styles.embedContainer}>
      <div className={styles.header}>
        <div className={styles.breadcrumbs}>{lesson.course.title} &rarr; {lesson.module.title}</div>
        <h1 className={styles.title}>{lesson.title}</h1>
      </div>

      {lesson.content && (
        <div className={styles.lessonContent} dangerouslySetInnerHTML={{ __html: htmlContent as string }} />
      )}

      {lesson.attachments.length > 0 && (
        <div className={styles.attachments}>
          <h3>Материалы</h3>
          <ul>
            {lesson.attachments.map((a) => (
              <li key={a.id}><a href={a.url} target="_blank" rel="noopener noreferrer">{a.originalName}</a></li>
            ))}
          </ul>
        </div>
      )}

      {lesson.tests.length > 0 && (
        <div className={styles.testsSection}>
          <h3>Тесты</h3>
          {lesson.tests.map((t) => (
            <a key={t.id} href={`/embed/test/${t.id}${apiKey ? `?apiKey=${apiKey}` : ''}`} className={styles.testCard} style={{ textDecoration: 'none' }}>
              <span className={styles.testTitle}>{t.title}</span>
              {t.description && <span className={styles.testDesc}>{t.description}</span>}
            </a>
          ))}
        </div>
      )}

      <div className={styles.branding}>Powered by <strong>EduMind</strong></div>
    </div>
  );
};

export default EmbedLessonPage;
