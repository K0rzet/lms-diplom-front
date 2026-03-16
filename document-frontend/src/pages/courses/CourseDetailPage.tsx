import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import {
  BookOpen,
  Users,
  Clock,
  Star,
  Play,
  CheckCircle,
  Lock,
  FileText,
  ChevronDown,
  ChevronRight,
  User,
} from 'lucide-react';
import { Card, Badge, Button, Avatar } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import styles from './CourseDetailPage.module.css';

const mockCourse = {
  id: 1,
  title: 'Основы программирования на Python',
  description: 'Изучите основы Python с нуля. Курс покрывает переменные, циклы, функции, объектно-ориентированное программирование и работу с файлами. После прохождения курса вы сможете создавать собственные программы и скрипты.',
  image: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=800',
  author: {
    name: 'Мария Сидорова',
    avatar: '',
    bio: 'Senior Python Developer с 8-летним опытом',
    courses: 5,
    students: 4500,
  },
  students: 1250,
  duration: '24 часа',
  rating: 4.8,
  reviews: 234,
  level: 'Начинающий',
  category: 'Программирование',
  lastUpdated: '15 декабря 2024',
  language: 'Русский',
  modules: [
    {
      id: 1,
      title: 'Введение в Python',
      lessons: [
        { id: 1, title: 'Установка Python и IDE', duration: '15 мин', completed: true },
        { id: 2, title: 'Первая программа', duration: '20 мин', completed: true },
        { id: 3, title: 'Переменные и типы данных', duration: '30 мин', completed: false },
      ],
      test: { id: 1, title: 'Тест по модулю 1', questions: 10 },
    },
    {
      id: 2,
      title: 'Управляющие конструкции',
      lessons: [
        { id: 4, title: 'Условные операторы if/else', duration: '25 мин', completed: false },
        { id: 5, title: 'Циклы for и while', duration: '35 мин', completed: false },
        { id: 6, title: 'Вложенные циклы', duration: '20 мин', completed: false },
      ],
      test: { id: 2, title: 'Тест по модулю 2', questions: 15 },
    },
    {
      id: 3,
      title: 'Функции и модули',
      lessons: [
        { id: 7, title: 'Создание функций', duration: '30 мин', completed: false },
        { id: 8, title: 'Параметры и возвращаемые значения', duration: '25 мин', completed: false },
        { id: 9, title: 'Импорт модулей', duration: '20 мин', completed: false },
      ],
      test: { id: 3, title: 'Тест по модулю 3', questions: 12 },
    },
  ],
  whatYouLearn: [
    'Основы синтаксиса Python',
    'Работа с переменными и типами данных',
    'Условные операторы и циклы',
    'Создание и использование функций',
    'Основы ООП',
    'Работа с файлами и исключениями',
  ],
  requirements: [
    'Базовые навыки работы с компьютером',
    'Желание учиться',
    'Компьютер с установленной ОС Windows/Mac/Linux',
  ],
};

export function CourseDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [expandedModules, setExpandedModules] = useState<number[]>([1]);
  const [isEnrolled, setIsEnrolled] = useState(false);

  const toggleModule = (moduleId: number) => {
    setExpandedModules((prev) =>
      prev.includes(moduleId)
        ? prev.filter((id) => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const handleEnroll = () => {
    setIsEnrolled(true);
  };

  const totalLessons = mockCourse.modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const completedLessons = mockCourse.modules.reduce(
    (acc, m) => acc + m.lessons.filter((l) => l.completed).length,
    0
  );

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div
          className={styles.heroBackground}
          style={{ backgroundImage: `url(${mockCourse.image})` }}
        />
        <div className={styles.heroContent}>
          <Badge variant="primary" className={styles.categoryBadge}>
            {mockCourse.category}
          </Badge>
          <h1 className={styles.title}>{mockCourse.title}</h1>
          <p className={styles.description}>{mockCourse.description}</p>
          
          <div className={styles.meta}>
            <div className={styles.metaItem}>
              <Star size={16} className={styles.starIcon} />
              <strong>{mockCourse.rating}</strong>
              <span>({mockCourse.reviews} отзывов)</span>
            </div>
            <div className={styles.metaItem}>
              <Users size={16} />
              {mockCourse.students} студентов
            </div>
            <div className={styles.metaItem}>
              <Clock size={16} />
              {mockCourse.duration}
            </div>
            <div className={styles.metaItem}>
              <BookOpen size={16} />
              {totalLessons} уроков
            </div>
          </div>

          <div className={styles.author}>
            <Avatar fallback="МС" size="md" />
            <div>
              <div className={styles.authorName}>{mockCourse.author.name}</div>
              <div className={styles.authorBio}>{mockCourse.author.bio}</div>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.mainContent}>
          <Tabs.Root defaultValue="program" className={styles.tabs}>
            <Tabs.List className={styles.tabsList}>
              <Tabs.Trigger value="program" className={styles.tabsTrigger}>
                Программа курса
              </Tabs.Trigger>
              <Tabs.Trigger value="about" className={styles.tabsTrigger}>
                О курсе
              </Tabs.Trigger>
              <Tabs.Trigger value="reviews" className={styles.tabsTrigger}>
                Отзывы
              </Tabs.Trigger>
            </Tabs.List>

            <Tabs.Content value="program" className={styles.tabsContent}>
              <div className={styles.modules}>
                {mockCourse.modules.map((module) => (
                  <Card key={module.id} variant="default" padding="none" className={styles.moduleCard}>
                    <button
                      className={styles.moduleHeader}
                      onClick={() => toggleModule(module.id)}
                    >
                      <div className={styles.moduleInfo}>
                        {expandedModules.includes(module.id) ? (
                          <ChevronDown size={20} />
                        ) : (
                          <ChevronRight size={20} />
                        )}
                        <span className={styles.moduleName}>{module.title}</span>
                      </div>
                      <span className={styles.moduleMeta}>
                        {module.lessons.length} уроков
                      </span>
                    </button>

                    {expandedModules.includes(module.id) && (
                      <div className={styles.moduleContent}>
                        {module.lessons.map((lesson) => (
                          <Link
                            key={lesson.id}
                            to={isEnrolled ? `/lesson/${lesson.id}` : '#'}
                            className={styles.lessonItem}
                          >
                            <div className={styles.lessonIcon}>
                              {lesson.completed ? (
                                <CheckCircle size={18} className={styles.completedIcon} />
                              ) : isEnrolled ? (
                                <Play size={18} />
                              ) : (
                                <Lock size={18} />
                              )}
                            </div>
                            <span className={styles.lessonTitle}>{lesson.title}</span>
                            <span className={styles.lessonDuration}>{lesson.duration}</span>
                          </Link>
                        ))}
                        {module.test && (
                          <Link
                            to={isEnrolled ? `/test/${module.test.id}` : '#'}
                            className={styles.testItem}
                          >
                            <FileText size={18} />
                            <span>{module.test.title}</span>
                            <Badge variant="info" size="sm">
                              {module.test.questions} вопросов
                            </Badge>
                          </Link>
                        )}
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </Tabs.Content>

            <Tabs.Content value="about" className={styles.tabsContent}>
              <Card variant="gradient" padding="lg">
                <h3 className={styles.sectionTitle}>Чему вы научитесь</h3>
                <ul className={styles.learnList}>
                  {mockCourse.whatYouLearn.map((item, index) => (
                    <li key={index}>
                      <CheckCircle size={16} className={styles.checkIcon} />
                      {item}
                    </li>
                  ))}
                </ul>
              </Card>

              <Card variant="default" padding="lg">
                <h3 className={styles.sectionTitle}>Требования</h3>
                <ul className={styles.requirementsList}>
                  {mockCourse.requirements.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </Card>
            </Tabs.Content>

            <Tabs.Content value="reviews" className={styles.tabsContent}>
              <Card variant="default" padding="lg">
                <p className={styles.placeholder}>Отзывы студентов будут доступны после записи на курс</p>
              </Card>
            </Tabs.Content>
          </Tabs.Root>
        </div>

        <aside className={styles.sidebar}>
          <Card variant="gradient" padding="lg" className={styles.enrollCard}>
            {isEnrolled ? (
              <>
                <div className={styles.progressSection}>
                  <div className={styles.progressHeader}>
                    <span>Прогресс</span>
                    <span>{Math.round((completedLessons / totalLessons) * 100)}%</span>
                  </div>
                  <div className={styles.progressBar}>
                    <div
                      className={styles.progressFill}
                      style={{ width: `${(completedLessons / totalLessons) * 100}%` }}
                    />
                  </div>
                  <span className={styles.progressText}>
                    {completedLessons} из {totalLessons} уроков
                  </span>
                </div>
                <Button fullWidth size="lg">
                  Продолжить обучение
                </Button>
              </>
            ) : (
              <>
                <div className={styles.enrollInfo}>
                  <div className={styles.enrollRow}>
                    <span>Уровень:</span>
                    <Badge variant="success">{mockCourse.level}</Badge>
                  </div>
                  <div className={styles.enrollRow}>
                    <span>Длительность:</span>
                    <strong>{mockCourse.duration}</strong>
                  </div>
                  <div className={styles.enrollRow}>
                    <span>Язык:</span>
                    <strong>{mockCourse.language}</strong>
                  </div>
                  <div className={styles.enrollRow}>
                    <span>Обновлён:</span>
                    <strong>{mockCourse.lastUpdated}</strong>
                  </div>
                </div>
                <Button fullWidth size="lg" onClick={handleEnroll}>
                  Записаться на курс
                </Button>
                <p className={styles.enrollNote}>
                  Полный доступ ко всем материалам курса
                </p>
              </>
            )}
          </Card>

          <Card variant="default" padding="md">
            <h4 className={styles.authorCardTitle}>Автор курса</h4>
            <div className={styles.authorCard}>
              <Avatar fallback="МС" size="lg" />
              <div>
                <div className={styles.authorName}>{mockCourse.author.name}</div>
                <div className={styles.authorStats}>
                  {mockCourse.author.courses} курсов • {mockCourse.author.students} студентов
                </div>
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}






