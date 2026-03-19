import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, type Group } from '../types';
import { groupsApi } from '../api/client';
import styles from './GroupsPage.module.css';

const GroupsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const isTeacherOrAdmin = user?.role === UserRole.TEACHER || user?.role === UserRole.ADMIN;

  const fetchGroups = useCallback(async () => {
    try {
      const r = await groupsApi.getAll();
      setGroups(r.data);
    } catch {
      setError('Ошибка загрузки групп');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchGroups(); }, [fetchGroups]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const r = await groupsApi.create({ name, description });
      setName(''); setDescription(''); setShowForm(false);
      navigate(`/groups/${r.data.id}`);
    } catch {
      setError('Ошибка создания группы');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить группу?')) return;
    try {
      await groupsApi.delete(id);
      await fetchGroups();
    } catch {
      setError('Ошибка удаления группы');
    }
  };

  if (isLoading) {
    return <div className={styles.loading}><div className={styles.spinner} /><p>Загрузка групп...</p></div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Группы</h1>
        <p className={styles.subtitle}>
          {isTeacherOrAdmin ? 'Управляйте группами студентов' : 'Группы, в которых вы состоите'}
        </p>
      </div>

      {error && <div className={styles.errorBanner}>{error}<button onClick={() => setError('')}>x</button></div>}

      {isTeacherOrAdmin && (
        <div className={styles.actions}>
          <button onClick={() => setShowForm(!showForm)} className={styles.createBtn}>
            {showForm ? 'Отмена' : '+ Создать группу'}
          </button>
        </div>
      )}

      {showForm && isTeacherOrAdmin && (
        <div className={styles.formCard}>
          <input value={name} onChange={e => setName(e.target.value)} className={styles.input} placeholder="Название группы" />
          <textarea value={description} onChange={e => setDescription(e.target.value)} className={styles.textarea} placeholder="Описание (необязательно)" rows={2} />
          <button onClick={handleCreate} disabled={!name.trim() || creating} className={styles.saveBtn}>
            {creating ? 'Создание...' : 'Создать'}
          </button>
        </div>
      )}

      {groups.length > 0 ? (
        <div className={styles.grid}>
          {groups.map(group => (
            <div key={group.id} className={styles.card} onClick={() => navigate(`/groups/${group.id}`)}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>{group.name}</h3>
                <span className={styles.memberCount}>{group._count?.members ?? 0} участников</span>
              </div>
              {group.description && <p className={styles.cardDesc}>{group.description}</p>}
              {group.creator && (
                <span className={styles.cardCreator}>Создатель: {group.creator.firstName} {group.creator.lastName}</span>
              )}
              {isTeacherOrAdmin && (
                <button onClick={(e) => { e.stopPropagation(); handleDelete(group.id); }} className={styles.deleteBtn}>Удалить</button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.empty}>
          <h3>{isTeacherOrAdmin ? 'У вас пока нет групп' : 'Вы не состоите ни в одной группе'}</h3>
          <p>{isTeacherOrAdmin ? 'Создайте первую группу, чтобы начать организовывать студентов' : 'Преподаватель может добавить вас в группу'}</p>
        </div>
      )}
    </div>
  );
};

export default GroupsPage;
