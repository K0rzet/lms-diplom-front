import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole, TestType, TestAccess } from '../types';
import type { Test } from '../types';
import { testsApi, aiApi } from '../api/client';
import { functionalStorage } from '../utils/privacyStorage';
import { makeMyTestsTrail, saveNavigationTrail } from '../utils/navigationTrail';
import styles from './MyTestsPage.module.css';

const TYPE_LABELS: Record<string, string> = {
  TEST: 'Тест',
  SURVEY: 'Опрос',
};

const ACCESS_LABELS: Record<string, string> = {
  AUTH_LINK: 'По записи',
  PUBLIC: 'Публичный',
  ENROLLED: 'Записанные на курс',
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Черновик',
  PUBLISHED: 'Опубликован',
};

const MyTestsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const aiDraftKey = 'my-tests-ai-create-draft-v1';
  const [tests, setTests] = useState<Test[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    type: TestType.TEST as string,
    access: TestAccess.AUTH_LINK as string,
    maxAttempts: '',
    isEmbeddable: false,
  });
  const [isCreating, setIsCreating] = useState(false);
  const [filter, setFilter] = useState<'all' | 'standalone' | 'lesson'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'TEST' | 'SURVEY'>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // AI states
  const [aiTitleSuggestions, setAiTitleSuggestions] = useState<string[]>([]);
  const [aiTitleLoading, setAiTitleLoading] = useState(false);
  const [aiDescSuggestions, setAiDescSuggestions] = useState<string[]>([]);
  const [aiDescLoading, setAiDescLoading] = useState(false);

  const isTeacher = user?.role === UserRole.TEACHER || user?.role === UserRole.ADMIN;

  const writeAiDraft = (patch: Record<string, unknown>) => {
    try {
      const raw = functionalStorage.getItem(aiDraftKey);
      const prev = raw ? JSON.parse(raw) : {};
      functionalStorage.setItem(aiDraftKey, JSON.stringify({ ...prev, ...patch, updatedAt: Date.now() }));
    } catch { /* ignore draft storage errors */ }
  };

  const fetchTests = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await testsApi.getMyTests();
      setTests(res.data);
    } catch {
      setError('Не удалось загрузить тесты');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchTests(); }, [fetchTests]);

  useEffect(() => {
    try {
      const raw = functionalStorage.getItem(aiDraftKey);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft.createForm) setCreateForm(prev => ({ ...prev, ...draft.createForm }));
      setAiTitleSuggestions(Array.isArray(draft.aiTitleSuggestions) ? draft.aiTitleSuggestions : []);
      setAiDescSuggestions(Array.isArray(draft.aiDescSuggestions) ? draft.aiDescSuggestions : []);
      setAiTitleLoading(Boolean(draft.aiTitleLoading));
      setAiDescLoading(Boolean(draft.aiDescLoading));
      if (
        draft.showCreateModal ||
        draft.aiTitleLoading ||
        draft.aiDescLoading ||
        draft.aiTitleSuggestions?.length > 0 ||
        draft.aiDescSuggestions?.length > 0
      ) {
        setShowCreateModal(true);
      }
    } catch { /* ignore invalid draft */ }
  }, [aiDraftKey]);

  const handleCreate = async () => {
    if (!createForm.title.trim()) return;
    setIsCreating(true);
    try {
      const res = await testsApi.createStandalone({
        title: createForm.title,
        description: createForm.description || undefined,
        type: createForm.type,
        access: createForm.access,
        maxAttempts: createForm.maxAttempts ? Number(createForm.maxAttempts) : undefined,
        isEmbeddable: createForm.isEmbeddable,
      });
      setShowCreateModal(false);
      setCreateForm({ title: '', description: '', type: TestType.TEST, access: TestAccess.AUTH_LINK, maxAttempts: '', isEmbeddable: false });
      setAiTitleSuggestions([]);
      setAiDescSuggestions([]);
      functionalStorage.removeItem(aiDraftKey);
      const questionsPath = `/tests/${res.data.id}/questions`;
      const trail = makeMyTestsTrail();
      saveNavigationTrail(questionsPath, trail);
      navigate(questionsPath, { state: trail });
    } catch {
      setError('Ошибка при создании');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить тест? Все данные будут потеряны.')) return;
    setDeletingId(id);
    try {
      await testsApi.delete(id);
      setTests(prev => prev.filter(t => t.id !== id));
    } catch {
      setError('Ошибка при удалении');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSuggestTitle = async () => {
    if (!createForm.title.trim()) return;
    setAiTitleLoading(true);
    writeAiDraft({
      showCreateModal: true,
      aiTitleLoading: true,
      aiTitleSuggestions: [],
      createForm,
    });
    try {
      const res = await aiApi.suggestTitles(createForm.title);
      const suggestions = res.data.titles || [];
      setAiTitleSuggestions(suggestions);
      writeAiDraft({
        showCreateModal: true,
        aiTitleLoading: false,
        aiTitleSuggestions: suggestions,
        createForm,
      });
    } catch {
      writeAiDraft({
        showCreateModal: true,
        aiTitleLoading: false,
        aiTitleSuggestions: [],
        createForm,
      });
    }
    setAiTitleLoading(false);
  };

  const handleSuggestDesc = async () => {
    if (!createForm.title.trim()) return;
    setAiDescLoading(true);
    writeAiDraft({
      showCreateModal: true,
      aiDescLoading: true,
      aiDescSuggestions: [],
      createForm,
    });
    try {
      const res = await aiApi.suggestDescriptions(createForm.title, createForm.description || undefined);
      const suggestions = res.data.descriptions || [];
      setAiDescSuggestions(suggestions);
      writeAiDraft({
        showCreateModal: true,
        aiDescLoading: false,
        aiDescSuggestions: suggestions,
        createForm,
      });
    } catch {
      writeAiDraft({
        showCreateModal: true,
        aiDescLoading: false,
        aiDescSuggestions: [],
        createForm,
      });
    }
    setAiDescLoading(false);
  };

  const filteredTests = tests.filter(t => {
    if (filter === 'standalone' && t.lessonId) return false;
    if (filter === 'lesson' && !t.lessonId) return false;
    if (typeFilter !== 'all' && t.type !== typeFilter) return false;
    return true;
  });

  if (!isTeacher) {
    return (
      <div className={styles.container}>
        <div className={styles.error}>
          <h2>Доступ запрещён</h2>
          <p>Эта страница доступна только преподавателям.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Мои тесты и опросы</h1>
          <p className={styles.subtitle}>Управляйте всеми вашими тестами и опросами</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className={styles.createBtn}>
          + Создать тест / опрос
        </button>
      </div>

      <div className={styles.controls}>
        <div className={styles.filterRow}>
          <button className={`${styles.filterBtn} ${filter === 'all' ? styles.filterActive : ''}`}
            onClick={() => setFilter('all')}>Все</button>
          <button className={`${styles.filterBtn} ${filter === 'standalone' ? styles.filterActive : ''}`}
            onClick={() => setFilter('standalone')}>Независимые</button>
          <button className={`${styles.filterBtn} ${filter === 'lesson' ? styles.filterActive : ''}`}
            onClick={() => setFilter('lesson')}>Привязаны к уроку</button>
        </div>
        <div className={styles.filterRow}>
          <button className={`${styles.filterBtn} ${typeFilter === 'all' ? styles.filterActive : ''}`}
            onClick={() => setTypeFilter('all')}>Все типы</button>
          <button className={`${styles.filterBtn} ${typeFilter === 'TEST' ? styles.filterActive : ''}`}
            onClick={() => setTypeFilter('TEST')}>Тесты</button>
          <button className={`${styles.filterBtn} ${typeFilter === 'SURVEY' ? styles.filterActive : ''}`}
            onClick={() => setTypeFilter('SURVEY')}>Опросы</button>
        </div>
      </div>

      {error && <div className={styles.errorBanner}>{error}<button onClick={() => setError('')}>✕</button></div>}

      {isLoading ? (
        <div className={styles.loading}><div className={styles.spinner} /><p>Загрузка...</p></div>
      ) : filteredTests.length === 0 ? (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}>📋</div>
          <h3>Нет тестов</h3>
          <p>Создайте свой первый тест или опрос</p>
          <button onClick={() => setShowCreateModal(true)} className={styles.createBtn}>+ Создать</button>
        </div>
      ) : (
        <div className={styles.grid}>
          {filteredTests.map(test => (
            <div key={test.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardBadges}>
                  <span className={`${styles.badge} ${styles[`badge${test.type}`]}`}>
                    {TYPE_LABELS[test.type] || test.type}
                  </span>
                  <span className={`${styles.badge} ${styles[`badge${test.status}`]}`}>
                    {STATUS_LABELS[test.status] || test.status}
                  </span>
                  {test.isEmbeddable && (
                    <span className={`${styles.badge} ${styles.badgeEmbed}`}>Интеграция</span>
                  )}
                </div>
                {!test.lessonId && (
                  <span className={styles.accessLabel}>{ACCESS_LABELS[test.access] || test.access}</span>
                )}
              </div>
              <h3 className={styles.cardTitle}>{test.title}</h3>
              {test.description && <p className={styles.cardDesc}>{test.description}</p>}
              <div className={styles.cardMeta}>
                <span>{test._count?.questions ?? 0} вопросов</span>
                <span>{test._count?.attempts ?? 0} попыток</span>
                {test.lesson && (
                  <span className={styles.lessonLink}>
                    Урок: {test.lesson.title}
                  </span>
                )}
              </div>
              <div className={styles.cardActions}>
                <Link to={`/tests/${test.id}/questions`} state={makeMyTestsTrail()} className={styles.actionBtn}>
                  Вопросы
                </Link>
                <Link to={`/tests/${test.id}/statistics`} className={styles.actionBtn}>
                  Статистика
                </Link>
                {!test.lessonId && (
                  <Link to={`/tests/${test.id}/take`} className={styles.actionBtnSecondary}>
                    Пройти
                  </Link>
                )}
                <button onClick={() => handleDelete(test.id)} disabled={deletingId === test.id} className={styles.deleteBtn}>
                  {deletingId === test.id ? '...' : 'Удалить'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreateModal && (
        <div className={styles.modalOverlay} onClick={() => setShowCreateModal(false)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Создать тест / опрос</h2>
              <button onClick={() => setShowCreateModal(false)} className={styles.closeBtn}>✕</button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.field}>
                <label>Название *</label>
                <div className={styles.inputRow}>
                  <input type="text" value={createForm.title}
                    onChange={e => { setCreateForm(prev => ({...prev, title: e.target.value})); setAiTitleSuggestions([]); }}
                    placeholder="Введите название" className={styles.input} />
                  <button onClick={handleSuggestTitle}
                    disabled={aiTitleLoading || !createForm.title.trim()}
                    className={styles.aiBtn}>
                    {aiTitleLoading ? '...' : '✨ Улучшить'}
                  </button>
                </div>
                {aiTitleSuggestions.length > 0 && (
                  <div className={styles.aiSuggestions}>
                    {aiTitleSuggestions.map((s, i) => (
                      <button key={i} onClick={() => { setCreateForm(prev => ({...prev, title: s})); setAiTitleSuggestions([]); }}
                        className={styles.aiSuggestion}>{s}</button>
                    ))}
                  </div>
                )}
              </div>
              <div className={styles.field}>
                <label>Описание</label>
                <div className={styles.inputRow}>
                  <textarea value={createForm.description}
                    onChange={e => { setCreateForm(prev => ({...prev, description: e.target.value})); setAiDescSuggestions([]); }}
                    placeholder="Описание теста" className={styles.textarea} rows={3} />
                  <button onClick={handleSuggestDesc}
                    disabled={aiDescLoading || !createForm.title.trim()}
                    className={styles.aiBtn}>
                    {aiDescLoading ? '...' : '✨ Генерация'}
                  </button>
                </div>
                {aiDescSuggestions.length > 0 && (
                  <div className={styles.aiSuggestions}>
                    {aiDescSuggestions.map((s, i) => (
                      <button key={i} onClick={() => { setCreateForm(prev => ({...prev, description: s})); setAiDescSuggestions([]); }}
                        className={styles.aiSuggestion}>{s}</button>
                    ))}
                  </div>
                )}
              </div>
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label>Тип</label>
                  <select value={createForm.type} onChange={e => setCreateForm(prev => ({...prev, type: e.target.value}))} className={styles.select}>
                    <option value="TEST">Тест</option>
                    <option value="SURVEY">Опрос</option>
                  </select>
                </div>
                <div className={styles.field}>
                  <label>Доступ</label>
                  <select value={createForm.access} onChange={e => setCreateForm(prev => ({...prev, access: e.target.value}))} className={styles.select}>
                    <option value="AUTH_LINK">По записи</option>
                    <option value="PUBLIC">Публичный</option>
                  </select>
                </div>
              </div>
              <div className={styles.field}>
                <label>Макс. попыток</label>
                <input type="number" min="1" value={createForm.maxAttempts}
                  onChange={e => setCreateForm(prev => ({...prev, maxAttempts: e.target.value}))}
                  placeholder="Без ограничений" className={styles.input} />
              </div>
              <div className={styles.toggleField}>
                <label className={styles.toggleLabel}>
                  <span>Доступен для интеграции</span>
                  <div
                    className={`${styles.toggleSwitch} ${createForm.isEmbeddable ? styles.toggleOn : ''}`}
                    onClick={() => setCreateForm(prev => ({...prev, isEmbeddable: !prev.isEmbeddable}))}
                  >
                    <div className={styles.toggleKnob} />
                  </div>
                </label>
                <p className={styles.toggleHint}>Позволяет встраивать тест/опрос во внешние проекты</p>
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button onClick={() => setShowCreateModal(false)} className={styles.cancelBtn}>Отмена</button>
              <button onClick={handleCreate} disabled={isCreating || !createForm.title.trim()} className={styles.saveBtn}>
                {isCreating ? 'Создание...' : 'Создать'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyTestsPage;
