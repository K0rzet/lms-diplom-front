import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { usePlatform } from '../contexts/PlatformContext';
import type { LoginRequest } from '../types';
import styles from './LoginPage.module.css';

const LoginPage: React.FC = () => {
  const [formData, setFormData] = useState<LoginRequest>({
    email: '',
    password: '',
  });
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useAuth();
  const { isMobileApp } = usePlatform();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(formData);
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Неверный email или пароль');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`${styles.container} ${isMobileApp ? styles.containerMobile : ''}`}>
      {/* Background Elements */}
      <div className={styles.bgGradient}></div>
      <div className={styles.bgPattern}></div>
      
      {/* Left Side - Branding (hidden on mobile app) */}
      {!isMobileApp && (
        <div className={styles.brandingSide}>
          <div className={styles.brandingContent}>
            <div className={styles.logoLarge}>🎓</div>
            <h1 className={styles.brandTitle}>EduMind Assistant</h1>
            <p className={styles.brandSubtitle}>
              Интеллектуальная образовательная платформа с AI-поддержкой
            </p>
            
            <div className={styles.features}>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>🤖</span>
                <div>
                  <h4>AI-помощник</h4>
                  <p>Персонализированная поддержка обучения</p>
                </div>
              </div>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>📚</span>
                <div>
                  <h4>Интерактивные курсы</h4>
                  <p>Структурированный контент и тесты</p>
                </div>
              </div>
              <div className={styles.feature}>
                <span className={styles.featureIcon}>📊</span>
                <div>
                  <h4>Отслеживание прогресса</h4>
                  <p>Детальная аналитика обучения</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Form */}
      <div className={styles.formSide}>
        <div className={styles.formCard}>
          {isMobileApp && <div className={styles.mobileLogo}>🎓</div>}
          <div className={styles.formHeader}>
            <h2 className={styles.formTitle}>Добро пожаловать!</h2>
            <p className={styles.formSubtitle}>Войдите в свой аккаунт</p>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            {error && (
              <div className={styles.error}>
                <span className={styles.errorIcon}>⚠️</span>
                {error}
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="email" className={styles.label}>
                Email
              </label>
              <div className={styles.inputWrapper}>
                <span className={styles.inputIcon}>📧</span>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={styles.input}
                  placeholder="your@email.com"
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="password" className={styles.label}>
                Пароль
              </label>
              <div className={styles.inputWrapper}>
                <span className={styles.inputIcon}>🔒</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={styles.input}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={styles.togglePassword}
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {!isMobileApp && (
              <div className={styles.options}>
                <label className={styles.remember}>
                  <input type="checkbox" />
                  <span>Запомнить меня</span>
                </label>
                <a href="#" className={styles.forgotLink}>Забыли пароль?</a>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className={styles.submitBtn}
            >
              {isLoading ? (
                <>
                  <span className={styles.spinner}></span>
                  Вход...
                </>
              ) : (
                'Войти в систему'
              )}
            </button>
          </form>

          <div className={styles.divider}>
            <span>или</span>
          </div>

          <div className={styles.footer}>
            <p>
              Нет аккаунта?{' '}
              <Link to="/register" className={styles.link}>
                Зарегистрироваться
              </Link>
            </p>
          </div>

          {!isMobileApp && (
            <div className={styles.demoHint}>
              <p>🔑 Демо-доступ:</p>
              <code>demo@example.com / demo123</code>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
