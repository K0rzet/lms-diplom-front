import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Search, MoreVertical, UserPlus, Shield, Edit, Trash2, Mail } from 'lucide-react';
import { Card, Button, Badge, Avatar, Select } from '../../components/ui';
import styles from './AdminPages.module.css';

const mockUsers = [
  { id: 1, firstName: 'Иван', lastName: 'Петров', email: 'ivan@example.com', role: 'STUDENT', status: 'active', courses: 3, createdAt: '2024-10-15' },
  { id: 2, firstName: 'Мария', lastName: 'Сидорова', email: 'maria@example.com', role: 'TEACHER', status: 'active', courses: 5, createdAt: '2024-09-20' },
  { id: 3, firstName: 'Алексей', lastName: 'Козлов', email: 'alex@example.com', role: 'STUDENT', status: 'active', courses: 2, createdAt: '2024-11-01' },
  { id: 4, firstName: 'Елена', lastName: 'Новикова', email: 'elena@example.com', role: 'TEACHER', status: 'inactive', courses: 3, createdAt: '2024-08-10' },
  { id: 5, firstName: 'Дмитрий', lastName: 'Волков', email: 'dmitry@example.com', role: 'STUDENT', status: 'active', courses: 4, createdAt: '2024-12-01' },
];

export function UsersPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const roleOptions = [
    { value: 'all', label: 'Все роли' },
    { value: 'STUDENT', label: 'Студенты' },
    { value: 'TEACHER', label: 'Преподаватели' },
    { value: 'ADMIN', label: 'Администраторы' },
  ];

  const filteredUsers = mockUsers.filter((user) => {
    const matchesSearch = 
      user.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return <Badge variant="error">Администратор</Badge>;
      case 'TEACHER':
        return <Badge variant="primary">Преподаватель</Badge>;
      default:
        return <Badge variant="success">Студент</Badge>;
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Управление пользователями</h1>
          <p className={styles.subtitle}>
            Управляйте пользователями системы и их правами доступа
          </p>
        </div>
        <Button leftIcon={<UserPlus size={18} />}>
          Добавить пользователя
        </Button>
      </header>

      <Card variant="default" padding="md" className={styles.filtersCard}>
        <div className={styles.filters}>
          <div className={styles.searchWrapper}>
            <Search size={18} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Поиск по имени или email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
          </div>
          <Select
            options={roleOptions}
            value={roleFilter}
            onValueChange={setRoleFilter}
          />
        </div>
      </Card>

      <Card variant="default" padding="none">
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Пользователь</th>
              <th>Email</th>
              <th>Роль</th>
              <th>Статус</th>
              <th>Курсов</th>
              <th>Регистрация</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className={styles.userCell}>
                    <Avatar fallback={`${user.firstName[0]}${user.lastName[0]}`} size="sm" />
                    <span>{user.firstName} {user.lastName}</span>
                  </div>
                </td>
                <td className={styles.emailCell}>{user.email}</td>
                <td>{getRoleBadge(user.role)}</td>
                <td>
                  <Badge variant={user.status === 'active' ? 'success' : 'default'}>
                    {user.status === 'active' ? 'Активен' : 'Неактивен'}
                  </Badge>
                </td>
                <td>{user.courses}</td>
                <td className={styles.dateCell}>
                  {new Date(user.createdAt).toLocaleDateString('ru-RU')}
                </td>
                <td>
                  <DropdownMenu.Root>
                    <DropdownMenu.Trigger asChild>
                      <button className={styles.menuBtn}>
                        <MoreVertical size={18} />
                      </button>
                    </DropdownMenu.Trigger>
                    <DropdownMenu.Portal>
                      <DropdownMenu.Content className={styles.dropdown} align="end">
                        <DropdownMenu.Item className={styles.dropdownItem}>
                          <Edit size={16} />
                          Редактировать
                        </DropdownMenu.Item>
                        <DropdownMenu.Item className={styles.dropdownItem}>
                          <Shield size={16} />
                          Изменить роль
                        </DropdownMenu.Item>
                        <DropdownMenu.Item className={styles.dropdownItem}>
                          <Mail size={16} />
                          Написать
                        </DropdownMenu.Item>
                        <DropdownMenu.Separator className={styles.dropdownSeparator} />
                        <DropdownMenu.Item className={`${styles.dropdownItem} ${styles.danger}`}>
                          <Trash2 size={16} />
                          Удалить
                        </DropdownMenu.Item>
                      </DropdownMenu.Content>
                    </DropdownMenu.Portal>
                  </DropdownMenu.Root>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}






