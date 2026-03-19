import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, CourseStatus, type Course } from '../types';
import { coursesApi, usersApi } from '../api/client';
import styles from './CoursesPage.module.css';

interface Enrollment {
  id: string;
  course: Course;
}

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Черновик',
  PUBLISHED: 'Опубликован',
  ARCHIVED: 'В архиве',
};

const CoursesPage: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'title'>('newest');
  const [activeTab, setActiveTab] = useState<'catalog' | 'my'>('catalog');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const isTeacher = user?.role === UserRole.TEACHER;
  const isAdmin = user?.role === UserRole.ADMIN;
  const isStudent = user?.role === UserRole.STUDENT;

  const fetchCourses = useCallback(async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'catalog') {
        const response = await coursesApi.getAll({
          search: searchTerm || undefined,
          sortBy,
        });
        setCourses(response.data);
      } else if (activeTab === 'my') {
        if (isTeacher && user) {
          const response = await coursesApi.getAll({
            teacherId: user.id,
            status: statusFilter,
            search: searchTerm || undefined,
          });
          setCourses(response.data);
        } else if (isStudent) {
          const response = await usersApi.getEnrollments();
          setEnrollments(response.data);
        }
      }
    } catch {
      /* handled by empty state */
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, searchTerm, sortBy, statusFilter, isTeacher, isStudent, user]);

  useEffect(() => {
    const timer = setTimeout(fetchCourses, 300);
    return () => clearTimeout(timer);
  }, [fetchCourses]);

  const displayCourses = activeTab === 'my' && isStudent
    ? enrollments.map(e => e.course)
    : courses;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Курсы</h1>
        <p className={styles.subtitle}>
          {activeTab === 'catalog'
            ? 'Каталог опубликованных курсов'
            : isTeacher ? 'Ваши созданные курсы' : 'Курсы, на которые вы записаны'}
        </p>
      </div>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === 'catalog' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('catalog')}
        >
          Каталог
        </button>
        <button
          className={`${styles.tab} ${activeTab === 'my' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('my')}
        >
          {isTeacher ? 'Мои курсы' : 'Мои записи'}
        </button>
      </div>

      <div className={styles.controls}>
        <div className={styles.searchRow}>
          <div className={styles.search}>
            <svg className={styles.searchIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="M21 21l-4.35-4.35" />
            </svg>
            <input
              type="text"
              placeholder="Поиск курсов..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          {activeTab === 'catalog' && (
            <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)} className={styles.filterSelect}>
              <option value="newest">Сначала новые</option>
              <option value="popular">По популярности</option>
              <option value="title">По алфавиту</option>
            </select>
          )}

          {activeTab === 'my' && isTeacher && (
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={styles.filterSelect}>
              <option value="ALL">Все статусы</option>
              <option value="DRAFT">Черновики</option>
              <option value="PUBLISHED">Опубликованные</option>
              <option value="ARCHIVED">В архиве</option>
            </select>
          )}
        </div>
        {(isTeacher || isAdmin) && (
          <Link to="/create-course" className={styles.createBtn}>+ Создать курс</Link>
        )}
      </div>

      {isLoading ? (
        <div className={styles.loading}>
          <div className={styles.spinner} />
          <p>Загрузка курсов...</p>
        </div>
      ) : displayCourses.length > 0 ? (
        <div className={styles.coursesGrid}>
          {displayCourses.map(course => (
            <div key={course.id} className={styles.courseCard}>
              <div className={styles.courseHeader}>
                <h3 className={styles.courseTitle}>{course.title}</h3>
                {(activeTab === 'my' && isTeacher) && (
                  <span className={`${styles.statusBadge} ${styles[`status_${course.status}`]}`}>
                    {STATUS_LABELS[course.status] || course.status}
                  </span>
                )}
              </div>
              <div className={styles.courseMeta}>
                <span className={styles.courseAuthor}>
                  {course.creator?.firstName} {course.creator?.lastName}
                </span>
                {course._count && (
                  <span className={styles.courseStudents}>{course._count.enrollments} студентов</span>
                )}
              </div>
              <p className={styles.courseDescription}>{course.description || 'Описание отсутствует'}</p>
              <div className={styles.courseFooter}>
                <Link to={`/courses/${course.id}`} className={styles.viewBtn}>
                  {(isTeacher || isAdmin) && course.creator?.id === user?.id
                    ? 'Управлять'
                    : 'Просмотреть'}
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>📚</div>
          <h3>
            {activeTab === 'my'
              ? isTeacher ? 'У вас пока нет курсов' : 'Вы не записаны ни на один курс'
              : 'Курсы не найдены'}
          </h3>
          <p>
            {searchTerm
              ? 'Попробуйте изменить параметры поиска'
              : activeTab === 'my' && isTeacher
                ? 'Создайте свой первый курс'
                : activeTab === 'my'
                  ? 'Перейдите в каталог, чтобы записаться'
                  : 'Пока нет доступных курсов'}
          </p>
          {isTeacher && activeTab === 'my' && (
            <Link to="/create-course" className={styles.createBtn}>+ Создать курс</Link>
          )}
          {isStudent && activeTab === 'my' && (
            <button onClick={() => setActiveTab('catalog')} className={styles.createBtn}>Перейти в каталог</button>
          )}
        </div>
      )}
    </div>
  );
};

export default CoursesPage;
