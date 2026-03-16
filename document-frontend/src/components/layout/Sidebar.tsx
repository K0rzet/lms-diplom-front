import { NavLink, useLocation } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  LayoutDashboard,
  BookOpen,
  GraduationCap,
  FileText,
  MessageSquare,
  BarChart3,
  Users,
  Shield,
  Settings,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import styles from './Sidebar.module.css';

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
  const { user } = useAuth();
  const location = useLocation();

  const studentLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Главная' },
    { to: '/courses', icon: BookOpen, label: 'Курсы' },
    { to: '/my-courses', icon: GraduationCap, label: 'Мои курсы' },
    { to: '/tests', icon: FileText, label: 'Тесты' },
    { to: '/chat', icon: MessageSquare, label: 'AI Помощник' },
    { to: '/statistics', icon: BarChart3, label: 'Статистика' },
  ];

  const teacherLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Главная' },
    { to: '/courses', icon: BookOpen, label: 'Все курсы' },
    { to: '/my-courses', icon: GraduationCap, label: 'Мои курсы' },
    { to: '/course/create', icon: Sparkles, label: 'Создать курс' },
    { to: '/students', icon: Users, label: 'Студенты' },
    { to: '/chat', icon: MessageSquare, label: 'AI Помощник' },
    { to: '/statistics', icon: BarChart3, label: 'Аналитика' },
  ];

  const adminLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Главная' },
    { to: '/courses', icon: BookOpen, label: 'Курсы' },
    { to: '/users', icon: Users, label: 'Пользователи' },
    { to: '/moderation', icon: Shield, label: 'Модерация' },
    { to: '/statistics', icon: BarChart3, label: 'Аналитика' },
    { to: '/settings', icon: Settings, label: 'Настройки' },
  ];

  const getLinks = () => {
    switch (user?.role) {
      case 'ADMIN':
        return adminLinks;
      case 'TEACHER':
        return teacherLinks;
      default:
        return studentLinks;
    }
  };

  const links = getLinks();

  return (
    <aside className={clsx(styles.sidebar, isCollapsed && styles.collapsed)}>
      <div className={styles.logo}>
        <div className={styles.logoIcon}>
          <Sparkles size={24} />
        </div>
        {!isCollapsed && <span className={styles.logoText}>ФокусУма</span>}
      </div>

      <nav className={styles.nav}>
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              clsx(styles.navItem, isActive && styles.active)
            }
          >
            <link.icon size={20} />
            {!isCollapsed && <span>{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      <button className={styles.toggleBtn} onClick={onToggle}>
        {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>
    </aside>
  );
}






