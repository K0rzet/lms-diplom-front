import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCookieConsent } from '../contexts/CookieConsentContext';
import styles from './CookieConsentBanner.module.css';

const CookieConsentBanner: React.FC = () => {
  const {
    preferences,
    isBannerVisible,
    isSettingsOpen,
    acceptAll,
    rejectAllCookies,
    saveSettings,
    openSettings,
    closeSettings,
  } = useCookieConsent();
  const [functional, setFunctional] = useState(preferences?.functional ?? false);

  useEffect(() => {
    setFunctional(preferences?.functional ?? false);
  }, [preferences, isSettingsOpen]);

  if (!isBannerVisible && !isSettingsOpen) return null;

  return (
    <>
      {isBannerVisible && (
        <section className={styles.banner} aria-label="Настройки cookie">
          <div className={styles.bannerText}>
            <strong>Cookie и локальное хранение</strong>
            <p>
              Платформа не записывает cookie для входа, аналитики или рекламы. Необязательные
              настройки сохраняются только после вашего выбора, а без согласия сервис продолжает работать.
            </p>
          </div>
          <div className={styles.bannerActions}>
            <button type="button" className={styles.secondaryBtn} onClick={openSettings}>
              Настроить
            </button>
            <button type="button" className={styles.secondaryBtn} onClick={rejectAllCookies}>
              Отклонить все cookie
            </button>
            <button type="button" className={styles.primaryBtn} onClick={acceptAll}>
              Принять функциональные
            </button>
          </div>
        </section>
      )}

      {isSettingsOpen && (
        <div className={styles.overlay} role="presentation">
          <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="cookie-settings-title">
            <div className={styles.modalHeader}>
              <div>
                <h2 id="cookie-settings-title">Настройки конфиденциальности</h2>
                <p>Все cookie по умолчанию отключены. Авторизация работает через сессионное хранилище вкладки.</p>
              </div>
              <button type="button" className={styles.closeBtn} onClick={closeSettings} aria-label="Закрыть">
                x
              </button>
            </div>

            <div className={styles.optionList}>
              <div className={`${styles.option} ${styles.optionInfo}`}>
                <span>
                  <strong>Работа без cookie</strong>
                  <small>Вход в аккаунт, безопасность запросов и защищённые разделы работают без записи cookie.</small>
                </span>
              </div>

              <label className={styles.option}>
                <input
                  type="checkbox"
                  checked={functional}
                  onChange={(event) => setFunctional(event.target.checked)}
                />
                <span>
                  <strong>Функциональное хранение</strong>
                  <small>Тема интерфейса и AI-черновики в localStorage. При отключении функции остаются доступными без автосохранения.</small>
                </span>
              </label>

              <label className={`${styles.option} ${styles.optionDisabled}`}>
                <input type="checkbox" checked={false} disabled />
                <span>
                  <strong>Аналитика</strong>
                  <small>Отключена в проекте. Счётчики и идентификаторы пользователей не подключаются.</small>
                </span>
              </label>

              <label className={`${styles.option} ${styles.optionDisabled}`}>
                <input type="checkbox" checked={false} disabled />
                <span>
                  <strong>Маркетинг</strong>
                  <small>Отключён в проекте. Рекламные пиксели и сторонние cookie не используются.</small>
                </span>
              </label>
            </div>

            <p className={styles.policyNote}>
              Подробности описаны в <Link to="/privacy">политике обработки персональных данных</Link>.
            </p>

            <div className={styles.modalActions}>
              <button type="button" className={styles.secondaryBtn} onClick={rejectAllCookies}>
                Отклонить все cookie
              </button>
              <button type="button" className={styles.primaryBtn} onClick={() => saveSettings(functional)}>
                Сохранить настройки
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
};

export default CookieConsentBanner;
