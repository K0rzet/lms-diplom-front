import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { analyticsApi } from '../api/client';
import styles from './AnalyticsPage.module.css';

interface TeacherStats {
  summary: {
    totalCourses: number;
    totalStudents: number;
    totalTests: number;
    totalAttempts: number;
    avgScore: number;
  };
  courses: {
    id: string;
    title: string;
    studentsCount: number;
    modulesCount: number;
    lessonsCount: number;
    testsCount: number;
    avgScore: number;
  }[];
}

const AnalyticsPage: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<TeacherStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await analyticsApi.getTeacherStats();
        setStats(response.data);
      } catch (err: any) {
        setError('Ошибка загрузки аналитики');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    if (user?.role === UserRole.TEACHER) {
      fetchStats();
    } else {
      setIsLoading(false);
      setError('Страница доступна только для преподавателей');
    }
  }, [user]);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка аналитики...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Ошибка</h2>
          <p>{error}</p>
          <Link to="/dashboard" className={styles.backBtn}>
            Вернуться на главную
          </Link>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>📊 Аналитика</h1>
        <p className={styles.subtitle}>Статистика ваших курсов и студентов</p>
      </div>

      {/* Summary Cards */}
      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>📚</div>
          <div className={styles.summaryValue}>{stats.summary.totalCourses}</div>
          <div className={styles.summaryLabel}>Курсов</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>👥</div>
          <div className={styles.summaryValue}>{stats.summary.totalStudents}</div>
          <div className={styles.summaryLabel}>Студентов</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>📝</div>
          <div className={styles.summaryValue}>{stats.summary.totalTests}</div>
          <div className={styles.summaryLabel}>Тестов</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>✅</div>
          <div className={styles.summaryValue}>{stats.summary.totalAttempts}</div>
          <div className={styles.summaryLabel}>Попыток</div>
        </div>
        <div className={styles.summaryCard}>
          <div className={styles.summaryIcon}>🎯</div>
          <div className={styles.summaryValue}>{stats.summary.avgScore}%</div>
          <div className={styles.summaryLabel}>Средний балл</div>
        </div>
      </div>

      {/* Courses Table */}
      <div className={styles.coursesSection}>
        <h2 className={styles.sectionTitle}>Статистика по курсам</h2>
        
        {stats.courses.length === 0 ? (
          <div className={styles.emptyState}>
            <p>У вас пока нет курсов</p>
            <Link to="/create-course" className={styles.createBtn}>
              Создать первый курс
            </Link>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Курс</th>
                  <th>Студенты</th>
                  <th>Модули</th>
                  <th>Уроки</th>
                  <th>Тесты</th>
                  <th>Средний балл</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {stats.courses.map((course) => (
                  <tr key={course.id}>
                    <td>
                      <Link to={`/courses/${course.id}`} className={styles.courseLink}>
                        {course.title}
                      </Link>
                    </td>
                    <td>
                      <span className={styles.badge}>{course.studentsCount}</span>
                    </td>
                    <td>{course.modulesCount}</td>
                    <td>{course.lessonsCount}</td>
                    <td>{course.testsCount}</td>
                    <td>
                      <div className={styles.scoreBar}>
                        <div 
                          className={styles.scoreFill}
                          style={{ width: `${course.avgScore}%` }}
                        ></div>
                        <span className={styles.scoreText}>{course.avgScore}%</span>
                      </div>
                    </td>
                    <td>
                      <Link to={`/courses/${course.id}/edit`} className={styles.actionBtn}>
                        ✏️
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsPage;

