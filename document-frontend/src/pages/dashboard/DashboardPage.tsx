import { Link } from 'react-router-dom';
import {
  BookOpen,
  GraduationCap,
  FileText,
  TrendingUp,
  Clock,
  Award,
  ArrowRight,
  Play,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Card, CardHeader, CardTitle, CardContent, Badge, Button } from '../../components/ui';
import styles from './DashboardPage.module.css';

export function DashboardPage() {
  const { user } = useAuth();

  const stats = [
    { icon: BookOpen, label: 'Активных курсов', value: '4', color: 'primary' },
    { icon: GraduationCap, label: 'Завершено курсов', value: '7', color: 'success' },
    { icon: FileText, label: 'Пройдено тестов', value: '23', color: 'info' },
    { icon: Award, label: 'Средний балл', value: '87%', color: 'warning' },
  ];

  const recentCourses = [
    {
      id: 1,
      title: 'Основы программирования на Python',
      progress: 68,
      lastLesson: 'Функции и модули',
      image: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=400',
    },
    {
      id: 2,
      title: 'Веб-разработка: React и TypeScript',
      progress: 35,
      lastLesson: 'Компоненты и props',
      image: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400',
    },
    {
      id: 3,
      title: 'Алгоритмы и структуры данных',
      progress: 92,
      lastLesson: 'Графы и деревья',
      image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=400',
    },
  ];

  const upcomingTests = [
    { id: 1, title: 'Тест по модулю "Функции"', course: 'Python', dueDate: '2 дня', questions: 15 },
    { id: 2, title: 'Финальный тест', course: 'React', dueDate: '5 дней', questions: 25 },
  ];

  const recentActivity = [
    { id: 1, type: 'lesson', text: 'Урок "Циклы" завершен', time: '2 часа назад' },
    { id: 2, type: 'test', text: 'Тест пройден на 95%', time: '5 часов назад' },
    { id: 3, type: 'enrollment', text: 'Записались на курс "DevOps"', time: 'Вчера' },
  ];

  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.greeting}>
            Добро пожаловать, {user?.firstName}! 👋
          </h1>
          <p className={styles.subtitle}>
            Продолжайте обучение и достигайте новых целей
          </p>
        </div>
        <Link to="/courses">
          <Button rightIcon={<ArrowRight size={18} />}>
            Все курсы
          </Button>
        </Link>
      </header>

      <section className={styles.statsGrid}>
        {stats.map((stat) => (
          <Card key={stat.label} variant="gradient" className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles[stat.color]}`}>
              <stat.icon size={22} />
            </div>
            <div className={styles.statInfo}>
              <span className={styles.statValue}>{stat.value}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </div>
          </Card>
        ))}
      </section>

      <div className={styles.mainGrid}>
        <section className={styles.coursesSection}>
          <CardHeader>
            <CardTitle>Продолжить обучение</CardTitle>
            <Link to="/my-courses" className={styles.seeAll}>
              Все курсы →
            </Link>
          </CardHeader>

          <div className={styles.coursesList}>
            {recentCourses.map((course) => (
              <Card key={course.id} variant="default" padding="none" hoverable className={styles.courseCard}>
                <div
                  className={styles.courseImage}
                  style={{ backgroundImage: `url(${course.image})` }}
                >
                  <button className={styles.playBtn}>
                    <Play size={20} />
                  </button>
                </div>
                <div className={styles.courseInfo}>
                  <h3 className={styles.courseTitle}>{course.title}</h3>
                  <p className={styles.lastLesson}>
                    <Clock size={14} />
                    {course.lastLesson}
                  </p>
                  <div className={styles.progressBar}>
                    <div
                      className={styles.progressFill}
                      style={{ width: `${course.progress}%` }}
                    />
                  </div>
                  <span className={styles.progressText}>{course.progress}% завершено</span>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <aside className={styles.sidebar}>
          <Card variant="gradient" padding="md">
            <CardHeader>
              <CardTitle>Предстоящие тесты</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={styles.testsList}>
                {upcomingTests.map((test) => (
                  <div key={test.id} className={styles.testItem}>
                    <div className={styles.testInfo}>
                      <h4>{test.title}</h4>
                      <span className={styles.testCourse}>{test.course}</span>
                    </div>
                    <div className={styles.testMeta}>
                      <Badge variant="warning">{test.dueDate}</Badge>
                      <span>{test.questions} вопросов</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card variant="default" padding="md">
            <CardHeader>
              <CardTitle>Активность</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={styles.activityList}>
                {recentActivity.map((item) => (
                  <div key={item.id} className={styles.activityItem}>
                    <div className={styles.activityDot} />
                    <div>
                      <p>{item.text}</p>
                      <span className={styles.activityTime}>{item.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}






