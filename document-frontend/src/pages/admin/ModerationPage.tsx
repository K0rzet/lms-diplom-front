import { useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { CheckCircle, XCircle, Eye, Clock, BookOpen, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, Button, Badge, Avatar, Textarea } from '../../components/ui';
import styles from './AdminPages.module.css';

const pendingCourses = [
  {
    id: 1,
    title: 'Введение в Data Science',
    author: { name: 'Елена Новикова', avatar: '' },
    description: 'Курс по основам анализа данных и машинного обучения',
    lessons: 12,
    submittedAt: '2024-12-15',
  },
  {
    id: 2,
    title: 'Docker для начинающих',
    author: { name: 'Сергей Иванов', avatar: '' },
    description: 'Практический курс по контейнеризации приложений',
    lessons: 8,
    submittedAt: '2024-12-16',
  },
];

const pendingTests = [
  {
    id: 1,
    title: 'Тест по модулю "Pandas"',
    course: 'Введение в Data Science',
    author: { name: 'Елена Новикова', avatar: '' },
    questions: 15,
    submittedAt: '2024-12-16',
  },
];

const recentActions = [
  { id: 1, type: 'approved', item: 'Курс "Python Advanced"', by: 'Админ', date: '2024-12-14' },
  { id: 2, type: 'rejected', item: 'Тест "SQL Basics"', by: 'Админ', date: '2024-12-13', reason: 'Некорректные вопросы' },
  { id: 3, type: 'approved', item: 'Курс "JavaScript ES6+"', by: 'Админ', date: '2024-12-12' },
];

export function ModerationPage() {
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleApprove = (item: any) => {
    console.log('Approved:', item);
    setSelectedItem(null);
  };

  const handleReject = (item: any) => {
    console.log('Rejected:', item, 'Reason:', rejectReason);
    setSelectedItem(null);
    setRejectReason('');
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Модерация контента</h1>
          <p className={styles.subtitle}>
            Проверяйте и одобряйте курсы и тесты перед публикацией
          </p>
        </div>
        <div className={styles.headerStats}>
          <Badge variant="warning">
            <Clock size={14} />
            {pendingCourses.length + pendingTests.length} на проверке
          </Badge>
        </div>
      </header>

      <Tabs.Root defaultValue="courses" className={styles.tabs}>
        <Tabs.List className={styles.tabsList}>
          <Tabs.Trigger value="courses" className={styles.tabsTrigger}>
            <BookOpen size={16} />
            Курсы ({pendingCourses.length})
          </Tabs.Trigger>
          <Tabs.Trigger value="tests" className={styles.tabsTrigger}>
            <FileText size={16} />
            Тесты ({pendingTests.length})
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="courses" className={styles.tabsContent}>
          {pendingCourses.length === 0 ? (
            <Card variant="default" padding="lg" className={styles.emptyState}>
              <CheckCircle size={48} />
              <h3>Нет курсов на проверке</h3>
              <p>Все курсы проверены и опубликованы</p>
            </Card>
          ) : (
            <div className={styles.moderationGrid}>
              {pendingCourses.map((course) => (
                <Card key={course.id} variant="default" padding="md" className={styles.moderationCard}>
                  <div className={styles.moderationHeader}>
                    <Badge variant="warning">На проверке</Badge>
                    <span className={styles.submittedDate}>
                      {new Date(course.submittedAt).toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                  <h3 className={styles.moderationTitle}>{course.title}</h3>
                  <p className={styles.moderationDescription}>{course.description}</p>
                  <div className={styles.moderationMeta}>
                    <div className={styles.authorInfo}>
                      <Avatar fallback={course.author.name[0]} size="sm" />
                      <span>{course.author.name}</span>
                    </div>
                    <span>{course.lessons} уроков</span>
                  </div>
                  <div className={styles.moderationActions}>
                    <Button variant="ghost" size="sm" leftIcon={<Eye size={16} />}>
                      Просмотр
                    </Button>
                    <Button variant="danger" size="sm" leftIcon={<XCircle size={16} />}>
                      Отклонить
                    </Button>
                    <Button variant="success" size="sm" leftIcon={<CheckCircle size={16} />} onClick={() => handleApprove(course)}>
                      Одобрить
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Tabs.Content>

        <Tabs.Content value="tests" className={styles.tabsContent}>
          {pendingTests.length === 0 ? (
            <Card variant="default" padding="lg" className={styles.emptyState}>
              <CheckCircle size={48} />
              <h3>Нет тестов на проверке</h3>
              <p>Все тесты проверены и опубликованы</p>
            </Card>
          ) : (
            <div className={styles.moderationGrid}>
              {pendingTests.map((test) => (
                <Card key={test.id} variant="default" padding="md" className={styles.moderationCard}>
                  <div className={styles.moderationHeader}>
                    <Badge variant="warning">На проверке</Badge>
                    <span className={styles.submittedDate}>
                      {new Date(test.submittedAt).toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                  <h3 className={styles.moderationTitle}>{test.title}</h3>
                  <p className={styles.moderationDescription}>Курс: {test.course}</p>
                  <div className={styles.moderationMeta}>
                    <div className={styles.authorInfo}>
                      <Avatar fallback={test.author.name[0]} size="sm" />
                      <span>{test.author.name}</span>
                    </div>
                    <span>{test.questions} вопросов</span>
                  </div>
                  <div className={styles.moderationActions}>
                    <Button variant="ghost" size="sm" leftIcon={<Eye size={16} />}>
                      Просмотр
                    </Button>
                    <Button variant="danger" size="sm" leftIcon={<XCircle size={16} />}>
                      Отклонить
                    </Button>
                    <Button variant="success" size="sm" leftIcon={<CheckCircle size={16} />}>
                      Одобрить
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </Tabs.Content>
      </Tabs.Root>

      <Card variant="default" padding="lg" className={styles.historyCard}>
        <CardHeader>
          <CardTitle>История действий</CardTitle>
        </CardHeader>
        <CardContent>
          <div className={styles.historyList}>
            {recentActions.map((action) => (
              <div key={action.id} className={styles.historyItem}>
                <div className={`${styles.historyIcon} ${styles[action.type]}`}>
                  {action.type === 'approved' ? <CheckCircle size={16} /> : <XCircle size={16} />}
                </div>
                <div className={styles.historyInfo}>
                  <span className={styles.historyTitle}>
                    {action.type === 'approved' ? 'Одобрено' : 'Отклонено'}: {action.item}
                  </span>
                  {action.reason && <span className={styles.historyReason}>Причина: {action.reason}</span>}
                  <span className={styles.historyMeta}>
                    {action.by} • {new Date(action.date).toLocaleDateString('ru-RU')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}






