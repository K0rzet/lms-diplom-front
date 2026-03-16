import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { coursesApi, testsApi } from '../api/client';
import styles from './LessonViewPage.module.css';

interface LessonData {
  id: string;
  title: string;
  content: string;
  order: number;
  moduleId: string;
  moduleName: string;
  courseId: string;
  courseName: string;
  isCompleted?: boolean;
  tests: {
    id: string;
    title: string;
    description?: string;
    status: string;
    questionsCount: number;
    userAttempts?: number;
    bestScore?: number;
  }[];
  prevLesson?: { id: string; title: string };
  nextLesson?: { id: string; title: string };
}

const LessonViewPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [lesson, setLesson] = useState<LessonData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [isCompleting, setIsCompleting] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    const fetchLesson = async () => {
      if (!lessonId) return;
      
      try {
        const response = await coursesApi.getLesson(lessonId);
        setLesson(response.data);
      } catch (err: any) {
        console.error('Ошибка загрузки урока:', err);
        // Fallback данные
        setLesson({
          id: lessonId,
          title: 'Введение в программирование',
          content: `# Введение в программирование

## Что такое программирование?

Программирование — это процесс создания компьютерных программ с использованием языков программирования. 

### Основные концепции

1. **Переменные** — контейнеры для хранения данных
2. **Функции** — блоки кода, выполняющие определённую задачу
3. **Условия** — принятие решений в коде
4. **Циклы** — повторение действий

## Практика

Попробуйте написать свою первую программу:

\`\`\`javascript
console.log("Привет, мир!");
\`\`\`

## Заключение

В этом уроке мы познакомились с базовыми концепциями программирования.`,
          order: 1,
          moduleId: 'module-1',
          moduleName: 'Модуль 1: Основы',
          courseId: 'course-1',
          courseName: 'Основы программирования',
          isCompleted: false,
          tests: [
            {
              id: 'test-1',
              title: 'Тест: Основы программирования',
              description: 'Проверьте свои знания',
              status: 'PUBLISHED',
              questionsCount: 5,
              userAttempts: 0,
            }
          ],
          nextLesson: { id: 'lesson-2', title: 'Переменные и типы данных' },
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchLesson();
  }, [lessonId]);

  const handleMarkComplete = async () => {
    if (!lessonId || !lesson) return;
    
    setIsCompleting(true);
    try {
      await coursesApi.completeLesson(lessonId);
      setLesson({ ...lesson, isCompleted: true });
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    } catch (err) {
      console.error('Ошибка отметки урока:', err);
    } finally {
      setIsCompleting(false);
    }
  };

  const handleTakeTest = (testId: string) => {
    navigate(`/tests/${testId}/take`);
  };

  const renderMarkdown = (content: string) => {
    const lines = content.split('\n');
    const elements: JSX.Element[] = [];
    let inCodeBlock = false;
    let codeContent = '';
    let codeLanguage = '';

    lines.forEach((line, index) => {
      if (line.startsWith('```')) {
        if (inCodeBlock) {
          elements.push(
            <pre key={`code-${index}`} className={styles.codeBlock}>
              <code className={styles[`language-${codeLanguage}`] || ''}>
                {codeContent.trim()}
              </code>
            </pre>
          );
          codeContent = '';
          codeLanguage = '';
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
          codeLanguage = line.substring(3);
        }
        return;
      }

      if (inCodeBlock) {
        codeContent += line + '\n';
        return;
      }

      if (line.startsWith('# ')) {
        elements.push(<h1 key={index} className={styles.mdH1}>{line.substring(2)}</h1>);
      } else if (line.startsWith('## ')) {
        elements.push(<h2 key={index} className={styles.mdH2}>{line.substring(3)}</h2>);
      } else if (line.startsWith('### ')) {
        elements.push(<h3 key={index} className={styles.mdH3}>{line.substring(4)}</h3>);
      } else if (line.match(/^\d+\.\s\*\*/)) {
        const match = line.match(/^\d+\.\s\*\*(.+?)\*\*\s*—?\s*(.*)/);
        if (match) {
          elements.push(
            <div key={index} className={styles.listItem}>
              <strong>{match[1]}</strong>
              {match[2] && <span> — {match[2]}</span>}
            </div>
          );
        }
      } else if (line.startsWith('- ')) {
        elements.push(
          <li key={index} className={styles.bulletItem}>{line.substring(2)}</li>
        );
      } else if (line.trim() === '') {
        elements.push(<div key={index} className={styles.spacer}></div>);
      } else {
        elements.push(<p key={index} className={styles.paragraph}>{line}</p>);
      }
    });

    return elements;
  };

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка урока...</p>
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className={styles.container}>
        <div className={styles.errorCard}>
          <span className={styles.errorIcon}>😕</span>
          <h2>Урок не найден</h2>
          <p>{error || 'Возможно, урок был удалён или у вас нет доступа'}</p>
          <button onClick={() => navigate('/courses')} className={styles.backBtn}>
            ← Вернуться к курсам
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {showConfetti && <div className={styles.confetti}></div>}
      
      {/* Breadcrumb & Navigation */}
      <div className={styles.topBar}>
        <div className={styles.breadcrumb}>
          <Link to="/courses" className={styles.breadcrumbLink}>Курсы</Link>
          <span className={styles.breadcrumbSep}>›</span>
          <Link to={`/courses/${lesson.courseId}`} className={styles.breadcrumbLink}>
            {lesson.courseName}
          </Link>
          <span className={styles.breadcrumbSep}>›</span>
          <span className={styles.breadcrumbCurrent}>{lesson.moduleName}</span>
        </div>
        
        <div className={styles.progressIndicator}>
          {lesson.isCompleted ? (
            <span className={styles.completedBadge}>✓ Пройден</span>
          ) : (
            <span className={styles.inProgressBadge}>В процессе</span>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className={styles.mainGrid}>
        {/* Lesson Content */}
        <article className={styles.lessonArticle}>
          <header className={styles.lessonHeader}>
            <div className={styles.lessonNumber}>Урок {lesson.order}</div>
            <h1 className={styles.lessonTitle}>{lesson.title}</h1>
          </header>

          <div className={styles.lessonBody}>
            {renderMarkdown(lesson.content)}
          </div>

          {/* Complete Button */}
          {user?.role === UserRole.STUDENT && !lesson.isCompleted && (
            <div className={styles.completeSection}>
              <button 
                onClick={handleMarkComplete}
                disabled={isCompleting}
                className={styles.completeBtn}
              >
                {isCompleting ? (
                  <>
                    <span className={styles.btnSpinner}></span>
                    Сохранение...
                  </>
                ) : (
                  <>
                    ✓ Отметить урок как пройденный
                  </>
                )}
              </button>
            </div>
          )}

          {/* Navigation */}
          <div className={styles.lessonNav}>
            {lesson.prevLesson ? (
              <Link to={`/lessons/${lesson.prevLesson.id}`} className={styles.navPrev}>
                <span className={styles.navLabel}>← Предыдущий</span>
                <span className={styles.navTitle}>{lesson.prevLesson.title}</span>
              </Link>
            ) : <div></div>}
            
            {lesson.nextLesson && (
              <Link to={`/lessons/${lesson.nextLesson.id}`} className={styles.navNext}>
                <span className={styles.navLabel}>Следующий →</span>
                <span className={styles.navTitle}>{lesson.nextLesson.title}</span>
              </Link>
            )}
          </div>
        </article>

        {/* Sidebar */}
        <aside className={styles.sidebar}>
          {/* Tests */}
          {lesson.tests.length > 0 && (
            <div className={styles.sidebarCard}>
              <h3 className={styles.sidebarTitle}>📝 Тесты</h3>
              <div className={styles.testsList}>
                {lesson.tests.map((test) => (
                  <div key={test.id} className={styles.testItem}>
                    <div className={styles.testItemHeader}>
                      <h4>{test.title}</h4>
                      <span className={styles.questionsCount}>
                        {test.questionsCount} вопросов
                      </span>
                    </div>
                    {test.description && (
                      <p className={styles.testItemDesc}>{test.description}</p>
                    )}
                    {test.bestScore !== undefined && (
                      <div className={styles.testScore}>
                        Лучший результат: <strong>{test.bestScore}%</strong>
                      </div>
                    )}
                    <button
                      onClick={() => handleTakeTest(test.id)}
                      className={styles.testBtn}
                      disabled={test.status !== 'PUBLISHED'}
                    >
                      {test.userAttempts && test.userAttempts > 0 
                        ? '🔄 Пройти снова' 
                        : '▶ Начать тест'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Assistant Teaser */}
          <div className={styles.sidebarCard}>
            <h3 className={styles.sidebarTitle}>🤖 AI-Помощник</h3>
            <p className={styles.aiTeaser}>
              Не понимаете что-то? Задайте вопрос AI-ассистенту!
            </p>
            <button 
              className={styles.aiBtn}
              onClick={() => {
                // Открыть чат с контекстом урока
                const event = new CustomEvent('openChat', { 
                  detail: { context: lesson.title } 
                });
                window.dispatchEvent(event);
              }}
            >
              💬 Спросить AI
            </button>
          </div>

          {/* Course Progress */}
          <div className={styles.sidebarCard}>
            <h3 className={styles.sidebarTitle}>📊 Прогресс курса</h3>
            <div className={styles.miniProgress}>
              <div className={styles.miniProgressBar}>
                <div 
                  className={styles.miniProgressFill} 
                  style={{ width: '35%' }}
                ></div>
              </div>
              <span className={styles.miniProgressText}>35% пройдено</span>
            </div>
            <Link to={`/courses/${lesson.courseId}`} className={styles.courseLink}>
              Перейти к курсу →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default LessonViewPage;
