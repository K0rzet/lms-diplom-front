import { useState } from 'react';
import { Camera, Save, Mail, User, Shield } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Button, Input, Avatar, Badge, Select } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import styles from './ProfilePage.module.css';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
  });

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    await updateProfile(formData);
    setIsSaving(false);
    setIsEditing(false);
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
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Профиль</h1>
        <p className={styles.subtitle}>Управляйте своими личными данными</p>
      </header>

      <div className={styles.content}>
        <div className={styles.mainContent}>
          <Card variant="gradient" padding="lg">
            <div className={styles.profileHeader}>
              <div className={styles.avatarSection}>
                <Avatar
                  fallback={`${user?.firstName?.[0]}${user?.lastName?.[0]}`}
                  size="xl"
                />
                <button className={styles.avatarEdit}>
                  <Camera size={16} />
                </button>
              </div>
              <div className={styles.profileInfo}>
                <h2 className={styles.userName}>
                  {user?.firstName} {user?.lastName}
                </h2>
                <p className={styles.userEmail}>{user?.email}</p>
                <Badge variant={getRoleVariant(user?.role || '')} className={styles.roleBadge}>
                  <Shield size={12} />
                  {getRoleName(user?.role || '')}
                </Badge>
              </div>
              <div className={styles.profileActions}>
                {isEditing ? (
                  <>
                    <Button variant="secondary" onClick={() => setIsEditing(false)}>
                      Отмена
                    </Button>
                    <Button onClick={handleSave} isLoading={isSaving} leftIcon={<Save size={18} />}>
                      Сохранить
                    </Button>
                  </>
                ) : (
                  <Button onClick={() => setIsEditing(true)}>
                    Редактировать
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card variant="default" padding="lg">
            <CardHeader>
              <CardTitle>Личная информация</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={styles.formGrid}>
                <Input
                  label="Имя"
                  value={formData.firstName}
                  onChange={(e) => handleChange('firstName', e.target.value)}
                  disabled={!isEditing}
                  leftIcon={<User />}
                />
                <Input
                  label="Фамилия"
                  value={formData.lastName}
                  onChange={(e) => handleChange('lastName', e.target.value)}
                  disabled={!isEditing}
                />
                <Input
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  disabled={!isEditing}
                  leftIcon={<Mail />}
                />
              </div>
            </CardContent>
          </Card>

          <Card variant="default" padding="lg">
            <CardHeader>
              <CardTitle>Безопасность</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={styles.securitySection}>
                <div className={styles.securityItem}>
                  <div>
                    <h4>Пароль</h4>
                    <p>Последнее изменение: никогда</p>
                  </div>
                  <Button variant="secondary" size="sm">
                    Изменить пароль
                  </Button>
                </div>
                <div className={styles.securityItem}>
                  <div>
                    <h4>Двухфакторная аутентификация</h4>
                    <p>Дополнительная защита аккаунта</p>
                  </div>
                  <Button variant="secondary" size="sm">
                    Настроить
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className={styles.sidebar}>
          <Card variant="default" padding="md">
            <CardHeader>
              <CardTitle>Статистика аккаунта</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={styles.accountStats}>
                <div className={styles.statItem}>
                  <span>Дата регистрации</span>
                  <strong>
                    {user?.createdAt
                      ? new Date(user.createdAt).toLocaleDateString('ru-RU')
                      : '—'}
                  </strong>
                </div>
                <div className={styles.statItem}>
                  <span>Курсов пройдено</span>
                  <strong>2</strong>
                </div>
                <div className={styles.statItem}>
                  <span>Тестов сдано</span>
                  <strong>20</strong>
                </div>
                <div className={styles.statItem}>
                  <span>Сертификатов</span>
                  <strong>2</strong>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card variant="gradient" padding="md" className={styles.dangerZone}>
            <CardHeader>
              <CardTitle>Опасная зона</CardTitle>
            </CardHeader>
            <CardContent>
              <p className={styles.dangerText}>
                Удаление аккаунта приведет к потере всех данных, включая прогресс курсов и сертификаты.
              </p>
              <Button variant="danger" fullWidth>
                Удалить аккаунт
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}






