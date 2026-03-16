import { useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, Search, User, Settings, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Avatar, Badge } from '../ui';
import styles from './Header.module.css';

interface HeaderProps {
  sidebarCollapsed: boolean;
}

export function Header({ sidebarCollapsed }: HeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleName = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'Администратор';
      case 'TEACHER':
        return 'Преподаватель';
      default:
        return 'Студент';
    }
  };

  const getRoleVariant = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'error';
      case 'TEACHER':
        return 'primary';
      default:
        return 'success';
    }
  };

  return (
    <header
      className={styles.header}
      style={{
        left: sidebarCollapsed ? '72px' : 'var(--sidebar-width)',
      }}
    >
      <div className={styles.searchWrapper}>
        <Search size={18} className={styles.searchIcon} />
        <input
          type="text"
          placeholder="Поиск курсов, уроков, тестов..."
          className={styles.searchInput}
        />
      </div>

      <div className={styles.actions}>
        <button className={styles.iconBtn}>
          <Bell size={20} />
          <span className={styles.notificationDot} />
        </button>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button className={styles.userBtn}>
              <Avatar
                fallback={`${user?.firstName?.[0]}${user?.lastName?.[0]}`}
                size="sm"
              />
              <div className={styles.userInfo}>
                <span className={styles.userName}>
                  {user?.firstName} {user?.lastName}
                </span>
                <Badge variant={getRoleVariant(user?.role || '')} size="sm">
                  {getRoleName(user?.role || '')}
                </Badge>
              </div>
              <ChevronDown size={16} />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content className={styles.dropdownContent} align="end" sideOffset={8}>
              <DropdownMenu.Item
                className={styles.dropdownItem}
                onSelect={() => navigate('/profile')}
              >
                <User size={16} />
                Профиль
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className={styles.dropdownItem}
                onSelect={() => navigate('/settings')}
              >
                <Settings size={16} />
                Настройки
              </DropdownMenu.Item>
              <DropdownMenu.Separator className={styles.dropdownSeparator} />
              <DropdownMenu.Item
                className={styles.dropdownItem}
                onSelect={handleLogout}
              >
                <LogOut size={16} />
                Выйти
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}






