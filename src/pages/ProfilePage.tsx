import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useThemeQuery } from '../contexts/ThemeQueryContext';
import { UserRole } from '../types';
import { analyticsApi, usersApi } from '../api/client';
import styles from './ProfilePage.module.css';

interface StudentStats {
  summary: {
    totalCourses: number;
    totalTestsCompleted: number;
    avgScore: number;
    totalLessonsCompleted: number;
  };
  courseProgress: {
    courseId: string;
    courseTitle: string;
    enrolledAt: string;
    lessonsCompleted: number;
    totalLessons: number;
    testsCompleted: number;
    totalTests: number;
    avgScore: number;
    progressPercent: number;
  }[];
  testHistory: {
    id: string;
    testTitle: string;
    courseTitle: string;
    score: number;
    completedAt: string;
  }[];
}

const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const { themePreference, setThemePreference } = useThemeQuery();
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    firstName: '',
    lastName: '',
    bio: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const statsResponse = await analyticsApi.getStudentStats();
        setStats(statsResponse.data);
        
        if (user) {
          setEditForm({
            firstName: user.firstName || '',
            lastName: user.lastName || '',
            bio: '',
          });
        }
      } catch (error) {
        console.error('Ошибка загрузки данных:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const handleSaveProfile = async () => {
    try {
      await usersApi.updateProfile(editForm);
      setIsEditing(false);
    } catch (error) {
      console.error('Ошибка сохранения профиля:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return styles.scoreHigh;
    if (score >= 60) return styles.scoreMedium;
    return styles.scoreLow;
  };

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка профиля...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.avatar}>
          {user?.firstName?.[0]}{user?.lastName?.[0]}
        </div>
        <div className={styles.userInfo}>
          {isEditing ? (
            <div className={styles.editForm}>
              <input
                type="text"
                value={editForm.firstName}
                onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                placeholder="Имя"
                className={styles.input}
              />
              <input
                type="text"
                value={editForm.lastName}
                onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                placeholder="Фамилия"
                className={styles.input}
              />
              <textarea
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                placeholder="О себе..."
                className={styles.textarea}
                rows={3}
              />
              <div className={styles.editActions}>
                <button onClick={handleSaveProfile} className={styles.saveBtn}>
                  Сохранить
                </button>
                <button onClick={() => setIsEditing(false)} className={styles.cancelBtn}>
                  Отмена
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className={styles.userName}>
                {user?.firstName} {user?.lastName}
              </h1>
              <p className={styles.userEmail}>{user?.email}</p>
              <span className={styles.userRole}>
                {user?.role === UserRole.TEACHER ? '👨‍🏫 Преподаватель' : '🎓 Студент'}
              </span>
              <button onClick={() => setIsEditing(true)} className={styles.editBtn}>
                ✏️ Редактировать
              </button>
            </>
          )}
        </div>
      </div>

      <div className={styles.settingsSection}>
        <div>
          <h2 className={styles.settingsTitle}>Настройки приложения</h2>
          <p className={styles.settingsHint}>Тема по умолчанию повторяет системную тему Android.</p>
        </div>
        <div className={styles.themeControl} role="radiogroup" aria-label="Тема приложения">
          <button
            type="button"
            className={`${styles.themeOption} ${themePreference === 'system' ? styles.themeOptionActive : ''}`}
            onClick={() => setThemePreference('system')}
          >
            Системная
          </button>
          <button
            type="button"
            className={`${styles.themeOption} ${themePreference === 'light' ? styles.themeOptionActive : ''}`}
            onClick={() => setThemePreference('light')}
          >
            Светлая
          </button>
          <button
            type="button"
            className={`${styles.themeOption} ${themePreference === 'dark' ? styles.themeOptionActive : ''}`}
            onClick={() => setThemePreference('dark')}
          >
            Темная
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      {stats && (
        <div className={styles.summaryGrid}>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>📚</div>
            <div className={styles.summaryValue}>{stats.summary.totalCourses}</div>
            <div className={styles.summaryLabel}>Курсов</div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>📖</div>
            <div className={styles.summaryValue}>{stats.summary.totalLessonsCompleted}</div>
            <div className={styles.summaryLabel}>Уроков пройдено</div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>✅</div>
            <div className={styles.summaryValue}>{stats.summary.totalTestsCompleted}</div>
            <div className={styles.summaryLabel}>Тестов сдано</div>
          </div>
          <div className={styles.summaryCard}>
            <div className={styles.summaryIcon}>🎯</div>
            <div className={styles.summaryValue}>{stats.summary.avgScore}%</div>
            <div className={styles.summaryLabel}>Средний балл</div>
          </div>
        </div>
      )}

      {/* Course Progress */}
      {stats && stats.courseProgress.length > 0 && (
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Мои курсы</h2>
          <div className={styles.coursesGrid}>
            {stats.courseProgress.map((course) => (
              <div key={course.courseId} className={styles.courseCard}>
                <div className={styles.courseHeader}>
                  <h3 className={styles.courseTitle}>{course.courseTitle}</h3>
                  <span className={styles.enrollDate}>
                    с {formatDate(course.enrolledAt)}
                  </span>
                </div>
                
                <div className={styles.progressSection}>
                  <div className={styles.progressLabel}>
                    <span>Прогресс</span>
                    <span>{course.progressPercent}%</span>
                  </div>
                  <div className={styles.progressBar}>
                    <div 
                      className={styles.progressFill}
                      style={{ width: `${course.progressPercent}%` }}
                    ></div>
                  </div>
                </div>
                
                <div className={styles.courseStats}>
                  <div className={styles.courseStat}>
                    <span className={styles.statValue}>{course.lessonsCompleted}/{course.totalLessons}</span>
                    <span className={styles.statLabel}>уроков</span>
                  </div>
                  <div className={styles.courseStat}>
                    <span className={styles.statValue}>{course.testsCompleted}/{course.totalTests}</span>
                    <span className={styles.statLabel}>тестов</span>
                  </div>
                  <div className={styles.courseStat}>
                    <span className={`${styles.statValue} ${getScoreColor(course.avgScore)}`}>
                      {course.avgScore}%
                    </span>
                    <span className={styles.statLabel}>балл</span>
                  </div>
                </div>
                
                <Link to={`/courses/${course.courseId}`} className={styles.continueBtn}>
                  Продолжить →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Test History */}
      {stats && stats.testHistory.length > 0 && (
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>История тестов</h2>
          <div className={styles.testHistory}>
            {stats.testHistory.map((test, index) => (
              <div key={test.id} className={styles.testItem} style={{ animationDelay: `${index * 0.05}s` }}>
                <div className={styles.testInfo}>
                  <h4 className={styles.testTitle}>{test.testTitle}</h4>
                  <p className={styles.testCourse}>{test.courseTitle}</p>
                  <span className={styles.testDate}>{formatDate(test.completedAt)}</span>
                </div>
                <div className={`${styles.testScore} ${getScoreColor(test.score)}`}>
                  {test.score}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {stats && stats.courseProgress.length === 0 && (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📚</div>
          <h3>Вы ещё не записаны на курсы</h3>
          <p>Начните своё обучение прямо сейчас!</p>
          <Link to="/courses" className={styles.exploreBtn}>
            Посмотреть курсы
          </Link>
        </div>
      )}
    </div>
  );
};

export default ProfilePage;
