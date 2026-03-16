import React, { useState } from 'react';
import EmbedTest from '../components/EmbedTest';
import { TestAttempt } from '../types';
import styles from './EmbedDemoPage.module.css';

const EmbedDemoPage: React.FC = () => {
  const [testId, setTestId] = useState('test-id-here');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [width, setWidth] = useState('100%');
  const [height, setHeight] = useState('600px');
  const [completedResult, setCompletedResult] = useState<TestAttempt | null>(null);

  const handleTestComplete = (result: TestAttempt) => {
    setCompletedResult(result);
    console.log('Test completed:', result);
  };

  const embedCode = `
<!-- HTML код для встраивания теста -->
<div id="edumind-test-container"></div>

<script>
  // Загрузка компонента теста
  const script = document.createElement('script');
  script.src = 'https://your-domain.com/embed.js';
  script.onload = function() {
    EduMindEmbed.init({
      containerId: 'edumind-test-container',
      testId: '${testId}',
      theme: '${theme}',
      width: '${width}',
      height: '${height}',
      onComplete: function(result) {
        console.log('Test completed:', result);
        // Ваша логика обработки результата
      }
    });
  };
  document.head.appendChild(script);
</script>
  `.trim();

  const reactCode = `
import { EduMindTest } from '@edumind/embed-react';

function MyComponent() {
  const handleTestComplete = (result) => {
    console.log('Test completed:', result);
  };

  return (
    <EduMindTest
      testId="${testId}"
      theme="${theme}"
      width="${width}"
      height="${height}"
      onComplete={handleTestComplete}
    />
  );
}
  `.trim();

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Демонстрация встраивания тестов</h1>
        <p className={styles.subtitle}>
          EduMind Assistant позволяет легко интегрировать тесты в любые веб-сайты
        </p>
      </div>

      <div className={styles.content}>
        <div className={styles.settings}>
          <h2 className={styles.sectionTitle}>Настройки встраивания</h2>
          
          <div className={styles.settingsGrid}>
            <div className={styles.setting}>
              <label className={styles.label}>ID теста:</label>
              <input
                type="text"
                value={testId}
                onChange={(e) => setTestId(e.target.value)}
                className={styles.input}
                placeholder="Введите ID теста"
              />
            </div>

            <div className={styles.setting}>
              <label className={styles.label}>Тема:</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}
                className={styles.select}
              >
                <option value="light">Светлая</option>
                <option value="dark">Темная</option>
              </select>
            </div>

            <div className={styles.setting}>
              <label className={styles.label}>Ширина:</label>
              <input
                type="text"
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                className={styles.input}
                placeholder="100% или 800px"
              />
            </div>

            <div className={styles.setting}>
              <label className={styles.label}>Высота:</label>
              <input
                type="text"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                className={styles.input}
                placeholder="600px"
              />
            </div>
          </div>
        </div>

        <div className={styles.preview}>
          <h2 className={styles.sectionTitle}>Предварительный просмотр</h2>
          <div className={styles.previewContainer}>
            <EmbedTest
              testId={testId}
              theme={theme}
              width={width}
              height={height}
              onComplete={handleTestComplete}
            />
          </div>
        </div>

        {completedResult && (
          <div className={styles.results}>
            <h2 className={styles.sectionTitle}>Результат теста</h2>
            <div className={styles.resultCard}>
              <div className={styles.score}>
                <span className={styles.scoreValue}>
                  {completedResult.score?.toFixed(1)}%
                </span>
                <span className={styles.scoreLabel}>Правильных ответов</span>
              </div>
              <p className={styles.resultText}>
                Тест завершен! Результат: {completedResult.completed ? 'Завершен' : 'Не завершен'}
              </p>
            </div>
          </div>
        )}

        <div className={styles.codeExamples}>
          <h2 className={styles.sectionTitle}>Код для встраивания</h2>
          
          <div className={styles.codeTabs}>
            <button className={styles.tabButton}>HTML + JavaScript</button>
            <button className={styles.tabButton}>React</button>
          </div>

          <div className={styles.codeBlock}>
            <div className={styles.codeHeader}>
              <span>HTML + JavaScript</span>
              <button 
                className={styles.copyButton}
                onClick={() => navigator.clipboard.writeText(embedCode)}
              >
                Копировать
              </button>
            </div>
            <pre className={styles.code}>
              <code>{embedCode}</code>
            </pre>
          </div>

          <div className={styles.codeBlock}>
            <div className={styles.codeHeader}>
              <span>React Component</span>
              <button 
                className={styles.copyButton}
                onClick={() => navigator.clipboard.writeText(reactCode)}
              >
                Копировать
              </button>
            </div>
            <pre className={styles.code}>
              <code>{reactCode}</code>
            </pre>
          </div>
        </div>

        <div className={styles.features}>
          <h2 className={styles.sectionTitle}>Возможности интеграции</h2>
          <div className={styles.featuresGrid}>
            <div className={styles.feature}>
              <h3>Простое встраивание</h3>
              <p>Всего несколько строк кода для интеграции тестов в любой сайт</p>
            </div>
            <div className={styles.feature}>
              <h3>Адаптивный дизайн</h3>
              <p>Автоматическая адаптация под размеры экрана и устройство</p>
            </div>
            <div className={styles.feature}>
              <h3>Настраиваемые темы</h3>
              <p>Светлая и темная темы для соответствия дизайну вашего сайта</p>
            </div>
            <div className={styles.feature}>
              <h3>Обратные вызовы</h3>
              <p>Получайте результаты тестов в реальном времени</p>
            </div>
            <div className={styles.feature}>
              <h3>Безопасность</h3>
              <p>API ключи и защита от несанкционированного доступа</p>
            </div>
            <div className={styles.feature}>
              <h3>Аналитика</h3>
              <p>Детальная статистика прохождения тестов</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmbedDemoPage;