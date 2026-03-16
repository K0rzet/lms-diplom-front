import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button, Input, Card, Select } from '../../components/ui';
import type { UserRole } from '../../types';
import styles from './AuthPages.module.css';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'STUDENT' as UserRole,
  });
  const [error, setError] = useState('');

  const roleOptions = [
    { value: 'STUDENT', label: 'Студент' },
    { value: 'TEACHER', label: 'Преподаватель' },
  ];

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Пароли не совпадают');
      return;
    }

    if (formData.password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов');
      return;
    }

    try {
      await register({
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        role: formData.role,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации');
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
          <h2 className={styles.title}>Регистрация</h2>
          <p className={styles.subtitle}>
            Создайте аккаунт для доступа к курсам
          </p>

          <form onSubmit={handleSubmit} className={styles.form}>
            {error && <div className={styles.errorBanner}>{error}</div>}

            <div className={styles.row}>
              <Input
                label="Имя"
                placeholder="Иван"
                value={formData.firstName}
                onChange={(e) => handleChange('firstName', e.target.value)}
                leftIcon={<User />}
                required
              />
              <Input
                label="Фамилия"
                placeholder="Петров"
                value={formData.lastName}
                onChange={(e) => handleChange('lastName', e.target.value)}
                required
              />
            </div>

            <Input
              label="Email"
              type="email"
              placeholder="your@email.com"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              leftIcon={<Mail />}
              required
            />

            <Select
              label="Роль"
              placeholder="Выберите роль"
              options={roleOptions}
              value={formData.role}
              onValueChange={(value) => handleChange('role', value)}
            />

            <Input
              label="Пароль"
              type="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              leftIcon={<Lock />}
              hint="Минимум 6 символов"
              required
            />

            <Input
              label="Подтвердите пароль"
              type="password"
              placeholder="••••••••"
              value={formData.confirmPassword}
              onChange={(e) => handleChange('confirmPassword', e.target.value)}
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
              Зарегистрироваться
            </Button>
          </form>

          <div className={styles.divider}>
            <span>или</span>
          </div>

          <p className={styles.switchText}>
            Уже есть аккаунт?{' '}
            <Link to="/login" className={styles.link}>
              Войти
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

