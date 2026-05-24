import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { searchApi } from '../api/client';
import styles from './SearchBar.module.css';

interface SearchResult {
  id: string;
  type: 'course' | 'module' | 'lesson' | 'test';
  title: string;
  snippet: string;
  breadcrumb: string;
  url: string;
  rank: number;
}

const TYPE_META: Record<string, { icon: string; label: string }> = {
  course: { icon: '📚', label: 'Курс' },
  module: { icon: '📦', label: 'Модуль' },
  lesson: { icon: '📄', label: 'Урок' },
  test: { icon: '✅', label: 'Тест' },
};

interface SearchBarProps {
  compact?: boolean;
}

const SearchBar = ({ compact = false }: SearchBarProps) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);

  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const performSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await searchApi.search(q);
      setResults(res.data.results);
    } catch {
      setResults([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isModalOpen) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    debounceRef.current = setTimeout(() => performSearch(query), 280);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [isModalOpen, query, performSearch]);

  useEffect(() => {
    if (!isModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 50);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [isModalOpen]);

  const openModal = () => {
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setActiveIdx(-1);
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setActiveIdx(-1);
    setLoading(false);
    inputRef.current?.focus();
  };

  const handleOverlayMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      closeModal();
    }
  };

  const handleSelect = (result: SearchResult) => {
    closeModal();
    setQuery('');
    setResults([]);
    navigate(result.url);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      closeModal();
      return;
    }
    if (results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((p) => (p < results.length - 1 ? p + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((p) => (p > 0 ? p - 1 : results.length - 1));
    } else if (e.key === 'Enter' && activeIdx >= 0) {
      e.preventDefault();
      handleSelect(results[activeIdx]);
    }
  };

  const highlightMatch = (text: string) => {
    if (!query.trim()) return text;
    const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      i % 2 === 1 ? <mark key={i} className={styles.highlight}>{part}</mark> : part,
    );
  };

  return (
    <div className={`${styles.searchContainer} ${compact ? styles.searchContainerCompact : ''}`}>
      <button
        type="button"
        className={`${styles.searchTrigger} ${compact ? styles.searchTriggerCompact : ''}`}
        onClick={openModal}
        title="Поиск"
        aria-label="Открыть поиск"
      >
        <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
        </svg>
        {!compact && (
          <span className={styles.searchTriggerText}>Поиск по курсам, урокам, тестам...</span>
        )}
      </button>

      {isModalOpen && createPortal(
        <div
          className={styles.modalOverlay}
          onMouseDown={handleOverlayMouseDown}
        >
          <div className={styles.modal} role="dialog" aria-modal="true" aria-label="Поиск по платформе">
            <div className={styles.modalHeader}>
              <div>
                <h2 className={styles.modalTitle}>Поиск</h2>
                <p className={styles.modalSubtitle}>Курсы, модули, уроки и тесты</p>
              </div>
              <button type="button" className={styles.closeBtn} onClick={closeModal} aria-label="Закрыть поиск">
                ✕
              </button>
            </div>

            <div className={styles.modalInputWrapper}>
              <svg className={styles.modalSearchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
              </svg>
              <input
                ref={inputRef}
                className={styles.modalInput}
                type="text"
                placeholder="Введите запрос"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setActiveIdx(-1); }}
                onKeyDown={handleKeyDown}
              />
              {loading && <div className={styles.spinner} />}
              {query && !loading && (
                <button type="button" className={styles.clearBtn} onClick={clearSearch} aria-label="Очистить поиск">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
                </button>
              )}
            </div>

            <div className={styles.modalBody}>
              {query.trim().length < 2 && (
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}>🔍</span>
                  <p>Начните вводить запрос</p>
                  <span className={styles.emptyHint}>Минимум 2 символа</span>
                </div>
              )}

              {results.length === 0 && !loading && query.trim().length >= 2 && (
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}>🔍</span>
                  <p>Ничего не найдено по запросу «{query}»</p>
                  <span className={styles.emptyHint}>Попробуйте изменить запрос или проверить раскладку</span>
                </div>
              )}

              {results.length > 0 && (
                <>
                  <div className={styles.resultsHeader}>
                    Найдено {results.length} результатов
                  </div>
                  <div className={styles.resultsList}>
                    {results.map((r, idx) => {
                      const meta = TYPE_META[r.type];
                      return (
                        <button
                          key={`${r.type}-${r.id}`}
                          className={`${styles.resultItem} ${idx === activeIdx ? styles.resultActive : ''}`}
                          onClick={() => handleSelect(r)}
                          onMouseEnter={() => setActiveIdx(idx)}
                        >
                          <span className={styles.resultIcon}>{meta.icon}</span>
                          <div className={styles.resultContent}>
                            <div className={styles.resultTitleRow}>
                              <span className={styles.resultTitle}>{highlightMatch(r.title)}</span>
                              <span className={styles.resultType}>{meta.label}</span>
                            </div>
                            {r.snippet && (
                              <p className={styles.resultSnippet}>{highlightMatch(r.snippet)}</p>
                            )}
                            <span className={styles.resultBreadcrumb}>{r.breadcrumb}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className={styles.modalFooter}>
              <span>Навигация:</span>
              <kbd>↑↓</kbd> выбор
              <kbd>Enter</kbd> перейти
              <kbd>Esc</kbd> закрыть
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};

export default SearchBar;
