import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import NotificationsDropdown from './NotificationsDropdown';
import SearchBar from './SearchBar';
import styles from './Navbar.module.css';

const Navbar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <nav className={styles.navbar}>
      <div className={styles.container}>
        <Link to="/dashboard" className={styles.logo}>
          EduMind Assistant
        </Link>
        
        <div className={styles.navLinks}>
          <Link to="/dashboard" className={styles.navLink}>
            Дашборд
          </Link>
          <Link to="/courses" className={styles.navLink}>
            Курсы
          </Link>
          <Link to="/groups" className={styles.navLink}>
            Группы
          </Link>
          {(user?.role === UserRole.TEACHER || user?.role === UserRole.ADMIN) && (
            <>
              <Link to="/my-tests" className={styles.navLink}>
                Мои тесты
              </Link>
              <Link to="/integration" className={styles.navLink}>
                Интеграция
              </Link>
            </>
          )}
          {user?.role === UserRole.TEACHER && (
            <>
              <Link to="/analytics" className={styles.navLink}>
                Аналитика
              </Link>
              <Link to="/create-course" className={styles.navLink}>
                Создать курс
              </Link>
            </>
          )}
          {user?.role === UserRole.ADMIN && (
            <Link to="/admin" className={styles.navLink}>
              Админ
            </Link>
          )}
        </div>

        <div className={styles.userSection}>
          <SearchBar />
          <NotificationsDropdown />
          <Link to="/profile" className={styles.userInfo}>
            <span className={styles.userAvatar}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </span>
            <div className={styles.userDetails}>
              <span className={styles.userName}>
                {user?.firstName} {user?.lastName}
              </span>
              <span className={styles.userRole}>
                {user?.role === UserRole.ADMIN 
                  ? 'Администратор' 
                  : user?.role === UserRole.TEACHER 
                    ? 'Преподаватель' 
                    : 'Студент'}
              </span>
            </div>
          </Link>
          <button onClick={handleLogout} className={styles.logoutBtn}>
            Выйти
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;