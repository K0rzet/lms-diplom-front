import {
  BarChart3,
  TrendingUp,
  Clock,
  Award,
  BookOpen,
  FileText,
  CheckCircle,
  Calendar,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import styles from './StatisticsPage.module.css';

export function StatisticsPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER' || user?.role === 'ADMIN';

  const studentStats = {
    totalCourses: 4,
    completedCourses: 2,
    totalTests: 23,
    passedTests: 20,
    averageScore: 87,
    studyTime: 48,
    currentStreak: 7,
    longestStreak: 14,
  };

  const teacherStats = {
    totalCourses: 5,
    totalStudents: 456,
    activeStudents: 234,
    totalTests: 38,
    averageScore: 82,
    completionRate: 76,
  };

  const recentActivity = [
    { date: '17 дек', course: 'Python', type: 'Урок', result: 'Завершен' },
    { date: '16 дек', course: 'Python', type: 'Тест', result: '95%' },
    { date: '15 дек', course: 'React', type: 'Урок', result: 'Завершен' },
    { date: '14 дек', course: 'React', type: 'Тест', result: '88%' },
    { date: '13 дек', course: 'Python', type: 'Урок', result: 'Завершен' },
  ];

  const courseProgress = [
    { name: 'Python', progress: 68, color: '#6366f1' },
    { name: 'React', progress: 35, color: '#10b981' },
    { name: 'Алгоритмы', progress: 92, color: '#f59e0b' },
    { name: 'DevOps', progress: 15, color: '#ef4444' },
  ];

  const topStudents = [
    { name: 'Иван Петров', score: 98, tests: 12 },
    { name: 'Мария Сидорова', score: 95, tests: 11 },
    { name: 'Алексей Козлов', score: 93, tests: 10 },
    { name: 'Елена Новикова', score: 91, tests: 12 },
    { name: 'Дмитрий Волков', score: 89, tests: 9 },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>
          {isTeacher ? 'Аналитика курсов' : 'Моя статистика'}
        </h1>
        <p className={styles.subtitle}>
          {isTeacher
            ? 'Отслеживайте успеваемость студентов и эффективность курсов'
            : 'Отслеживайте свой прогресс и достижения'}
        </p>
      </header>

      {isTeacher ? (
        <>
          <section className={styles.statsGrid}>
            <Card variant="gradient" className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.primary}`}>
                <BookOpen size={22} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{teacherStats.totalCourses}</span>
                <span className={styles.statLabel}>Курсов создано</span>
              </div>
            </Card>
            <Card variant="gradient" className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.success}`}>
                <TrendingUp size={22} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{teacherStats.totalStudents}</span>
                <span className={styles.statLabel}>Всего студентов</span>
              </div>
            </Card>
            <Card variant="gradient" className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.info}`}>
                <FileText size={22} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{teacherStats.totalTests}</span>
                <span className={styles.statLabel}>Тестов создано</span>
              </div>
            </Card>
            <Card variant="gradient" className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.warning}`}>
                <Award size={22} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{teacherStats.averageScore}%</span>
                <span className={styles.statLabel}>Средний балл</span>
              </div>
            </Card>
          </section>

          <div className={styles.chartsGrid}>
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Топ студентов</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={styles.topList}>
                  {topStudents.map((student, index) => (
                    <div key={index} className={styles.topItem}>
                      <span className={styles.topRank}>#{index + 1}</span>
                      <span className={styles.topName}>{student.name}</span>
                      <span className={styles.topTests}>{student.tests} тестов</span>
                      <Badge variant="success">{student.score}%</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Показатели курсов</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={styles.metricsGrid}>
                  <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Активных студентов</span>
                    <span className={styles.metricValue}>{teacherStats.activeStudents}</span>
                  </div>
                  <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Процент завершения</span>
                    <span className={styles.metricValue}>{teacherStats.completionRate}%</span>
                  </div>
                  <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Средний балл</span>
                    <span className={styles.metricValue}>{teacherStats.averageScore}%</span>
                  </div>
                  <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Тестов в неделю</span>
                    <span className={styles.metricValue}>124</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      ) : (
        <>
          <section className={styles.statsGrid}>
            <Card variant="gradient" className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.primary}`}>
                <BookOpen size={22} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{studentStats.totalCourses}</span>
                <span className={styles.statLabel}>Активных курсов</span>
              </div>
            </Card>
            <Card variant="gradient" className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.success}`}>
                <CheckCircle size={22} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{studentStats.passedTests}/{studentStats.totalTests}</span>
                <span className={styles.statLabel}>Тестов пройдено</span>
              </div>
            </Card>
            <Card variant="gradient" className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.warning}`}>
                <Award size={22} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{studentStats.averageScore}%</span>
                <span className={styles.statLabel}>Средний балл</span>
              </div>
            </Card>
            <Card variant="gradient" className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.info}`}>
                <Clock size={22} />
              </div>
              <div className={styles.statInfo}>
                <span className={styles.statValue}>{studentStats.studyTime}ч</span>
                <span className={styles.statLabel}>Время обучения</span>
              </div>
            </Card>
          </section>

          <div className={styles.chartsGrid}>
            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Прогресс по курсам</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={styles.progressList}>
                  {courseProgress.map((course) => (
                    <div key={course.name} className={styles.progressItem}>
                      <div className={styles.progressHeader}>
                        <span className={styles.progressName}>{course.name}</span>
                        <span className={styles.progressPercent}>{course.progress}%</span>
                      </div>
                      <div className={styles.progressBar}>
                        <div
                          className={styles.progressFill}
                          style={{
                            width: `${course.progress}%`,
                            background: course.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card variant="default" padding="lg">
              <CardHeader>
                <CardTitle>Последняя активность</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={styles.activityList}>
                  {recentActivity.map((item, index) => (
                    <div key={index} className={styles.activityItem}>
                      <span className={styles.activityDate}>{item.date}</span>
                      <span className={styles.activityCourse}>{item.course}</span>
                      <Badge variant={item.type === 'Тест' ? 'info' : 'default'} size="sm">
                        {item.type}
                      </Badge>
                      <span className={styles.activityResult}>{item.result}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card variant="gradient" padding="lg">
              <CardHeader>
                <CardTitle>Серия обучения 🔥</CardTitle>
              </CardHeader>
              <CardContent>
                <div className={styles.streakInfo}>
                  <div className={styles.streakCurrent}>
                    <Calendar size={32} className={styles.streakIcon} />
                    <div>
                      <span className={styles.streakValue}>{studentStats.currentStreak}</span>
                      <span className={styles.streakLabel}>дней подряд</span>
                    </div>
                  </div>
                  <div className={styles.streakBest}>
                    Лучший результат: <strong>{studentStats.longestStreak} дней</strong>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}






