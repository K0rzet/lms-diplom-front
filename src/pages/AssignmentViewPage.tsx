import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, AssignmentResponseType, SubmissionStatus } from '../types';
import type { Assignment, AssignmentSubmission } from '../types';
import { assignmentsApi } from '../api/client';
import styles from './AssignmentViewPage.module.css';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function statusLabel(s: SubmissionStatus): string {
  if (s === SubmissionStatus.GRADED) return 'Оценено';
  if (s === SubmissionStatus.AI_GRADED) return 'AI-оценка';
  return 'На проверке';
}

const AssignmentViewPage: React.FC = () => {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [answerText, setAnswerText] = useState('');
  const [answerFiles, setAnswerFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const [gradingId, setGradingId] = useState<string | null>(null);
  const [gradeValue, setGradeValue] = useState('');
  const [feedbackValue, setFeedbackValue] = useState('');
  const [isGrading, setIsGrading] = useState(false);

  const isStudent = user?.role === UserRole.STUDENT;
  const isTeacher = user?.role === UserRole.TEACHER;
  const isAdmin = user?.role === UserRole.ADMIN;
  const canManage = isTeacher || isAdmin;

  const fetchData = useCallback(async () => {
    if (!assignmentId) return;
    try {
      const res = await assignmentsApi.getById(assignmentId);
      setAssignment(res.data);
      if (res.data.module?.course?.creatorId === user?.id || isAdmin) {
        try {
          const subRes = await assignmentsApi.getSubmissions(assignmentId);
          setSubmissions(subRes.data);
        } catch { /* no access */ }
      }
    } catch {
      setError('Задание не найдено');
    } finally {
      setIsLoading(false);
    }
  }, [assignmentId, user?.id, isAdmin]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) setAnswerFiles(prev => [...prev, ...Array.from(files)]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveFile = (idx: number) => {
    setAnswerFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async () => {
    if (!assignmentId || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const fd = new FormData();
      if (answerText.trim()) fd.append('text', answerText.trim());
      answerFiles.forEach(f => fd.append('files', f));
      await assignmentsApi.submit(assignmentId, fd);
      setSubmitSuccess(true);
      await fetchData();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Ошибка отправки');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAIGrade = async (submissionId: string) => {
    setIsGrading(true);
    try {
      await assignmentsApi.aiGrade(submissionId);
      await fetchData();
    } catch { setError('Ошибка AI-оценки'); }
    finally { setIsGrading(false); }
  };

  const handleGrade = async (submissionId: string) => {
    if (!gradeValue) return;
    setIsGrading(true);
    try {
      await assignmentsApi.grade(submissionId, { grade: Number(gradeValue), feedback: feedbackValue || undefined });
      setGradingId(null); setGradeValue(''); setFeedbackValue('');
      await fetchData();
    } catch { setError('Ошибка оценки'); }
    finally { setIsGrading(false); }
  };

  if (isLoading) return <div className={styles.loading}><div className={styles.spinner} /><p>Загрузка задания...</p></div>;
  if (error && !assignment) return (
    <div className={styles.container}><div className={styles.errorCard}><h2>Ошибка</h2><p>{error}</p>
      <button onClick={() => navigate(-1)} className={styles.backBtn}>Назад</button></div></div>
  );
  if (!assignment) return null;

  const mySubmission = assignment.submission;
  const courseId = assignment.module?.course?.id;
  const hasSubmitted = !!mySubmission || submitSuccess;

  return (
    <div className={styles.container}>
      {error && <div className={styles.errorBanner}>{error}<button onClick={() => setError('')}>x</button></div>}

      <div className={styles.breadcrumb}>
        <Link to="/courses" className={styles.breadcrumbLink}>Курсы</Link>
        <span className={styles.breadcrumbSep}>/</span>
        {courseId && <Link to={`/courses/${courseId}`} className={styles.breadcrumbLink}>{assignment.module?.course?.title}</Link>}
        <span className={styles.breadcrumbSep}>/</span>
        <span className={styles.breadcrumbCurrent}>{assignment.title}</span>
      </div>

      <div className={styles.mainCard}>
        <div className={styles.headerRow}>
          <div className={styles.headerLeft}>
            <span className={styles.assignmentBadge}>Задание</span>
            <h1 className={styles.title}>{assignment.title}</h1>
          </div>
          <span className={styles.typeBadge}>
            {assignment.responseType === AssignmentResponseType.TEXT_WITH_FILE ? 'Текст + файл' : 'Только файл'}
          </span>
        </div>

        {assignment.description && (
          <div className={styles.description}>{assignment.description}</div>
        )}

        {/* Student: submit form */}
        {isStudent && !hasSubmitted && (
          <div className={styles.submitSection}>
            <h2 className={styles.sectionTitle}>Ваш ответ</h2>

            {assignment.responseType === AssignmentResponseType.TEXT_WITH_FILE && (
              <textarea
                value={answerText}
                onChange={e => setAnswerText(e.target.value)}
                className={styles.answerTextarea}
                placeholder="Введите ваш ответ..."
                rows={8}
              />
            )}

            <div className={styles.fileUploadArea}>
              <label className={styles.fileUploadBtn}>
                + Прикрепить файл
                <input ref={fileInputRef} type="file" multiple onChange={handleFileAdd} style={{ display: 'none' }} />
              </label>
              {answerFiles.length > 0 && (
                <div className={styles.fileList}>
                  {answerFiles.map((f, i) => (
                    <div key={i} className={styles.fileChip}>
                      <span>{f.name}</span>
                      <span className={styles.fileChipSize}>{formatFileSize(f.size)}</span>
                      <button onClick={() => handleRemoveFile(i)} className={styles.fileChipRemove}>x</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleSubmit}
              disabled={isSubmitting || (assignment.responseType === AssignmentResponseType.FILE_ONLY && answerFiles.length === 0) || (assignment.responseType === AssignmentResponseType.TEXT_WITH_FILE && !answerText.trim() && answerFiles.length === 0)}
              className={styles.submitBtn}
            >
              {isSubmitting ? 'Отправка...' : 'Отправить ответ'}
            </button>
          </div>
        )}

        {/* Student: already submitted */}
        {isStudent && hasSubmitted && (
          <div className={styles.submittedSection}>
            <h2 className={styles.sectionTitle}>Ваш ответ отправлен</h2>
            {mySubmission && (
              <div className={styles.mySubmission}>
                <div className={styles.submissionStatusRow}>
                  <span className={`${styles.statusBadge} ${styles[`status_${mySubmission.status}`]}`}>
                    {statusLabel(mySubmission.status as SubmissionStatus)}
                  </span>
                  {mySubmission.grade != null && (
                    <span className={styles.gradeBadge}>{mySubmission.grade} / 100</span>
                  )}
                  <span className={styles.submissionDate}>{formatDate(mySubmission.createdAt)}</span>
                </div>
                {mySubmission.text && <div className={styles.submissionText}>{mySubmission.text}</div>}
                {mySubmission.files && mySubmission.files.length > 0 && (
                  <div className={styles.submissionFiles}>
                    {mySubmission.files.map(f => (
                      <a key={f.id} href={f.url} download className={styles.submissionFileLink}>
                        {f.originalName} <span className={styles.fileChipSize}>({formatFileSize(f.size)})</span>
                      </a>
                    ))}
                  </div>
                )}
                {mySubmission.feedback && (
                  <div className={styles.feedbackBlock}>
                    <strong>Комментарий:</strong>
                    <p>{mySubmission.feedback}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Teacher: submissions list */}
        {canManage && submissions.length > 0 && (
          <div className={styles.submissionsSection}>
            <h2 className={styles.sectionTitle}>Ответы студентов ({submissions.length})</h2>
            <div className={styles.submissionsList}>
              {submissions.map(sub => (
                <div key={sub.id} className={styles.submissionCard}>
                  <div className={styles.submissionHeader}>
                    <span className={styles.studentName}>{sub.user?.lastName} {sub.user?.firstName}</span>
                    <span className={`${styles.statusBadge} ${styles[`status_${sub.status}`]}`}>
                      {statusLabel(sub.status as SubmissionStatus)}
                    </span>
                    {sub.grade != null && <span className={styles.gradeBadge}>{sub.grade} / 100</span>}
                    <span className={styles.submissionDate}>{formatDate(sub.createdAt)}</span>
                  </div>

                  {sub.text && <div className={styles.submissionText}>{sub.text}</div>}

                  {sub.files && sub.files.length > 0 && (
                    <div className={styles.submissionFiles}>
                      {sub.files.map(f => (
                        <a key={f.id} href={f.url} download className={styles.submissionFileLink}>
                          {f.originalName} ({formatFileSize(f.size)})
                        </a>
                      ))}
                    </div>
                  )}

                  {sub.feedback && <div className={styles.feedbackBlock}><strong>Отзыв:</strong><p>{sub.feedback}</p></div>}

                  <div className={styles.gradeActions}>
                    <button onClick={() => handleAIGrade(sub.id)} disabled={isGrading} className={styles.aiGradeBtn}>
                      AI-оценка
                    </button>
                    {gradingId === sub.id ? (
                      <div className={styles.gradeForm}>
                        <input type="number" min="0" max="100" value={gradeValue} onChange={e => setGradeValue(e.target.value)} placeholder="Балл (0-100)" className={styles.gradeInput} />
                        <textarea value={feedbackValue} onChange={e => setFeedbackValue(e.target.value)} placeholder="Комментарий..." rows={2} className={styles.gradeTextarea} />
                        <div className={styles.gradeFormActions}>
                          <button onClick={() => handleGrade(sub.id)} disabled={!gradeValue || isGrading} className={styles.saveGradeBtn}>Оценить</button>
                          <button onClick={() => setGradingId(null)} className={styles.cancelGradeBtn}>Отмена</button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => { setGradingId(sub.id); setGradeValue(sub.grade?.toString() || ''); setFeedbackValue(sub.feedback || ''); }} className={styles.manualGradeBtn}>
                        Оценить вручную
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {canManage && submissions.length === 0 && (
          <div className={styles.noSubmissions}>
            <p>Пока нет ответов студентов.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AssignmentViewPage;
