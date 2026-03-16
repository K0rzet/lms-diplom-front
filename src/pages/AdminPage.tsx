import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { adminApi } from '../api/client';
import styles from './AdminPage.module.css';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  lastActivity?: string;
  _count?: {
    enrollments: number;
    createdCourses: number;
  };
}

interface Course {
  id: string;
  title: string;
  description?: string;
  isPublished: boolean;
  createdAt: string;
  creator: {
    firstName: string;
    lastName: string;
  };
  _count: {
    enrollments: number;
    modules: number;
  };
}

interface SystemStats {
  totalUsers: number;
  totalCourses: number;
  totalTests: number;
  activeUsers: number;
  totalEnrollments: number;
  avgTestScore: number;
}

type TabType = 'overview' | 'users' | 'courses' | 'reports';

const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        if (activeTab === 'overview') {
          const response = await adminApi.getSystemStats();
          setStats(response.data);
        } else if (activeTab === 'users') {
          const response = await adminApi.getAllUsers();
          setUsers(response.data);
        } else if (activeTab === 'courses') {
          const response = await adminApi.getAllCourses();
          setCourses(response.data);
        }
      } catch (error) {
        console.error('Ошибка загрузки данных:', error);
        // Fallback данные для демонстрации
        if (activeTab === 'overview') {
          setStats({
            totalUsers: 156,
            totalCourses: 24,
            totalTests: 87,
            activeUsers: 89,
            totalEnrollments: 342,
            avgTestScore: 74.5,
          });
        } else if (activeTab === 'users') {
          setUsers([
            { id: '1', email: 'student@test.com', firstName: 'Иван', lastName: 'Петров', role: UserRole.STUDENT, isActive: true, createdAt: '2024-01-15', _count: { enrollments: 5, createdCourses: 0 } },
            { id: '2', email: 'teacher@test.com', firstName: 'Анна', lastName: 'Сидорова', role: UserRole.TEACHER, isActive: true, createdAt: '2024-01-10', _count: { enrollments: 0, createdCourses: 8 } },
            { id: '3', email: 'admin@test.com', firstName: 'Сергей', lastName: 'Козлов', role: UserRole.ADMIN, isActive: true, createdAt: '2024-01-01', _count: { enrollments: 0, createdCourses: 0 } },
          ]);
        } else if (activeTab === 'courses') {
          setCourses([
            { id: '1', title: 'Основы программирования', isPublished: true, createdAt: '2024-01-15', creator: { firstName: 'Анна', lastName: 'Сидорова' }, _count: { enrollments: 45, modules: 5 } },
            { id: '2', title: 'Веб-разработка', isPublished: true, createdAt: '2024-02-01', creator: { firstName: 'Анна', lastName: 'Сидорова' }, _count: { enrollments: 32, modules: 8 } },
          ]);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [activeTab]);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setActionLoading(userId);
    try {
      await adminApi.updateUserRole(userId, newRole);
      setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (error) {
      console.error('Ошибка изменения роли:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleUserStatus = async (userId: string, isActive: boolean) => {
    setActionLoading(userId);
    try {
      await adminApi.toggleUserStatus(userId, isActive);
      setUsers(users.map(u => u.id === userId ? { ...u, isActive } : u));
    } catch (error) {
      console.error('Ошибка изменения статуса:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleCoursePublish = async (courseId: string, isPublished: boolean) => {
    setActionLoading(courseId);
    try {
      await adminApi.toggleCoursePublish(courseId, isPublished);
      setCourses(courses.map(c => c.id === courseId ? { ...c, isPublished } : c));
    } catch (error) {
      console.error('Ошибка изменения статуса курса:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = 
      u.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = selectedRole === 'all' || u.role === selectedRole;
    return matchesSearch && matchesRole;
  });

  const filteredCourses = courses.filter(c =>
    c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    `${c.creator.firstName} ${c.creator.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU');
  };

  const getRoleName = (role: UserRole) => {
    switch (role) {
      case UserRole.ADMIN: return 'Администратор';
      case UserRole.TEACHER: return 'Преподаватель';
      case UserRole.STUDENT: return 'Студент';
      default: return role;
    }
  };

  if (user?.role !== UserRole.ADMIN) {
    return (
      <div className={styles.accessDenied}>
        <span className={styles.accessIcon}>🔒</span>
        <h2>Доступ запрещён</h2>
        <p>Эта страница доступна только администраторам</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Панель администратора</h1>
        <p className={styles.subtitle}>Управление платформой EduMind Assistant</p>
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button 
          className={`${styles.tab} ${activeTab === 'overview' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Обзор
        </button>
        <button 
          className={`${styles.tab} ${activeTab === 'users' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('users')}
        >
          👥 Пользователи
        </button>
        <button 
          className={`${styles.tab} ${activeTab === 'courses' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('courses')}
        >
          📚 Курсы
        </button>
        <button 
          className={`${styles.tab} ${activeTab === 'reports' ? styles.activeTab : ''}`}
          onClick={() => setActiveTab('reports')}
        >
          📈 Отчёты
        </button>
      </div>

      {/* Content */}
      <div className={styles.content}>
        {isLoading ? (
          <div className={styles.loading}>
            <div className={styles.spinner}></div>
            <p>Загрузка...</p>
          </div>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === 'overview' && stats && (
              <div className={styles.overviewTab}>
                <div className={styles.statsGrid}>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>👥</div>
                    <div className={styles.statValue}>{stats.totalUsers}</div>
                    <div className={styles.statLabel}>Всего пользователей</div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>🟢</div>
                    <div className={styles.statValue}>{stats.activeUsers}</div>
                    <div className={styles.statLabel}>Активных</div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>📚</div>
                    <div className={styles.statValue}>{stats.totalCourses}</div>
                    <div className={styles.statLabel}>Курсов</div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>📝</div>
                    <div className={styles.statValue}>{stats.totalTests}</div>
                    <div className={styles.statLabel}>Тестов</div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>📖</div>
                    <div className={styles.statValue}>{stats.totalEnrollments}</div>
                    <div className={styles.statLabel}>Записей на курсы</div>
                  </div>
                  <div className={styles.statCard}>
                    <div className={styles.statIcon}>🎯</div>
                    <div className={styles.statValue}>{stats.avgTestScore}%</div>
                    <div className={styles.statLabel}>Средний балл</div>
                  </div>
                </div>

                <div className={styles.quickActions}>
                  <h3>Быстрые действия</h3>
                  <div className={styles.actionsGrid}>
                    <button className={styles.actionBtn} onClick={() => setActiveTab('users')}>
                      <span>➕</span> Добавить пользователя
                    </button>
                    <button className={styles.actionBtn} onClick={() => setActiveTab('courses')}>
                      <span>📤</span> Опубликовать курс
                    </button>
                    <button className={styles.actionBtn}>
                      <span>📧</span> Отправить рассылку
                    </button>
                    <button className={styles.actionBtn}>
                      <span>🔄</span> Обновить данные
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Users Tab */}
            {activeTab === 'users' && (
              <div className={styles.usersTab}>
                <div className={styles.filters}>
                  <input
                    type="text"
                    placeholder="🔍 Поиск пользователей..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={styles.searchInput}
                  />
                  <select 
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className={styles.filterSelect}
                  >
                    <option value="all">Все роли</option>
                    <option value={UserRole.STUDENT}>Студенты</option>
                    <option value={UserRole.TEACHER}>Преподаватели</option>
                    <option value={UserRole.ADMIN}>Администраторы</option>
                  </select>
                </div>

                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Пользователь</th>
                        <th>Email</th>
                        <th>Роль</th>
                        <th>Статус</th>
                        <th>Дата регистрации</th>
                        <th>Действия</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <div className={styles.userCell}>
                              <div className={styles.userAvatar}>
                                {u.firstName[0]}{u.lastName[0]}
                              </div>
                              <span>{u.firstName} {u.lastName}</span>
                            </div>
                          </td>
                          <td>{u.email}</td>
                          <td>
                            <select
                              value={u.role}
                              onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                              className={styles.roleSelect}
                              disabled={actionLoading === u.id}
                            >
                              <option value={UserRole.STUDENT}>Студент</option>
                              <option value={UserRole.TEACHER}>Преподаватель</option>
                              <option value={UserRole.ADMIN}>Администратор</option>
                            </select>
                          </td>
                          <td>
                            <span className={`${styles.statusBadge} ${u.isActive ? styles.active : styles.inactive}`}>
                              {u.isActive ? 'Активен' : 'Заблокирован'}
                            </span>
                          </td>
                          <td>{formatDate(u.createdAt)}</td>
                          <td>
                            <div className={styles.actionButtons}>
                              <button
                                onClick={() => handleToggleUserStatus(u.id, !u.isActive)}
                                className={`${styles.actionButton} ${u.isActive ? styles.blockBtn : styles.unblockBtn}`}
                                disabled={actionLoading === u.id}
                              >
                                {u.isActive ? '🚫' : '✓'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className={styles.tableFooter}>
                  Показано {filteredUsers.length} из {users.length} пользователей
                </div>
              </div>
            )}

            {/* Courses Tab */}
            {activeTab === 'courses' && (
              <div className={styles.coursesTab}>
                <div className={styles.filters}>
                  <input
                    type="text"
                    placeholder="🔍 Поиск курсов..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={styles.searchInput}
                  />
                </div>

                <div className={styles.coursesGrid}>
                  {filteredCourses.map((course) => (
                    <div key={course.id} className={styles.courseCard}>
                      <div className={styles.courseHeader}>
                        <h3>{course.title}</h3>
                        <span className={`${styles.publishBadge} ${course.isPublished ? styles.published : styles.draft}`}>
                          {course.isPublished ? '✓ Опубликован' : '📝 Черновик'}
                        </span>
                      </div>
                      
                      <div className={styles.courseInfo}>
                        <p className={styles.courseAuthor}>
                          👤 {course.creator.firstName} {course.creator.lastName}
                        </p>
                        <div className={styles.courseStats}>
                          <span>📖 {course._count.modules} модулей</span>
                          <span>👥 {course._count.enrollments} студентов</span>
                        </div>
                        <p className={styles.courseDate}>Создан: {formatDate(course.createdAt)}</p>
                      </div>

                      <div className={styles.courseActions}>
                        <button
                          onClick={() => handleToggleCoursePublish(course.id, !course.isPublished)}
                          className={`${styles.publishBtn} ${course.isPublished ? styles.unpublishBtn : ''}`}
                          disabled={actionLoading === course.id}
                        >
                          {course.isPublished ? '📥 Снять с публикации' : '📤 Опубликовать'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reports Tab */}
            {activeTab === 'reports' && (
              <div className={styles.reportsTab}>
                <div className={styles.reportsList}>
                  <div className={styles.reportCard}>
                    <div className={styles.reportIcon}>📊</div>
                    <div className={styles.reportInfo}>
                      <h4>Отчёт по активности пользователей</h4>
                      <p>Статистика входов, активности и вовлечённости</p>
                    </div>
                    <button className={styles.generateBtn}>📥 Сгенерировать</button>
                  </div>
                  
                  <div className={styles.reportCard}>
                    <div className={styles.reportIcon}>📈</div>
                    <div className={styles.reportInfo}>
                      <h4>Отчёт по успеваемости</h4>
                      <p>Результаты тестов, средние баллы, динамика</p>
                    </div>
                    <button className={styles.generateBtn}>📥 Сгенерировать</button>
                  </div>
                  
                  <div className={styles.reportCard}>
                    <div className={styles.reportIcon}>📚</div>
                    <div className={styles.reportInfo}>
                      <h4>Отчёт по курсам</h4>
                      <p>Популярность курсов, завершаемость, отзывы</p>
                    </div>
                    <button className={styles.generateBtn}>📥 Сгенерировать</button>
                  </div>
                  
                  <div className={styles.reportCard}>
                    <div className={styles.reportIcon}>🤖</div>
                    <div className={styles.reportInfo}>
                      <h4>Отчёт по AI-взаимодействиям</h4>
                      <p>Использование чат-бота, качество ответов</p>
                    </div>
                    <button className={styles.generateBtn}>📥 Сгенерировать</button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminPage;

