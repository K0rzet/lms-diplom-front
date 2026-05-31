import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useCookieConsent } from '../contexts/CookieConsentContext';
import { UserRole } from '../types';
import SearchBar from './SearchBar';
import NotificationsDropdown from './NotificationsDropdown';
import styles from './Sidebar.module.css';

const MOBILE_BP = 768;

interface NavItem {
  to: string;
  icon: string;
  label: string;
  roles?: UserRole[];
}

const navItems: NavItem[] = [
  { to: '/dashboard', icon: '📊', label: 'Дашборд' },
  { to: '/courses', icon: '📚', label: 'Курсы' },
  { to: '/groups', icon: '👥', label: 'Группы' },
  { to: '/my-tests', icon: '📝', label: 'Мои тесты', roles: [UserRole.TEACHER, UserRole.ADMIN] },
  { to: '/create-course', icon: '➕', label: 'Создать курс', roles: [UserRole.TEACHER] },
  { to: '/analytics', icon: '📈', label: 'Аналитика', roles: [UserRole.TEACHER] },
  { to: '/integration', icon: '🔗', label: 'Интеграция', roles: [UserRole.TEACHER, UserRole.ADMIN] },
  { to: '/admin', icon: '⚙️', label: 'Админ', roles: [UserRole.ADMIN] },
];

const sidebarVariants = {
  expanded: { width: 240, transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const } },
  collapsed: { width: 68, transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const } },
};

const labelVariants = {
  show: { opacity: 1, x: 0, transition: { delay: 0.1, duration: 0.2 } },
  hide: { opacity: 0, x: -8, transition: { duration: 0.15 } },
};

const mobileOverlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.25 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

const mobilePanelVariants = {
  hidden: { x: '-100%' },
  visible: { x: 0, transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] as const } },
  exit: { x: '-100%', transition: { duration: 0.25, ease: [0.4, 0, 0.2, 1] as const } },
};

const Sidebar: React.FC = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { openSettings } = useCookieConsent();
  const navigate = useNavigate();
  const location = useLocation();
  const [expanded, setExpanded] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < MOBILE_BP);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  useEffect(() => {
    if (!isAuthenticated || isMobile) {
      document.documentElement.style.setProperty('--sidebar-width', '0px');
    } else {
      document.documentElement.style.setProperty('--sidebar-width', expanded ? '240px' : '68px');
    }
  }, [expanded, isMobile, isAuthenticated]);

  if (!isAuthenticated) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleItems = navItems.filter(
    item => !item.roles || (user && item.roles.includes(user.role)),
  );

  const roleName = user?.role === UserRole.ADMIN
    ? 'Администратор'
    : user?.role === UserRole.TEACHER
      ? 'Преподаватель'
      : 'Студент';

  const renderNavLink = (item: NavItem, showLabel: boolean) => {
    const active = location.pathname === item.to || location.pathname.startsWith(item.to + '/');
    return (
      <Link
        key={item.to}
        to={item.to}
        className={`${styles.navLink} ${active ? styles.navLinkActive : ''}`}
        title={!showLabel ? item.label : undefined}
      >
        <span className={styles.navIcon}>{item.icon}</span>
        {showLabel && (
          <motion.span
            className={styles.navLabel}
            variants={labelVariants}
            initial="hide"
            animate="show"
            exit="hide"
          >
            {item.label}
          </motion.span>
        )}
      </Link>
    );
  };

  // --- Mobile ---
  if (isMobile) {
    return (
      <>
        <header className={styles.mobileHeader}>
          <button className={styles.burger} onClick={() => setMobileOpen(true)} aria-label="Меню">
            <span /><span /><span />
          </button>
          <Link to="/dashboard" className={styles.mobileLogo}>ФокусУма</Link>
          <div className={styles.mobileRight}>
            <SearchBar compact />
            <NotificationsDropdown />
          </div>
        </header>

        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                className={styles.mobileOverlay}
                variants={mobileOverlayVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                onClick={() => setMobileOpen(false)}
              />
              <motion.nav
                className={styles.mobilePanel}
                variants={mobilePanelVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <div className={styles.mobilePanelHeader}>
                  <Link to="/dashboard" className={styles.mobilePanelLogo}>
                    🎓 ФокусУма
                  </Link>
                  <button className={styles.mobileClose} onClick={() => setMobileOpen(false)}>✕</button>
                </div>

                <div className={styles.mobilePanelUser}>
                  <Link to="/profile" className={styles.mobileUserLink} onClick={() => setMobileOpen(false)}>
                    <span className={styles.avatar}>
                      {user?.firstName?.[0]}{user?.lastName?.[0]}
                    </span>
                    <div>
                      <div className={styles.mobileUserName}>{user?.firstName} {user?.lastName}</div>
                      <div className={styles.mobileUserRole}>{roleName}</div>
                    </div>
                  </Link>
                </div>

                <div className={styles.mobileNav}>
                  {visibleItems.map(item => {
                    const active = location.pathname === item.to;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className={`${styles.mobileNavLink} ${active ? styles.mobileNavLinkActive : ''}`}
                        onClick={() => setMobileOpen(false)}
                      >
                        <span className={styles.navIcon}>{item.icon}</span>
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>

                <div className={styles.mobilePanelFooter}>
                  <button type="button" onClick={openSettings} className={styles.mobilePrivacy}>
                    Конфиденциальность
                  </button>
                  <button onClick={handleLogout} className={styles.mobileLogout}>
                    Выйти
                  </button>
                </div>
              </motion.nav>
            </>
          )}
        </AnimatePresence>
      </>
    );
  }

  // --- Desktop ---
  return (
    <motion.aside
      className={styles.sidebar}
      variants={sidebarVariants}
      initial={false}
      animate={expanded ? 'expanded' : 'collapsed'}
    >
      <div className={styles.sidebarInner}>
        {/* Logo */}
        <div className={styles.logoSection}>
          <Link to="/dashboard" className={styles.logoLink} title="ФокусУма">
            <span className={styles.logoIcon}>🎓</span>
            <AnimatePresence>
              {expanded && (
                <motion.span
                  className={styles.logoText}
                  variants={labelVariants}
                  initial="hide"
                  animate="show"
                  exit="hide"
                >
                  ФокусУма
                </motion.span>
              )}
            </AnimatePresence>
          </Link>
        </div>

        {/* Toggle */}
        <button
          className={styles.toggleBtn}
          onClick={() => setExpanded(e => !e)}
          title={expanded ? 'Свернуть' : 'Развернуть'}
        >
          <motion.span
            animate={{ rotate: expanded ? 0 : 180 }}
            transition={{ duration: 0.3 }}
            className={styles.toggleArrow}
          >
            ‹
          </motion.span>
        </button>

        {/* Nav links */}
        <nav className={styles.nav}>
          {visibleItems.map(item => renderNavLink(item, expanded))}
        </nav>

        {/* Bottom section */}
        <div className={styles.bottomSection}>
          <div className={styles.toolsRow}>
            {expanded ? (
              <>
                <SearchBar />
                <NotificationsDropdown />
              </>
            ) : (
              <>
                <SearchBar compact />
                <NotificationsDropdown />
              </>
            )}
          </div>

          <Link to="/profile" className={styles.userBlock} title="Профиль">
            <span className={styles.avatar}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </span>
            <AnimatePresence>
              {expanded && (
                <motion.div
                  className={styles.userInfo}
                  variants={labelVariants}
                  initial="hide"
                  animate="show"
                  exit="hide"
                >
                  <span className={styles.userName}>{user?.firstName} {user?.lastName}</span>
                  <span className={styles.userRole}>{roleName}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </Link>

          <button type="button" onClick={openSettings} className={styles.privacyBtn} title="Настройки конфиденциальности">
            <span className={styles.logoutIcon}>◎</span>
            <AnimatePresence>
              {expanded && (
                <motion.span
                  variants={labelVariants}
                  initial="hide"
                  animate="show"
                  exit="hide"
                >
                  Приватность
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <button onClick={handleLogout} className={styles.logoutBtn} title="Выйти">
            <span className={styles.logoutIcon}>→</span>
            <AnimatePresence>
              {expanded && (
                <motion.span
                  variants={labelVariants}
                  initial="hide"
                  animate="show"
                  exit="hide"
                >
                  Выйти
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
