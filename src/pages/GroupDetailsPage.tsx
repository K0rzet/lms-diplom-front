import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, type Group } from '../types';
import { groupsApi } from '../api/client';
import styles from './GroupDetailsPage.module.css';

const GroupDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [group, setGroup] = useState<Group | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [removeLoading, setRemoveLoading] = useState('');

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const isCreator = group?.creator?.id === user?.id;
  const isAdmin = user?.role === UserRole.ADMIN;
  const canManage = isCreator || isAdmin;

  const fetchGroup = useCallback(async () => {
    if (!id) return;
    try {
      const r = await groupsApi.getById(id);
      setGroup(r.data);
      setEditName(r.data.name);
      setEditDesc(r.data.description || '');
    } catch {
      setError('Группа не найдена');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchGroup(); }, [fetchGroup]);

  const handleAddMember = async () => {
    if (!id || !email.trim()) return;
    setAddLoading(true);
    try {
      await groupsApi.addMember(id, email);
      setEmail('');
      await fetchGroup();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка добавления');
    } finally {
      setAddLoading(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!id || !confirm('Удалить участника из группы?')) return;
    setRemoveLoading(userId);
    try {
      await groupsApi.removeMember(id, userId);
      await fetchGroup();
    } catch {
      setError('Ошибка удаления');
    } finally {
      setRemoveLoading('');
    }
  };

  const handleSave = async () => {
    if (!id || !editName.trim()) return;
    try {
      await groupsApi.update(id, { name: editName, description: editDesc });
      setEditing(false);
      await fetchGroup();
    } catch {
      setError('Ошибка сохранения');
    }
  };

  if (isLoading) {
    return <div className={styles.loading}><div className={styles.spinner} /><p>Загрузка...</p></div>;
  }

  if (!group) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <p>{error || 'Группа не найдена'}</p>
          <button onClick={() => navigate('/groups')} className={styles.backBtn}>К группам</button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {error && <div className={styles.errorBanner}>{error}<button onClick={() => setError('')}>x</button></div>}

      <button onClick={() => navigate('/groups')} className={styles.backLink}>← Все группы</button>

      <div className={styles.header}>
        {editing && canManage ? (
          <div className={styles.editForm}>
            <input value={editName} onChange={e => setEditName(e.target.value)} className={styles.input} placeholder="Название" />
            <textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} className={styles.textarea} placeholder="Описание" rows={2} />
            <div className={styles.editActions}>
              <button onClick={handleSave} className={styles.saveBtn}>Сохранить</button>
              <button onClick={() => setEditing(false)} className={styles.cancelBtn}>Отмена</button>
            </div>
          </div>
        ) : (
          <>
            <h1 className={styles.title}>{group.name}</h1>
            {group.description && <p className={styles.description}>{group.description}</p>}
            {group.creator && <span className={styles.creator}>Создатель: {group.creator.firstName} {group.creator.lastName}</span>}
            {canManage && (
              <button onClick={() => setEditing(true)} className={styles.editBtn}>Редактировать</button>
            )}
          </>
        )}
      </div>

      <div className={styles.membersSection}>
        <div className={styles.membersHeader}>
          <h2 className={styles.membersTitle}>Участники ({group.members?.length || 0})</h2>
        </div>

        {canManage && (
          <div className={styles.addForm}>
            <input value={email} onChange={e => setEmail(e.target.value)} className={styles.input} placeholder="Email участника" />
            <button onClick={handleAddMember} disabled={!email.trim() || addLoading} className={styles.saveBtn}>
              {addLoading ? 'Добавление...' : 'Добавить'}
            </button>
          </div>
        )}

        {group.members && group.members.length > 0 ? (
          <div className={styles.membersList}>
            {group.members.map(m => (
              <div key={m.id} className={styles.memberItem}>
                <div className={styles.memberInfo}>
                  <span className={styles.memberAvatar}>{m.user.firstName[0]}{m.user.lastName[0]}</span>
                  <div>
                    <span className={styles.memberName}>{m.user.firstName} {m.user.lastName}</span>
                    <span className={styles.memberEmail}>{m.user.email}</span>
                  </div>
                  <span className={`${styles.roleBadge} ${styles[`role_${m.user.role}`]}`}>
                    {m.user.role === 'STUDENT' ? 'Студент' : m.user.role === 'TEACHER' ? 'Преподаватель' : 'Админ'}
                  </span>
                </div>
                {canManage && (
                  <button onClick={() => handleRemoveMember(m.user.id)} disabled={removeLoading === m.user.id} className={styles.removeBtn}>Удалить</button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className={styles.emptyMembers}>Участников пока нет</p>
        )}
      </div>
    </div>
  );
};

export default GroupDetailsPage;
