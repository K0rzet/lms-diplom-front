import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, type Course } from '../types';
import { coursesApi } from '../api/client';
import styles from './CourseDetailsPage.module.css';

const CourseDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchCourse = async () => {
      if (!id) return;
      
      try {
        const response = await coursesApi.getById(id);
        setCourse(response.data);
      } catch (err: any) {
        setError('Курс не найден');
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourse();
  }, [id]);

  const handleEnroll = async () => {
    if (!id) return;
    
    setIsEnrolling(true);
    try {
      await coursesApi.enroll(id);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Ошибка записи на курс');
    } finally {
      setIsEnrolling(false);
    }
  };

  const isTeacher = user?.role === UserRole.TEACHER;
  const isOwner = course?.creator.firstName === user?.firstName;

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка курса...</p>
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

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.breadcrumb}>
          <button onClick={() => navigate('/courses')} className={styles.breadcrumbLink}>
            Курсы
          </button>
          <span className={styles.breadcrumbSeparator}>/</span>
          <span className={styles.breadcrumbCurrent}>{course.title}</span>
        </div>
        
        <h1 className={styles.title}>{course.title}</h1>
        <p className={styles.description}>{course.description}</p>
        
        <div className={styles.meta}>
          <div className={styles.metaItem}>
            <span className={styles.metaLabel}>Преподаватель:</span>
            <span className={styles.metaValue}>
              {course.creator.firstName} {course.creator.lastName}
            </span>
          </div>
          {course._count && (
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Студентов:</span>
              <span className={styles.metaValue}>{course._count.enrollments}</span>
            </div>
          )}
        </div>
      </div>

      <div className={styles.content}>
        {course.modules && course.modules.length > 0 ? (
          <div className={styles.modules}>
            <h2 className={styles.sectionTitle}>Модули курса</h2>
            {course.modules.map((module, index) => (
              <div key={module.id} className={styles.module}>
                <div className={styles.moduleHeader}>
                  <h3 className={styles.moduleTitle}>
                    Модуль {index + 1}: {module.title}
                  </h3>
                  {module.description && (
                    <p className={styles.moduleDescription}>{module.description}</p>
                  )}
                </div>
                
                <div className={styles.moduleContent}>
                  {module.lessons && module.lessons.length > 0 && (
                    <div className={styles.lessons}>
                      {module.lessons.map((lesson, lessonIndex) => (
                        <div key={lesson.id} className={styles.lesson}>
                          <div className={styles.lessonInfo}>
                            <h4 className={styles.lessonTitle}>
                              Урок {lessonIndex + 1}: {lesson.title}
                            </h4>
                            {lesson.content && (
                              <p className={styles.lessonContent}>{lesson.content}</p>
                            )}
                          </div>
                          
                          <div className={styles.lessonActions}>
                            {lesson.tests && lesson.tests.length > 0 && (
                              <div className={styles.tests}>
                                {lesson.tests.map((test) => (
                                  <div key={test.id} className={styles.test}>
                                    <span className={styles.testTitle}>{test.title}</span>
                                    <span className={`${styles.testStatus} ${styles[test.status.toLowerCase()]}`}>
                                      {test.status === 'PUBLISHED' ? 'Доступен' : 'Черновик'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            <div className={styles.lessonButtons}>
                              {isTeacher && isOwner ? (
                                <>
                                  <button
                                    onClick={() => navigate(`/lessons/${lesson.id}/test/create`)}
                                    className={styles.addTestBtn}
                                  >
                                    + Добавить тест
                                  </button>
                                  {lesson.tests && lesson.tests.length > 0 && (
                                    <button
                                      onClick={() => navigate(`/tests/${lesson.tests![0].id}/questions`)}
                                      className={styles.manageQuestionsBtn}
                                    >
                                      ✏️ Управление вопросами
                                    </button>
                                  )}
                                </>
                              ) : (
                                <>
                                  {lesson.tests && lesson.tests.length > 0 && (
                                    <button
                                      onClick={() => navigate(`/tests/${lesson.tests![0].id}/take`)}
                                      className={styles.takeTestBtn}
                                    >
                                      📝 Пройти тест
                                    </button>
                                  )}
                                  <button
                                    onClick={() => navigate(`/lessons/${lesson.id}`)}
                                    className={styles.viewLessonBtn}
                                  >
                                    👁️ Просмотреть урок
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {isTeacher && isOwner && (
                    <div className={styles.addLessonSection}>
                      <button
                        onClick={() => navigate(`/modules/${module.id}/lessons/create`)}
                        className={styles.addLessonBtn}
                      >
                        + Добавить урок в модуль
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <h3>Модули не добавлены</h3>
            <p>Преподаватель еще не добавил модули к этому курсу.</p>
          </div>
        )}
      </div>

      <div className={styles.actions}>
        {!isTeacher && (
          <button
            onClick={handleEnroll}
            disabled={isEnrolling}
            className={styles.enrollBtn}
          >
            {isEnrolling ? 'Запись...' : 'Записаться на курс'}
          </button>
        )}
        
        {isTeacher && isOwner && (
          <div className={styles.teacherActions}>
            <button
              onClick={() => navigate(`/courses/${course.id}/edit`)}
              className={styles.editBtn}
            >
              Редактировать курс
            </button>
            <button
              onClick={() => navigate(`/courses/${course.id}/modules/create`)}
              className={styles.addModuleBtn}
            >
              Добавить модуль
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseDetailsPage;