import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { coursesApi } from '../api/client';
import styles from './InvitationPage.module.css';

const InvitationPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const [invitation, setInvitation] = useState<{
    id: string;
    token: string;
    isUsed: boolean;
    isExpired: boolean;
    course: { id: string; title: string; description?: string; creator: { firstName: string; lastName: string } };
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState('');

  useEffect(() => {
    if (!token) return;
    const load = async () => {
      try {
        const r = await coursesApi.getInvitationInfo(token);
        setInvitation(r.data);
      } catch {
        setError('Приглашение не найдено или недействительно');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [token]);

  const handleAccept = async () => {
    if (!token) return;
    setActionLoading('accept');
    try {
      await coursesApi.acceptInvitation(token);
      navigate(`/courses/${invitation!.course.id}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка принятия приглашения');
    } finally {
      setActionLoading('');
    }
  };

  const handleDecline = async () => {
    if (!token) return;
    setActionLoading('decline');
    try {
      await coursesApi.declineInvitation(token);
      navigate('/courses');
    } catch {
      setError('Ошибка отклонения приглашения');
    } finally {
      setActionLoading('');
    }
  };

  if (isLoading) {
    return <div className={styles.container}><div className={styles.loading}><div className={styles.spinner} /><p>Загрузка приглашения...</p></div></div>;
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <div className={styles.errorIcon}>!</div>
          <h2 className={styles.title}>Ошибка</h2>
          <p className={styles.description}>{error}</p>
          <button onClick={() => navigate('/courses')} className={styles.secondaryBtn}>Перейти к курсам</button>
        </div>
      </div>
    );
  }

  if (!invitation) return null;

  if (invitation.isExpired) {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <div className={styles.expiredIcon}>!</div>
          <h2 className={styles.title}>Приглашение использовано</h2>
          <p className={styles.description}>Это приглашение уже было использовано и больше недействительно.</p>
          <button onClick={() => navigate('/courses')} className={styles.secondaryBtn}>Перейти к курсам</button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.inviteIcon}>✉</div>
        <h2 className={styles.title}>Приглашение на курс</h2>
        <div className={styles.courseInfo}>
          <h3 className={styles.courseName}>{invitation.course.title}</h3>
          {invitation.course.description && <p className={styles.courseDesc}>{invitation.course.description}</p>}
          <p className={styles.teacher}>Преподаватель: {invitation.course.creator.firstName} {invitation.course.creator.lastName}</p>
        </div>
        <div className={styles.actions}>
          <button onClick={handleAccept} disabled={actionLoading === 'accept'} className={styles.acceptBtn}>
            {actionLoading === 'accept' ? 'Принятие...' : 'Принять приглашение'}
          </button>
          <button onClick={handleDecline} disabled={actionLoading === 'decline'} className={styles.declineBtn}>
            {actionLoading === 'decline' ? 'Отклонение...' : 'Отклонить'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default InvitationPage;
