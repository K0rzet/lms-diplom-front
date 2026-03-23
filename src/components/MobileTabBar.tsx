import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { usePlatform } from '../contexts/PlatformContext';
import { UserRole } from '../types';
import styles from './MobileTabBar.module.css';

interface TabItem {
  to: string;
  icon: string;
  label: string;
  roles?: UserRole[];
}

const tabs: TabItem[] = [
  { to: '/dashboard', icon: '📊', label: 'Главная' },
  { to: '/courses', icon: '📚', label: 'Курсы' },
  { to: '/groups', icon: '👥', label: 'Группы' },
  { to: '/my-tests', icon: '📝', label: 'Тесты', roles: [UserRole.TEACHER, UserRole.ADMIN] },
  { to: '/profile', icon: '👤', label: 'Профиль' },
];

const MobileTabBar: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { isOtaMode } = usePlatform();
  const location = useLocation();

  if (!isAuthenticated) return null;

  const visibleTabs = tabs.filter(
    tab => !tab.roles || (user && tab.roles.includes(user.role)),
  );

  return (
    <nav className={styles.tabBar}>
      <div className={`${styles.otaDot} ${isOtaMode ? styles.otaDotOnline : styles.otaDotOffline}`}
           title={isOtaMode ? 'OTA: онлайн' : 'Оффлайн-режим'} />
      <div className={styles.tabRow}>
        {visibleTabs.map(tab => {
          const active = location.pathname === tab.to
            || location.pathname.startsWith(tab.to + '/');
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`${styles.tab} ${active ? styles.tabActive : ''}`}
            >
              <span className={styles.tabIcon}>{tab.icon}</span>
              <span className={styles.tabLabel}>{tab.label}</span>
            </Link>
          );
        })}
      </div>
      <div className={styles.safeBottom} aria-hidden="true" />
    </nav>
  );
};

export default MobileTabBar;
