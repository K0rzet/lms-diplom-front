import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, type Course, type TestAttempt } from '../types';
import { coursesApi, usersApi } from '../api/client';
import styles from './DashboardPage.module.css';

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [testAttempts, setTestAttempts] = useState<TestAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [coursesResponse, enrollmentsResponse, testAttemptsResponse] = await Promise.all([
          coursesApi.getAll(),
          usersApi.getEnrollments(),
          usersApi.getTestAttempts(),
        ]);

        setCourses(coursesResponse.data);
        setEnrollments(enrollmentsResponse.data);
        setTestAttempts(testAttemptsResponse.data);
      } catch (error) {
        console.error('Ошибка загрузки данных:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка...</p>
      </div>
    );
  }

  const isTeacher = user?.role === UserRole.TEACHER;
  const recentAttempts = testAttempts.slice(0, 5);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          Добро пожаловать, {user?.firstName}!
        </h1>
        <p className={styles.subtitle}>
          {isTeacher ? 'Панель преподавателя' : 'Панель студента'}
        </p>
      </div>

      <div className={styles.grid}>
        {/* Статистика */}
        <div className={styles.stats}>
          <h2 className={styles.sectionTitle}>Статистика</h2>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statNumber}>
                {isTeacher ? courses.length : enrollments.length}
              </div>
              <div className={styles.statLabel}>
                {isTeacher ? 'Мои курсы' : 'Записанные курсы'}
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statNumber}>
                {testAttempts.length}
              </div>
              <div className={styles.statLabel}>
                Пройденные тесты
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statNumber}>
                {testAttempts.filter(t => t.completed).length}
              </div>
              <div className={styles.statLabel}>
                Завершенные тесты
              </div>
            </div>
          </div>
        </div>

        {/* Курсы */}
        <div className={styles.courses}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              {isTeacher ? 'Мои курсы' : 'Доступные курсы'}
            </h2>
            {isTeacher && (
              <Link to="/create-course" className={styles.createBtn}>
                Создать курс
              </Link>
            )}
          </div>

          <div className={styles.coursesGrid}>
            {(isTeacher ? courses : courses.filter(course => 
              enrollments.some(e => e.course.id === course.id)
            )).slice(0, 6).map((course) => (
              <Link
                key={course.id}
                to={`/courses/${course.id}`}
                className={styles.courseCard}
              >
                <h3 className={styles.courseTitle}>{course.title}</h3>
                <p className={styles.courseDescription}>
                  {course.description || 'Описание отсутствует'}
                </p>
                <div className={styles.courseMeta}>
                  <span className={styles.courseAuthor}>
                    {course.creator.firstName} {course.creator.lastName}
                  </span>
                  {course._count && (
                    <span className={styles.courseStudents}>
                      {course._count.enrollments} студентов
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {courses.length > 6 && (
            <div className={styles.viewAll}>
              <Link to="/courses" className={styles.viewAllLink}>
                Посмотреть все курсы
              </Link>
            </div>
          )}
        </div>

        {/* Последние тесты */}
        {!isTeacher && recentAttempts.length > 0 && (
          <div className={styles.recentTests}>
            <h2 className={styles.sectionTitle}>Последние тесты</h2>
            <div className={styles.testsList}>
              {recentAttempts.map((attempt) => (
                <div key={attempt.id} className={styles.testItem}>
                  <div className={styles.testInfo}>
                    <h4 className={styles.testTitle}>{attempt.test.title}</h4>
                    <p className={styles.testCourse}>
                      {attempt.test.title}
                    </p>
                  </div>
                  <div className={styles.testScore}>
                    {attempt.completed ? (
                      <span className={styles.score}>
                        {attempt.score?.toFixed(1)}%
                      </span>
                    ) : (
                      <span className={styles.incomplete}>Не завершен</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;