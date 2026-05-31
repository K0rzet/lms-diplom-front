import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useCookieConsent } from "../contexts/CookieConsentContext";
import { usePlatform } from "../contexts/PlatformContext";
import { type RegisterRequest, UserRole } from "../types";
import {
  PERSONAL_DATA_CONSENT_VERSION,
  PRIVACY_POLICY_VERSION,
} from "../config/privacy";
import { getApiErrorMessage } from "../utils/apiError";
import styles from "./RegisterPage.module.css";

const RegisterPage: React.FC = () => {
  const [formData, setFormData] = useState<
    Omit<
      RegisterRequest,
      | "personalDataConsent"
      | "personalDataConsentVersion"
      | "privacyPolicyVersion"
    >
  >({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    role: UserRole.STUDENT,
  });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [personalDataConsent, setPersonalDataConsent] = useState(false);
  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState(1);

  const { register } = useAuth();
  const { openSettings } = useCookieConsent();
  const { isMobileApp } = usePlatform();
  const navigate = useNavigate();

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError("");
  };

  const validateStep1 = () => {
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setError("Заполните все поля");
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.email.trim()) {
      setError("Введите email");
      return false;
    }
    if (formData.password.length < 6) {
      setError("Пароль должен содержать минимум 6 символов");
      return false;
    }
    if (formData.password !== confirmPassword) {
      setError("Пароли не совпадают");
      return false;
    }
    if (!personalDataConsent) {
      setError("Подтвердите согласие на обработку персональных данных");
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateStep2()) return;

    setError("");
    setIsLoading(true);

    try {
      await register({
        ...formData,
        personalDataConsent: true,
        personalDataConsentVersion: PERSONAL_DATA_CONSENT_VERSION,
        privacyPolicyVersion: PRIVACY_POLICY_VERSION,
      });
      navigate("/dashboard");
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Ошибка регистрации. Попробуйте снова."),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`${styles.container} ${isMobileApp ? styles.containerMobile : ""}`}
    >
      {/* Background */}
      <div className={styles.bgGradient}></div>
      <div className={styles.bgPattern}></div>

      {/* Left Side - Branding (hidden on mobile app) */}
      {!isMobileApp && (
        <div className={styles.brandingSide}>
          <div className={styles.brandingContent}>
            <div className={styles.logoLarge}>🚀</div>
            <h1 className={styles.brandTitle}>Присоединяйтесь!</h1>
            <p className={styles.brandSubtitle}>
              Станьте частью образовательного сообщества ФокусУма
            </p>

            <div className={styles.stats}>
              <div className={styles.stat}>
                <span className={styles.statValue}>1000+</span>
                <span className={styles.statLabel}>Студентов</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statValue}>50+</span>
                <span className={styles.statLabel}>Курсов</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statValue}>95%</span>
                <span className={styles.statLabel}>Успеваемость</span>
              </div>
            </div>

            <div className={styles.testimonial}>
              <p>"ФокусУма помог мне освоить программирование за 3 месяца!"</p>
              <div className={styles.testimonialAuthor}>
                <span className={styles.avatar}>👨‍💻</span>
                <div>
                  <strong>Алексей К.</strong>
                  <span>Студент</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Form */}
      <div className={styles.formSide}>
        <div className={styles.formCard}>
          {isMobileApp && <div className={styles.mobileLogo}>🚀</div>}
          <div className={styles.formHeader}>
            <h2 className={styles.formTitle}>Создать аккаунт</h2>
            <p className={styles.formSubtitle}>
              {step === 1 ? "Расскажите о себе" : "Данные для входа"}
            </p>
          </div>

          {/* Progress Steps */}
          <div className={styles.progressSteps}>
            <div
              className={`${styles.progressStep} ${step >= 1 ? styles.active : ""}`}
            >
              <span className={styles.stepNumber}>1</span>
              <span className={styles.stepLabel}>О вас</span>
            </div>
            <div className={styles.progressLine}></div>
            <div
              className={`${styles.progressStep} ${step >= 2 ? styles.active : ""}`}
            >
              <span className={styles.stepNumber}>2</span>
              <span className={styles.stepLabel}>Аккаунт</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            {error && (
              <div className={styles.error}>
                <span className={styles.errorIcon}>⚠️</span>
                {error}
              </div>
            )}

            {/* Step 1: Personal Info */}
            {step === 1 && (
              <div className={styles.stepContent}>
                <div className={styles.row}>
                  <div className={styles.field}>
                    <label htmlFor="firstName" className={styles.label}>
                      Имя
                    </label>
                    <div className={styles.inputWrapper}>
                      <span className={styles.inputIcon}>👤</span>
                      <input
                        type="text"
                        id="firstName"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleChange}
                        className={styles.input}
                        placeholder="Иван"
                        required
                      />
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="lastName" className={styles.label}>
                      Фамилия
                    </label>
                    <div className={styles.inputWrapper}>
                      <span className={styles.inputIcon}>👤</span>
                      <input
                        type="text"
                        id="lastName"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleChange}
                        className={styles.input}
                        placeholder="Петров"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Выберите роль</label>
                  <div className={styles.roleCards}>
                    <button
                      type="button"
                      className={`${styles.roleCard} ${formData.role === UserRole.STUDENT ? styles.active : ""}`}
                      onClick={() =>
                        setFormData({ ...formData, role: UserRole.STUDENT })
                      }
                    >
                      <span className={styles.roleIcon}>🎓</span>
                      <span className={styles.roleName}>Студент</span>
                      <span className={styles.roleDesc}>Изучаю курсы</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.roleCard} ${formData.role === UserRole.TEACHER ? styles.active : ""}`}
                      onClick={() =>
                        setFormData({ ...formData, role: UserRole.TEACHER })
                      }
                    >
                      <span className={styles.roleIcon}>👨‍🏫</span>
                      <span className={styles.roleName}>Преподаватель</span>
                      <span className={styles.roleDesc}>Создаю курсы</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNextStep}
                  className={styles.nextBtn}
                >
                  Продолжить →
                </button>
              </div>
            )}

            {/* Step 2: Account Info */}
            {step === 2 && (
              <div className={styles.stepContent}>
                <div className={styles.field}>
                  <label htmlFor="email" className={styles.label}>
                    Email
                  </label>
                  <div className={styles.inputWrapper}>
                    <span className={styles.inputIcon}>📧</span>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className={styles.input}
                      placeholder="your@email.com"
                      required
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="password" className={styles.label}>
                    Пароль
                  </label>
                  <div className={styles.inputWrapper}>
                    <span className={styles.inputIcon}>🔒</span>
                    <input
                      type={showPassword ? "text" : "password"}
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      className={styles.input}
                      placeholder="Минимум 6 символов"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={styles.togglePassword}
                    >
                      {showPassword ? "🙈" : "👁"}
                    </button>
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="confirmPassword" className={styles.label}>
                    Подтвердите пароль
                  </label>
                  <div className={styles.inputWrapper}>
                    <span className={styles.inputIcon}>🔐</span>
                    <input
                      type={showPassword ? "text" : "password"}
                      id="confirmPassword"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setError("");
                      }}
                      className={styles.input}
                      placeholder="Повторите пароль"
                      required
                    />
                  </div>
                </div>

                <div className={styles.terms}>
                  <div className={styles.privacyNotice}>
                    <strong>Согласие для регистрации</strong>
                    <span>
                      Cookie не нужны для входа. Для создания аккаунта
                      достаточно отметить согласие на обработку персональных
                      данных ниже.
                    </span>
                    <button type="button" onClick={openSettings}>
                      Настройки cookie
                    </button>
                  </div>
                  <label>
                    <input
                      type="checkbox"
                      required
                      checked={personalDataConsent}
                      onChange={(event) => {
                        setPersonalDataConsent(event.target.checked);
                        setError("");
                      }}
                      aria-required="true"
                    />
                    <span>
                      Я даю согласие на обработку персональных данных и принимаю{" "}
                      <Link to="/personal-data-consent">согласие 152-ФЗ</Link> и{" "}
                      <Link to="/privacy">
                        политику обработки персональных данных
                      </Link>
                    </span>
                  </label>
                </div>

                <div className={styles.buttonRow}>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className={styles.backBtn}
                  >
                    ← Назад
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className={styles.submitBtn}
                  >
                    {isLoading ? (
                      <>
                        <span className={styles.spinner}></span>
                        Создание...
                      </>
                    ) : (
                      "Создать аккаунт"
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className={styles.footer}>
            <p>
              Уже есть аккаунт?{" "}
              <Link to="/login" className={styles.link}>
                Войти
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
