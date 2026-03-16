import { useState } from 'react';
import { Link } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import { Plus, Play, Clock, BookOpen, MoreVertical, Edit, Trash2, Users } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Card, Badge, Button } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import styles from './MyCoursesPage.module.css';

const enrolledCourses = [
  {
    id: 1,
    title: 'Основы программирования на Python',
    progress: 68,
    lastLesson: 'Функции и модули',
    image: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=400',
    totalLessons: 24,
    completedLessons: 16,
  },
  {
    id: 2,
    title: 'Веб-разработка: React и TypeScript',
    progress: 35,
    lastLesson: 'Компоненты и props',
    image: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400',
    totalLessons: 36,
    completedLessons: 12,
  },
];

const createdCourses = [
  {
    id: 3,
    title: 'Введение в Machine Learning',
    status: 'PUBLISHED',
    students: 156,
    image: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=400',
    lessons: 18,
    rating: 4.7,
  },
  {
    id: 4,
    title: 'DevOps для начинающих',
    status: 'DRAFT',
    students: 0,
    image: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=400',
    lessons: 8,
    rating: null,
  },
];

export function MyCoursesPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER' || user?.role === 'ADMIN';

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return <Badge variant="success">Опубликован</Badge>;
      case 'DRAFT':
        return <Badge variant="warning">Черновик</Badge>;
      case 'PENDING':
        return <Badge variant="info">На модерации</Badge>;
      default:
        return null;
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Мои курсы</h1>
          <p className={styles.subtitle}>
            {isTeacher
              ? 'Управляйте своими курсами и отслеживайте прогресс студентов'
              : 'Отслеживайте свой прогресс обучения'}
          </p>
        </div>
        {isTeacher && (
          <Link to="/course/create">
            <Button leftIcon={<Plus size={18} />}>Создать курс</Button>
          </Link>
        )}
      </header>

      <Tabs.Root defaultValue="enrolled" className={styles.tabs}>
        <Tabs.List className={styles.tabsList}>
          <Tabs.Trigger value="enrolled" className={styles.tabsTrigger}>
            Записан ({enrolledCourses.length})
          </Tabs.Trigger>
          {isTeacher && (
            <Tabs.Trigger value="created" className={styles.tabsTrigger}>
              Созданные ({createdCourses.length})
            </Tabs.Trigger>
          )}
        </Tabs.List>

        <Tabs.Content value="enrolled" className={styles.tabsContent}>
          {enrolledCourses.length === 0 ? (
            <Card variant="default" padding="lg" className={styles.emptyState}>
              <BookOpen size={48} className={styles.emptyIcon} />
              <h3>Вы еще не записаны на курсы</h3>
              <p>Найдите интересующий вас курс в каталоге</p>
              <Link to="/courses">
                <Button>Перейти к каталогу</Button>
              </Link>
            </Card>
          ) : (
            <div className={styles.coursesGrid}>
              {enrolledCourses.map((course) => (
                <Card key={course.id} variant="default" padding="none" hoverable className={styles.courseCard}>
                  <div
                    className={styles.courseImage}
                    style={{ backgroundImage: `url(${course.image})` }}
                  >
                    <Link to={`/course/${course.id}`} className={styles.playBtn}>
                      <Play size={24} />
                    </Link>
                  </div>
                  <div className={styles.courseContent}>
                    <h3 className={styles.courseTitle}>{course.title}</h3>
                    <p className={styles.lastLesson}>
                      <Clock size={14} />
                      Последний урок: {course.lastLesson}
                    </p>
                    <div className={styles.progressSection}>
                      <div className={styles.progressHeader}>
                        <span>Прогресс</span>
                        <span>{course.progress}%</span>
                      </div>
                      <div className={styles.progressBar}>
                        <div
                          className={styles.progressFill}
                          style={{ width: `${course.progress}%` }}
                        />
                      </div>
                      <span className={styles.progressText}>
                        {course.completedLessons} из {course.totalLessons} уроков
                      </span>
                    </div>
                    <Link to={`/course/${course.id}`}>
                      <Button fullWidth>Продолжить</Button>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Tabs.Content>

        {isTeacher && (
          <Tabs.Content value="created" className={styles.tabsContent}>
            {createdCourses.length === 0 ? (
              <Card variant="default" padding="lg" className={styles.emptyState}>
                <BookOpen size={48} className={styles.emptyIcon} />
                <h3>У вас пока нет созданных курсов</h3>
                <p>Создайте свой первый курс и поделитесь знаниями</p>
                <Link to="/course/create">
                  <Button>Создать курс</Button>
                </Link>
              </Card>
            ) : (
              <div className={styles.coursesGrid}>
                {createdCourses.map((course) => (
                  <Card key={course.id} variant="default" padding="none" hoverable className={styles.courseCard}>
                    <div
                      className={styles.courseImage}
                      style={{ backgroundImage: `url(${course.image})` }}
                    >
                      {getStatusBadge(course.status)}
                    </div>
                    <div className={styles.courseContent}>
                      <div className={styles.courseHeader}>
                        <h3 className={styles.courseTitle}>{course.title}</h3>
                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <button className={styles.menuBtn}>
                              <MoreVertical size={18} />
                            </button>
                          </DropdownMenu.Trigger>
                          <DropdownMenu.Portal>
                            <DropdownMenu.Content className={styles.dropdown} align="end">
                              <DropdownMenu.Item className={styles.dropdownItem}>
                                <Edit size={16} />
                                Редактировать
                              </DropdownMenu.Item>
                              <DropdownMenu.Item className={`${styles.dropdownItem} ${styles.danger}`}>
                                <Trash2 size={16} />
                                Удалить
                              </DropdownMenu.Item>
                            </DropdownMenu.Content>
                          </DropdownMenu.Portal>
                        </DropdownMenu.Root>
                      </div>
                      <div className={styles.courseMeta}>
                        <div className={styles.metaItem}>
                          <Users size={14} />
                          {course.students} студентов
                        </div>
                        <div className={styles.metaItem}>
                          <BookOpen size={14} />
                          {course.lessons} уроков
                        </div>
                      </div>
                      <div className={styles.courseActions}>
                        <Link to={`/course/${course.id}/edit`}>
                          <Button variant="secondary" fullWidth>
                            Редактировать
                          </Button>
                        </Link>
                        <Link to={`/course/${course.id}/students`}>
                          <Button variant="ghost" fullWidth>
                            Студенты
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </Tabs.Content>
        )}
      </Tabs.Root>
    </div>
  );
}






