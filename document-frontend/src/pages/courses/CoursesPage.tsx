import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, BookOpen, Users, Clock, Star } from 'lucide-react';
import { Card, Badge, Button, Input } from '../../components/ui';
import styles from './CoursesPage.module.css';

const mockCourses = [
  {
    id: 1,
    title: 'Основы программирования на Python',
    description: 'Изучите основы Python с нуля. Курс покрывает переменные, циклы, функции и ООП.',
    image: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=400',
    author: 'Мария Сидорова',
    students: 1250,
    duration: '24 часа',
    rating: 4.8,
    level: 'Начинающий',
    category: 'Программирование',
  },
  {
    id: 2,
    title: 'Веб-разработка: React и TypeScript',
    description: 'Создавайте современные веб-приложения с использованием React 19 и TypeScript.',
    image: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400',
    author: 'Алексей Петров',
    students: 890,
    duration: '36 часов',
    rating: 4.9,
    level: 'Продвинутый',
    category: 'Веб-разработка',
  },
  {
    id: 3,
    title: 'Алгоритмы и структуры данных',
    description: 'Глубокое погружение в алгоритмы: сортировка, поиск, графы, динамическое программирование.',
    image: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=400',
    author: 'Дмитрий Козлов',
    students: 650,
    duration: '48 часов',
    rating: 4.7,
    level: 'Продвинутый',
    category: 'Компьютерные науки',
  },
  {
    id: 4,
    title: 'Machine Learning с нуля',
    description: 'Основы машинного обучения: линейная регрессия, классификация, нейронные сети.',
    image: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=400',
    author: 'Елена Новикова',
    students: 2100,
    duration: '60 часов',
    rating: 4.9,
    level: 'Средний',
    category: 'Data Science',
  },
  {
    id: 5,
    title: 'DevOps практики',
    description: 'CI/CD, Docker, Kubernetes, мониторинг и автоматизация инфраструктуры.',
    image: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=400',
    author: 'Сергей Иванов',
    students: 430,
    duration: '32 часа',
    rating: 4.6,
    level: 'Продвинутый',
    category: 'DevOps',
  },
  {
    id: 6,
    title: 'UX/UI дизайн',
    description: 'Проектирование пользовательских интерфейсов: исследования, прототипирование, Figma.',
    image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400',
    author: 'Анна Белова',
    students: 780,
    duration: '28 часов',
    rating: 4.8,
    level: 'Начинающий',
    category: 'Дизайн',
  },
];

const categories = ['Все', 'Программирование', 'Веб-разработка', 'Data Science', 'DevOps', 'Дизайн', 'Компьютерные науки'];
const levels = ['Все уровни', 'Начинающий', 'Средний', 'Продвинутый'];

export function CoursesPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Все');
  const [selectedLevel, setSelectedLevel] = useState('Все уровни');

  const filteredCourses = mockCourses.filter((course) => {
    const matchesSearch = course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'Все' || course.category === selectedCategory;
    const matchesLevel = selectedLevel === 'Все уровни' || course.level === selectedLevel;
    return matchesSearch && matchesCategory && matchesLevel;
  });

  const getLevelVariant = (level: string) => {
    switch (level) {
      case 'Начинающий':
        return 'success';
      case 'Средний':
        return 'warning';
      case 'Продвинутый':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Каталог курсов</h1>
          <p className={styles.subtitle}>
            Найдите курс, который поможет вам достичь ваших целей
          </p>
        </div>
      </header>

      <div className={styles.filters}>
        <div className={styles.searchWrapper}>
          <Search size={18} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Поиск курсов..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.searchInput}
          />
        </div>

        <div className={styles.filterGroup}>
          <Filter size={18} />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className={styles.filterSelect}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className={styles.filterSelect}
          >
            {levels.map((level) => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.results}>
        Найдено курсов: <strong>{filteredCourses.length}</strong>
      </div>

      <div className={styles.coursesGrid}>
        {filteredCourses.map((course) => (
          <Link key={course.id} to={`/course/${course.id}`} className={styles.cardLink}>
            <Card variant="default" padding="none" hoverable className={styles.courseCard}>
              <div
                className={styles.courseImage}
                style={{ backgroundImage: `url(${course.image})` }}
              >
                <Badge variant={getLevelVariant(course.level)} className={styles.levelBadge}>
                  {course.level}
                </Badge>
              </div>
              <div className={styles.courseContent}>
                <div className={styles.courseCategory}>{course.category}</div>
                <h3 className={styles.courseTitle}>{course.title}</h3>
                <p className={styles.courseDescription}>{course.description}</p>
                <div className={styles.courseAuthor}>
                  <span>Автор:</span> {course.author}
                </div>
                <div className={styles.courseMeta}>
                  <div className={styles.metaItem}>
                    <Users size={14} />
                    {course.students}
                  </div>
                  <div className={styles.metaItem}>
                    <Clock size={14} />
                    {course.duration}
                  </div>
                  <div className={styles.metaItem}>
                    <Star size={14} />
                    {course.rating}
                  </div>
                </div>
                <Button fullWidth className={styles.enrollBtn}>
                  Подробнее
                </Button>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}






