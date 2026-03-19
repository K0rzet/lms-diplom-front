import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, CourseStatus, type Course, type TestAttempt } from '../types';
import { coursesApi, usersApi } from '../api/client';
import styles from './DashboardPage.module.css';

interface Enrollment {
  id: string;
  course: Course;
  enrolledAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Черновик',
  PUBLISHED: 'Опубликован',
  ARCHIVED: 'В архиве',
};

const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [myCourses, setMyCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [testAttempts, setTestAttempts] = useState<TestAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isTeacher = user?.role === UserRole.TEACHER;
  const isAdmin = user?.role === UserRole.ADMIN;
  const isStudent = user?.role === UserRole.STUDENT;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const promises: Promise<unknown>[] = [];

        if (isTeacher && user) {
          promises.push(
            coursesApi.getAll({ teacherId: user.id, status: 'ALL' }).then(r => setMyCourses(r.data)),
          );
        }

        if (isStudent) {
          promises.push(
            usersApi.getEnrollments().then(r => setEnrollments(r.data)),
          );
        }

        promises.push(
          usersApi.getTestAttempts().then(r => setTestAttempts(r.data)).catch(() => {}),
        );

        await Promise.all(promises);
      } catch {
        /* handled by empty states */
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [user, isTeacher, isStudent]);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner} />
        <p>Загрузка...</p>
      </div>
    );
  }

  const recentAttempts = testAttempts.slice(0, 5);
  const teacherDrafts = myCourses.filter(c => c.status === CourseStatus.DRAFT);
  const teacherPublished = myCourses.filter(c => c.status === CourseStatus.PUBLISHED);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>
          Добро пожаловать, {user?.firstName}!
        </h1>
        <p className={styles.subtitle}>
          {isAdmin ? 'Панель администратора' : isTeacher ? 'Панель преподавателя' : 'Панель студента'}
        </p>
      </div>

      <div className={styles.grid}>
        <div className={styles.stats}>
          <h2 className={styles.sectionTitle}>Статистика</h2>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statNumber}>
                {isTeacher ? myCourses.length : enrollments.length}
              </div>
              <div className={styles.statLabel}>
                {isTeacher ? 'Мои курсы' : 'Записанные курсы'}
              </div>
            </div>
            {isTeacher && (
              <div className={styles.statCard}>
                <div className={styles.statNumber}>{teacherDrafts.length}</div>
                <div className={styles.statLabel}>Черновики</div>
              </div>
            )}
            <div className={styles.statCard}>
              <div className={styles.statNumber}>{testAttempts.length}</div>
              <div className={styles.statLabel}>
                {isTeacher ? 'Попытки тестов' : 'Пройденные тесты'}
              </div>
            </div>
          </div>
        </div>

        <div className={styles.courses}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              {isTeacher ? 'Мои курсы' : 'Мои записи'}
            </h2>
            {isTeacher && (
              <Link to="/create-course" className={styles.createBtn}>
                + Создать курс
              </Link>
            )}
          </div>

          <div className={styles.coursesGrid}>
            {isTeacher ? (
              myCourses.length > 0 ? myCourses.slice(0, 6).map(course => (
                <Link key={course.id} to={`/courses/${course.id}`} className={styles.courseCard}>
                  <div className={styles.courseCardHeader}>
                    <h3 className={styles.courseTitle}>{course.title}</h3>
                    <span className={`${styles.statusBadge} ${styles[`status_${course.status}`]}`}>
                      {STATUS_LABELS[course.status] || course.status}
                    </span>
                  </div>
                  <p className={styles.courseDescription}>
                    {course.description || 'Описание отсутствует'}
                  </p>
                  <div className={styles.courseMeta}>
                    {course._count && (
                      <span className={styles.courseStudents}>
                        {course._count.enrollments} студентов
                      </span>
                    )}
                  </div>
                </Link>
              )) : (
                <div className={styles.emptyState}>
                  <p>У вас пока нет курсов.</p>
                  <Link to="/create-course" className={styles.createBtn}>Создать первый курс</Link>
                </div>
              )
            ) : (
              enrollments.length > 0 ? enrollments.slice(0, 6).map(enrollment => (
                <Link key={enrollment.id} to={`/courses/${enrollment.course.id}`} className={styles.courseCard}>
                  <h3 className={styles.courseTitle}>{enrollment.course.title}</h3>
                  <p className={styles.courseDescription}>
                    {enrollment.course.description || 'Описание отсутствует'}
                  </p>
                  <div className={styles.courseMeta}>
                    <span className={styles.courseAuthor}>
                      {enrollment.course.creator?.firstName} {enrollment.course.creator?.lastName}
                    </span>
                  </div>
                </Link>
              )) : (
                <div className={styles.emptyState}>
                  <p>Вы пока не записаны ни на один курс.</p>
                  <Link to="/courses" className={styles.createBtn}>Перейти в каталог</Link>
                </div>
              )
            )}
          </div>

          {((isTeacher && myCourses.length > 6) || (isStudent && enrollments.length > 6)) && (
            <div className={styles.viewAll}>
              <Link to="/courses" className={styles.viewAllLink}>Посмотреть все</Link>
            </div>
          )}
        </div>

        {recentAttempts.length > 0 && (
          <div className={styles.recentTests}>
            <h2 className={styles.sectionTitle}>Последние тесты</h2>
            <div className={styles.testsList}>
              {recentAttempts.map(attempt => (
                <div key={attempt.id} className={styles.testItem}>
                  <div className={styles.testInfo}>
                    <h4 className={styles.testTitle}>{attempt.test.title}</h4>
                  </div>
                  <div className={styles.testScore}>
                    {attempt.completed ? (
                      <span className={styles.score}>{attempt.score?.toFixed(1)}%</span>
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
