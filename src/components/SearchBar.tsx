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

const SearchBar = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);

  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const performSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    setLoading(true);
    try {
      const res = await searchApi.search(q);
      setResults(res.data.results);
      setIsOpen(true);
    } catch {
      setResults([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    debounceRef.current = setTimeout(() => performSearch(query), 280);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, performSearch]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        const portalDropdown = document.getElementById('search-dropdown-portal');
        if (portalDropdown && portalDropdown.contains(e.target as Node)) return;
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setDropdownPos({
        top: rect.bottom + 8,
        left: rect.left,
        width: Math.max(rect.width, 420),
      });
    }
  }, [isOpen, query]);

  const handleSelect = (result: SearchResult) => {
    setIsOpen(false);
    setQuery('');
    navigate(result.url);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (!isOpen || results.length === 0) return;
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
      regex.test(part) ? <mark key={i} className={styles.highlight}>{part}</mark> : part,
    );
  };

  return (
    <div className={styles.searchContainer} ref={containerRef}>
      <div className={`${styles.inputWrapper} ${focused ? styles.inputFocused : ''}`}>
        <svg className={styles.searchIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
        </svg>
        <input
          ref={inputRef}
          className={styles.searchInput}
          type="text"
          placeholder="Поиск по курсам, урокам, тестам..."
          value={query}
          onChange={(e) => { setQuery(e.target.value); setActiveIdx(-1); }}
          onFocus={() => { setFocused(true); if (results.length > 0) setIsOpen(true); }}
          onBlur={() => setFocused(false)}
          onKeyDown={handleKeyDown}
        />
        {loading && <div className={styles.spinner} />}
        {query && !loading && (
          <button className={styles.clearBtn} onClick={() => { setQuery(''); setResults([]); setIsOpen(false); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        )}
      </div>

      {isOpen && dropdownPos && createPortal(
        <div
          id="search-dropdown-portal"
          className={styles.dropdown}
          style={{ position: 'fixed', top: dropdownPos.top, left: dropdownPos.left, width: dropdownPos.width }}
        >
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

          <div className={styles.dropdownFooter}>
            <span>⌨ Навигация:</span>
            <kbd>↑↓</kbd> выбор
            <kbd>Enter</kbd> перейти
            <kbd>Esc</kbd> закрыть
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default SearchBar;
