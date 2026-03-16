import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button, Input, Card } from '../../components/ui';
import styles from './AuthPages.module.css';

export function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка авторизации');
    }
  };

  return (
    <div className={styles.authPage}>
      <div className={styles.backgroundGlow} />
      
      <div className={styles.container}>
        <div className={styles.logoSection}>
          <div className={styles.logo}>
            <Sparkles size={32} />
          </div>
          <h1 className={styles.brandName}>ФокусУма</h1>
          <p className={styles.brandTagline}>
            Интеллектуальная платформа для онлайн-обучения
          </p>
        </div>

        <Card variant="gradient" padding="lg" className={styles.authCard}>
          <h2 className={styles.title}>Вход в систему</h2>
          <p className={styles.subtitle}>
            Войдите в свой аккаунт для продолжения обучения
          </p>

          <form onSubmit={handleSubmit} className={styles.form}>
            {error && <div className={styles.errorBanner}>{error}</div>}

            <Input
              label="Email"
              type="email"
              placeholder="your@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail />}
              required
            />

            <Input
              label="Пароль"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leftIcon={<Lock />}
              required
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              isLoading={isLoading}
              rightIcon={<ArrowRight size={18} />}
            >
              Войти
            </Button>
          </form>

          <div className={styles.divider}>
            <span>или</span>
          </div>

          <p className={styles.switchText}>
            Нет аккаунта?{' '}
            <Link to="/register" className={styles.link}>
              Зарегистрироваться
            </Link>
          </p>

          <div className={styles.demoAccounts}>
            <p className={styles.demoTitle}>Демо-аккаунты:</p>
            <div className={styles.demoList}>
              <code>student@focusuma.ru / student123</code>
              <code>teacher@focusuma.ru / teacher123</code>
              <code>admin@focusuma.ru / admin123</code>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}






