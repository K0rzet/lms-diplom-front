import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, type Course } from '../types';
import { coursesApi, usersApi } from '../api/client';
import styles from './CoursesPage.module.css';

interface Teacher {
  id: string;
  firstName: string;
  lastName: string;
  _count: { createdCourses: number };
}

const CoursesPage: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'title'>('newest');

  const fetchCourses = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await coursesApi.getAll({
        search: searchTerm || undefined,
        teacherId: selectedTeacher || undefined,
        sortBy,
      });
      setCourses(response.data);
    } catch (error) {
      console.error('Ошибка загрузки курсов:', error);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, selectedTeacher, sortBy]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        const response = await usersApi.getTeachers();
        setTeachers(response.data);
      } catch (error) {
        console.error('Ошибка загрузки преподавателей:', error);
      }
    };
    fetchTeachers();
  }, []);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCourses();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const isTeacher = user?.role === UserRole.TEACHER;

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <p>Загрузка курсов...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Курсы</h1>
        <p className={styles.subtitle}>
          {isTeacher ? 'Управляйте своими курсами' : 'Выберите курс для изучения'}
        </p>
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
          
          <select
            value={selectedTeacher}
            onChange={(e) => setSelectedTeacher(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="">Все преподаватели</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.firstName} {teacher.lastName} ({teacher._count.createdCourses})
              </option>
            ))}
          </select>
          
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'popular' | 'title')}
            className={styles.filterSelect}
          >
            <option value="newest">Сначала новые</option>
            <option value="popular">По популярности</option>
            <option value="title">По алфавиту</option>
          </select>
        </div>
        
        {isTeacher && (
          <Link to="/create-course" className={styles.createBtn}>
            + Создать курс
          </Link>
        )}
      </div>

      <div className={styles.coursesGrid}>
        {courses.map((course) => (
          <div key={course.id} className={styles.courseCard}>
            <div className={styles.courseHeader}>
              <h3 className={styles.courseTitle}>{course.title}</h3>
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
            </div>

            <p className={styles.courseDescription}>
              {course.description || 'Описание отсутствует'}
            </p>

            <div className={styles.courseFooter}>
              <Link
                to={`/courses/${course.id}`}
                className={styles.viewBtn}
              >
                {isTeacher ? 'Управлять' : 'Просмотреть'}
              </Link>
              {isTeacher && course.creator.firstName === user?.firstName && (
                <Link
                  to={`/courses/${course.id}/edit`}
                  className={styles.editBtn}
                >
                  Редактировать
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {courses.length === 0 && !isLoading && (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>📚</div>
          <h3>Курсы не найдены</h3>
          <p>
            {searchTerm || selectedTeacher
              ? 'Попробуйте изменить параметры поиска'
              : isTeacher
              ? 'Создайте свой первый курс'
              : 'Пока нет доступных курсов'}
          </p>
          {isTeacher && !searchTerm && !selectedTeacher && (
            <Link to="/create-course" className={styles.createBtn}>
              + Создать курс
            </Link>
          )}
        </div>
      )}
    </div>
  );
};

export default CoursesPage;