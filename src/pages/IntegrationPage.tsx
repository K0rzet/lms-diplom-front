import { useState, useEffect, useCallback } from 'react';
import { embedApi, type AllowedDomain, type IntegrationKeyData, type EmbeddableMaterial } from '../api/client';
import styles from './IntegrationPage.module.css';

type Tab = 'docs' | 'domains' | 'keys' | 'generator';

interface ApiParam {
  name: string;
  type: string;
  required: boolean;
  description: string;
}

interface ApiEndpoint {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  summary: string;
  description: string;
  auth: string;
  requestParams?: ApiParam[];
  requestBody?: ApiParam[];
  responseFields: ApiParam[];
  example: { request: string; response: string };
}

const API_ENDPOINTS: ApiEndpoint[] = [
  {
    method: 'POST',
    path: '/embed/keys',
    summary: 'Создание API-ключа',
    description: 'Создаёт новый ключ интеграции для текущего пользователя. В ответе однократно возвращается secretKey — его необходимо сохранить, повторно получить нельзя.',
    auth: 'JWT (роль TEACHER / ADMIN)',
    requestBody: [
      { name: 'name', type: 'string', required: true, description: 'Название ключа (произвольное, для удобства идентификации)' },
      { name: 'allowAnonymous', type: 'boolean', required: false, description: 'Разрешить доступ без подписи. По умолчанию false' },
    ],
    responseFields: [
      { name: 'id', type: 'string', required: true, description: 'Уникальный идентификатор ключа' },
      { name: 'name', type: 'string', required: true, description: 'Название ключа' },
      { name: 'apiKey', type: 'string', required: true, description: 'Публичный API-ключ (используется в запросах)' },
      { name: 'secretKey', type: 'string', required: true, description: 'Секретный ключ (показывается ТОЛЬКО при создании)' },
      { name: 'isActive', type: 'boolean', required: true, description: 'Активен ли ключ' },
      { name: 'allowAnonymous', type: 'boolean', required: true, description: 'Разрешён ли анонимный доступ' },
      { name: 'createdAt', type: 'string (ISO 8601)', required: true, description: 'Дата создания' },
    ],
    example: {
      request: `POST /embed/keys
Content-Type: application/json
Authorization: Bearer <jwt_token>

{
  "name": "Мой корпоративный портал",
  "allowAnonymous": false
}`,
      response: `{
  "id": "clx1abc2d0001...",
  "name": "Мой корпоративный портал",
  "apiKey": "ek_a1b2c3d4e5f6...",
  "secretKey": "sk_x9y8z7w6v5u4...",
  "isActive": true,
  "allowAnonymous": false,
  "createdAt": "2026-03-22T12:00:00.000Z"
}`,
    },
  },
  {
    method: 'GET',
    path: '/embed/keys',
    summary: 'Список ключей',
    description: 'Возвращает все ключи интеграции текущего пользователя. Секретные ключи не включаются в ответ.',
    auth: 'JWT (роль TEACHER / ADMIN)',
    responseFields: [
      { name: 'id', type: 'string', required: true, description: 'Уникальный идентификатор ключа' },
      { name: 'name', type: 'string', required: true, description: 'Название ключа' },
      { name: 'apiKey', type: 'string', required: true, description: 'Публичный API-ключ' },
      { name: 'isActive', type: 'boolean', required: true, description: 'Активен ли ключ' },
      { name: 'allowAnonymous', type: 'boolean', required: true, description: 'Разрешён ли анонимный доступ' },
      { name: '_count.sessions', type: 'number', required: true, description: 'Количество embed-сессий для этого ключа' },
      { name: 'createdAt', type: 'string (ISO 8601)', required: true, description: 'Дата создания' },
    ],
    example: {
      request: `GET /embed/keys
Authorization: Bearer <jwt_token>`,
      response: `[
  {
    "id": "clx1abc2d0001...",
    "name": "Мой портал",
    "apiKey": "ek_a1b2c3d4e5f6...",
    "isActive": true,
    "allowAnonymous": false,
    "_count": { "sessions": 42 },
    "createdAt": "2026-03-22T12:00:00.000Z"
  }
]`,
    },
  },
  {
    method: 'PATCH',
    path: '/embed/keys/:id/toggle',
    summary: 'Включить / отключить ключ',
    description: 'Переключает состояние ключа (isActive). Отключённый ключ перестаёт принимать запросы, но сессии сохраняются.',
    auth: 'JWT (роль TEACHER / ADMIN)',
    requestParams: [
      { name: 'id', type: 'string', required: true, description: 'ID ключа интеграции' },
    ],
    responseFields: [
      { name: 'id', type: 'string', required: true, description: 'ID ключа' },
      { name: 'isActive', type: 'boolean', required: true, description: 'Новое состояние (инвертировано)' },
    ],
    example: {
      request: `PATCH /embed/keys/clx1abc2d0001.../toggle
Authorization: Bearer <jwt_token>`,
      response: `{
  "id": "clx1abc2d0001...",
  "name": "Мой портал",
  "apiKey": "ek_a1b2c3d4e5f6...",
  "isActive": false,
  "allowAnonymous": false,
  "createdAt": "2026-03-22T12:00:00.000Z"
}`,
    },
  },
  {
    method: 'DELETE',
    path: '/embed/keys/:id',
    summary: 'Удаление ключа',
    description: 'Полностью удаляет ключ и все связанные embed-сессии. Действие необратимо.',
    auth: 'JWT (роль TEACHER / ADMIN)',
    requestParams: [
      { name: 'id', type: 'string', required: true, description: 'ID ключа интеграции' },
    ],
    responseFields: [
      { name: 'id', type: 'string', required: true, description: 'ID удалённого ключа' },
    ],
    example: {
      request: `DELETE /embed/keys/clx1abc2d0001...
Authorization: Bearer <jwt_token>`,
      response: `{
  "id": "clx1abc2d0001...",
  "name": "Мой портал",
  "apiKey": "ek_a1b2c3d4e5f6..."
}`,
    },
  },
  {
    method: 'GET',
    path: '/embed/materials',
    summary: 'Доступные для встраивания материалы',
    description: 'Возвращает дерево курсов → модулей → уроков → тестов, доступных текущему пользователю для интеграции. Учитываются: флаг isEmbeddable курса, статус PUBLISHED и права (создатель / canIntegrate / fullAccess / ADMIN).',
    auth: 'JWT (роль TEACHER / ADMIN)',
    responseFields: [
      { name: 'id', type: 'string', required: true, description: 'ID курса' },
      { name: 'title', type: 'string', required: true, description: 'Название курса' },
      { name: 'description', type: 'string | null', required: false, description: 'Описание курса' },
      { name: 'creator', type: '{ firstName, lastName }', required: true, description: 'Автор курса' },
      { name: 'modules[]', type: 'array', required: true, description: 'Модули курса' },
      { name: 'modules[].lessons[]', type: 'array', required: true, description: 'Уроки модуля' },
      { name: 'modules[].lessons[].tests[]', type: 'array', required: true, description: 'Опубликованные тесты урока' },
    ],
    example: {
      request: `GET /embed/materials
Authorization: Bearer <jwt_token>`,
      response: `[
  {
    "id": "clx...",
    "title": "React для начинающих",
    "description": "Курс по React.js",
    "creator": { "firstName": "Иван", "lastName": "Петров" },
    "modules": [
      {
        "id": "mod1...",
        "title": "Введение",
        "lessons": [
          {
            "id": "les1...",
            "title": "Что такое React?",
            "tests": [
              { "id": "tst1...", "title": "Тест по основам" }
            ]
          }
        ]
      }
    ]
  }
]`,
    },
  },
  {
    method: 'POST',
    path: '/embed/validate',
    summary: 'Валидация подписанного токена',
    description: 'Проверяет HMAC-подпись запроса и создаёт / находит embed-сессию. Используется внешними системами для авторизации пользователей без формы логина. Подпись: HMAC-SHA256(secretHash, apiKey:externalUserId:timestamp). Timestamp должен быть в пределах ±300 сек от текущего.',
    auth: 'apiKey + HMAC-подпись',
    requestBody: [
      { name: 'apiKey', type: 'string', required: true, description: 'Публичный API-ключ интеграции' },
      { name: 'externalUserId', type: 'string', required: false, description: 'ID пользователя во внешней системе. Если не передан и ключ имеет allowAnonymous — создаётся анонимная сессия' },
      { name: 'timestamp', type: 'string', required: false, description: 'Unix-timestamp в секундах (обязателен, если передан externalUserId)' },
      { name: 'signature', type: 'string', required: false, description: 'HMAC-SHA256 подпись строки "apiKey:externalUserId:timestamp" (обязательна, если передан externalUserId)' },
    ],
    responseFields: [
      { name: 'session.id', type: 'string', required: true, description: 'ID embed-сессии' },
      { name: 'session.externalUserId', type: 'string | null', required: false, description: 'ID внешнего пользователя' },
      { name: 'session.isAnonymous', type: 'boolean', required: true, description: 'Анонимная ли сессия' },
      { name: 'session.lastAccessedAt', type: 'string (ISO 8601)', required: true, description: 'Время последнего доступа' },
      { name: 'integrationKey.id', type: 'string', required: true, description: 'ID ключа интеграции' },
      { name: 'integrationKey.name', type: 'string', required: true, description: 'Название ключа' },
    ],
    example: {
      request: `POST /embed/validate
Content-Type: application/json

{
  "apiKey": "ek_a1b2c3d4e5f6...",
  "externalUserId": "user_12345",
  "timestamp": "1711123200",
  "signature": "e3b0c44298fc1c149afb..."
}`,
      response: `{
  "session": {
    "id": "clx...",
    "externalUserId": "user_12345",
    "isAnonymous": false,
    "lastAccessedAt": "2026-03-22T12:00:00.000Z",
    "createdAt": "2026-03-22T11:00:00.000Z"
  },
  "integrationKey": {
    "id": "clx...",
    "name": "Мой портал"
  }
}`,
    },
  },
  {
    method: 'GET',
    path: '/embed/catalog',
    summary: 'Каталог курсов для встраивания',
    description: 'Возвращает список опубликованных курсов с флагом isEmbeddable = true. Не требует JWT — работает через CORS для разрешённых доменов или с apiKey.',
    auth: 'apiKey или разрешённый домен',
    responseFields: [
      { name: 'id', type: 'string', required: true, description: 'ID курса' },
      { name: 'title', type: 'string', required: true, description: 'Название курса' },
      { name: 'description', type: 'string | null', required: false, description: 'Описание' },
      { name: 'creator', type: '{ firstName, lastName }', required: true, description: 'Автор' },
      { name: 'studentsCount', type: 'number', required: true, description: 'Количество записанных студентов' },
      { name: 'modulesCount', type: 'number', required: true, description: 'Количество модулей' },
    ],
    example: {
      request: `GET /embed/catalog`,
      response: `[
  {
    "id": "clx...",
    "title": "React для начинающих",
    "description": "Полный курс...",
    "creator": { "firstName": "Иван", "lastName": "Петров" },
    "studentsCount": 128,
    "modulesCount": 5
  }
]`,
    },
  },
  {
    method: 'GET',
    path: '/embed/course/:id',
    summary: 'Страница курса',
    description: 'Возвращает данные курса со списком модулей и уроков. Курс должен быть опубликован и иметь isEmbeddable = true, иначе вернётся 403.',
    auth: 'apiKey или разрешённый домен',
    requestParams: [
      { name: 'id', type: 'string', required: true, description: 'ID курса' },
    ],
    responseFields: [
      { name: 'id', type: 'string', required: true, description: 'ID курса' },
      { name: 'title', type: 'string', required: true, description: 'Название' },
      { name: 'description', type: 'string | null', required: false, description: 'Описание' },
      { name: 'creator', type: '{ id, firstName, lastName }', required: true, description: 'Автор' },
      { name: 'studentsCount', type: 'number', required: true, description: 'Количество студентов' },
      { name: 'modules[].lessons[]', type: 'array', required: true, description: 'Уроки (id, title, order)' },
    ],
    example: {
      request: `GET /embed/course/clx123...`,
      response: `{
  "id": "clx123...",
  "title": "React для начинающих",
  "description": "...",
  "creator": { "id": "usr...", "firstName": "Иван", "lastName": "Петров" },
  "studentsCount": 128,
  "modules": [
    {
      "id": "mod1...",
      "title": "Введение",
      "order": 1,
      "lessons": [
        { "id": "les1...", "title": "Что такое React?", "order": 1 }
      ]
    }
  ]
}`,
    },
  },
  {
    method: 'GET',
    path: '/embed/lesson/:id',
    summary: 'Содержимое урока',
    description: 'Возвращает полное содержимое урока: контент (Markdown), вложения и список опубликованных тестов. Курс должен быть опубликован и иметь isEmbeddable = true.',
    auth: 'apiKey или разрешённый домен',
    requestParams: [
      { name: 'id', type: 'string', required: true, description: 'ID урока' },
    ],
    responseFields: [
      { name: 'id', type: 'string', required: true, description: 'ID урока' },
      { name: 'title', type: 'string', required: true, description: 'Название урока' },
      { name: 'content', type: 'string | null', required: false, description: 'Контент урока (Markdown)' },
      { name: 'course', type: '{ id, title }', required: true, description: 'Курс' },
      { name: 'module', type: '{ id, title }', required: true, description: 'Модуль' },
      { name: 'attachments[]', type: 'array', required: true, description: 'Вложения (id, originalName, mimeType, url)' },
      { name: 'tests[]', type: 'array', required: true, description: 'Тесты (id, title, description)' },
    ],
    example: {
      request: `GET /embed/lesson/les1...`,
      response: `{
  "id": "les1...",
  "title": "Что такое React?",
  "content": "# React\\n\\nReact — это...",
  "course": { "id": "clx...", "title": "React для начинающих" },
  "module": { "id": "mod1...", "title": "Введение" },
  "attachments": [
    { "id": "att1...", "originalName": "slides.pdf", "mimeType": "application/pdf", "url": "/uploads/..." }
  ],
  "tests": [
    { "id": "tst1...", "title": "Тест по основам", "description": "Проверка знаний" }
  ]
}`,
    },
  },
  {
    method: 'GET',
    path: '/embed/test/:id',
    summary: 'Тест (без правильных ответов)',
    description: 'Возвращает тест с вопросами и вариантами ответов. Правильные ответы НЕ передаются. Тест должен быть опубликован, а курс — иметь isEmbeddable = true.',
    auth: 'apiKey или разрешённый домен',
    requestParams: [
      { name: 'id', type: 'string', required: true, description: 'ID теста' },
    ],
    responseFields: [
      { name: 'id', type: 'string', required: true, description: 'ID теста' },
      { name: 'title', type: 'string', required: true, description: 'Название теста' },
      { name: 'description', type: 'string | null', required: false, description: 'Описание' },
      { name: 'questions[].id', type: 'string', required: true, description: 'ID вопроса' },
      { name: 'questions[].text', type: 'string', required: true, description: 'Текст вопроса' },
      { name: 'questions[].type', type: '"MULTIPLE_CHOICE" | "TRUE_FALSE" | "TEXT"', required: true, description: 'Тип вопроса' },
      { name: 'questions[].options', type: 'string[]', required: true, description: 'Варианты (для MULTIPLE_CHOICE)' },
      { name: 'course', type: '{ id, title }', required: true, description: 'Курс' },
    ],
    example: {
      request: `GET /embed/test/tst1...`,
      response: `{
  "id": "tst1...",
  "title": "Тест по основам React",
  "description": "Проверка базовых знаний",
  "questions": [
    {
      "id": "q1...",
      "text": "Что такое JSX?",
      "type": "MULTIPLE_CHOICE",
      "options": ["Язык разметки", "Расширение JS", "CSS-фреймворк"]
    }
  ],
  "course": { "id": "clx...", "title": "React для начинающих" }
}`,
    },
  },
];

const IntegrationPage = () => {
  const [activeTab, setActiveTab] = useState<Tab>('docs');
  const [openEndpoints, setOpenEndpoints] = useState<Set<number>>(new Set());

  const toggleEndpoint = (idx: number) => {
    setOpenEndpoints((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx); else next.add(idx);
      return next;
    });
  };

  // Домены
  const [domains, setDomains] = useState<AllowedDomain[]>([]);
  const [newDomain, setNewDomain] = useState('');
  const [domainError, setDomainError] = useState('');
  const [domainLoading, setDomainLoading] = useState(false);

  // Ключи
  const [keys, setKeys] = useState<IntegrationKeyData[]>([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyAnon, setNewKeyAnon] = useState(false);
  const [keyLoading, setKeyLoading] = useState(false);
  const [freshSecret, setFreshSecret] = useState<string | null>(null);

  // Генератор
  const [materials, setMaterials] = useState<EmbeddableMaterial[]>([]);
  const [standaloneTests, setStandaloneTests] = useState<{ id: string; title: string; type: string; description?: string }[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [embedType, setEmbedType] = useState<'course' | 'lesson' | 'test' | 'catalog'>('course');
  const [selectedId, setSelectedId] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [embedWidth, setEmbedWidth] = useState('100%');
  const [embedHeight, setEmbedHeight] = useState('600');
  const [selectedApiKey, setSelectedApiKey] = useState('');

  const loadDomains = useCallback(async () => {
    try { setDomains((await embedApi.getDomains()).data); } catch {}
  }, []);

  const loadKeys = useCallback(async () => {
    try { setKeys((await embedApi.getKeys()).data); } catch {}
  }, []);

  const loadMaterials = useCallback(async () => {
    setMaterialsLoading(true);
    try {
      const res = (await embedApi.getMaterials()).data;
      if (Array.isArray(res)) {
        setMaterials(res);
      } else {
        setMaterials(res.courses || []);
        setStandaloneTests(res.standaloneTests || []);
      }
    } catch {}
    setMaterialsLoading(false);
  }, []);

  useEffect(() => {
    if (activeTab === 'domains') loadDomains();
    if (activeTab === 'keys') loadKeys();
    if (activeTab === 'generator') { loadMaterials(); loadKeys(); }
  }, [activeTab, loadDomains, loadKeys, loadMaterials]);

  // ─── Домены ───
  const handleAddDomain = async () => {
    if (!newDomain.trim()) return;
    setDomainError(''); setDomainLoading(true);
    try {
      await embedApi.addDomain(newDomain.trim().toLowerCase());
      setNewDomain('');
      await loadDomains();
    } catch (err: any) {
      setDomainError(err.response?.data?.message || 'Ошибка');
    }
    setDomainLoading(false);
  };

  // ─── Ключи ───
  const handleCreateKey = async () => {
    if (!newKeyName.trim()) return;
    setKeyLoading(true); setFreshSecret(null);
    try {
      const res = await embedApi.createKey(newKeyName.trim(), newKeyAnon);
      setFreshSecret(res.data.secretKey || null);
      setNewKeyName(''); setNewKeyAnon(false);
      await loadKeys();
    } catch {}
    setKeyLoading(false);
  };

  // ─── Генератор: построение пикеров ───
  const courseOptions = materials.map((c) => ({ value: c.id, label: c.title }));

  const lessonOptions: { value: string; label: string; group: string }[] = [];
  materials.forEach((c) =>
    c.modules.forEach((m) =>
      m.lessons.forEach((l) =>
        lessonOptions.push({ value: l.id, label: l.title, group: `${c.title} / ${m.title}` }),
      ),
    ),
  );

  const testOptions: { value: string; label: string; group: string }[] = [];
  standaloneTests.forEach((t) =>
    testOptions.push({ value: t.id, label: `${t.title} (${t.type === 'SURVEY' ? 'опрос' : 'тест'})`, group: 'Независимые тесты' }),
  );
  materials.forEach((c) =>
    c.modules.forEach((m) =>
      m.lessons.forEach((l) =>
        l.tests.forEach((t) =>
          testOptions.push({ value: t.id, label: t.title, group: `${c.title} / ${m.title} / ${l.title}` }),
        ),
      ),
    ),
  );

  const handleSelect = (id: string, label: string) => {
    setSelectedId(id);
    setSelectedLabel(label);
  };

  const baseUrl = window.location.origin;

  const buildEmbedSrc = () => {
    const path = embedType === 'catalog' ? '/embed/catalog' : `/embed/${embedType}/${selectedId}`;
    const params = selectedApiKey ? `?apiKey=${selectedApiKey}` : '';
    return `${baseUrl}${path}${params}`;
  };

  const generateIframeCode = () => {
    return `<iframe
  src="${buildEmbedSrc()}"
  width="${embedWidth}"
  height="${embedHeight}px"
  frameborder="0"
  allow="clipboard-write"
  style="border: 1px solid #e0e0e0; border-radius: 8px;"
></iframe>`;
  };

  const generateSignedCode = () => {
    return `// Генерация подписанного URL (Node.js / серверная сторона)
const crypto = require('crypto');

const API_KEY = '${selectedApiKey || 'ваш_api_key'}';
const SECRET_KEY = 'ваш_secret_key'; // полученный при создании ключа
const externalUserId = 'user_123';    // ID пользователя в вашей системе
const timestamp = Math.floor(Date.now() / 1000).toString();

const payload = API_KEY + ':' + externalUserId + ':' + timestamp;
const signature = crypto
  .createHmac('sha256', crypto.createHmac('sha256', 'edumind-salt').update(SECRET_KEY).digest('hex'))
  .update(payload)
  .digest('hex');

const embedUrl = '${baseUrl}/embed/${embedType}/${selectedId || ':id'}'
  + '?apiKey=' + API_KEY
  + '&uid=' + externalUserId
  + '&ts=' + timestamp
  + '&sig=' + signature;`;
  };

  const generatePostMessageCode = () => {
    return `window.addEventListener('message', (event) => {
  if (event.origin !== '${baseUrl}') return;
  const { type, testId, answeredCount, totalQuestions } = event.data;
  if (type === 'edumind-test-complete') {
    console.log('Тест завершён:', { testId, answeredCount, totalQuestions });
  }
});`;
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: 'docs', label: 'Документация' },
    { id: 'domains', label: 'Домены' },
    { id: 'keys', label: 'API-ключи' },
    { id: 'generator', label: 'Генератор кода' },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.pageTitle}>Интеграция</h1>
        <p className={styles.pageDesc}>Встраивайте курсы, уроки и тесты в свои проекты</p>
      </div>

      <div className={styles.tabs}>
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`${styles.tab} ${activeTab === t.id ? styles.tabActive : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ═══ Документация ═══ */}
      {activeTab === 'docs' && (
        <div className={styles.content}>
          <section className={styles.docSection}>
            <h2 className={styles.sectionTitle}>Как это работает</h2>
            <div className={styles.steps}>
              <div className={styles.step}>
                <div className={styles.stepNum}>1</div>
                <div>
                  <h4>Включите интеграцию у курса</h4>
                  <p>В настройках курса включите тоггл «Доступен для интеграции». Только такие курсы можно встраивать.</p>
                </div>
              </div>
              <div className={styles.step}>
                <div className={styles.stepNum}>2</div>
                <div>
                  <h4>Добавьте домен</h4>
                  <p>Во вкладке «Домены» укажите домен вашего сайта. Все поддомены разрешаются автоматически.</p>
                </div>
              </div>
              <div className={styles.step}>
                <div className={styles.stepNum}>3</div>
                <div>
                  <h4>Создайте API-ключ</h4>
                  <p>Во вкладке «API-ключи» создайте ключ. Секрет показывается один раз — сохраните его.</p>
                </div>
              </div>
              <div className={styles.step}>
                <div className={styles.stepNum}>4</div>
                <div>
                  <h4>Получите код встраивания</h4>
                  <p>Во вкладке «Генератор» выберите материал из списка и скопируйте готовый iframe-код.</p>
                </div>
              </div>
            </div>
          </section>

          <section className={styles.docSection}>
            <h2 className={styles.sectionTitle}>Авторизация внешних пользователей</h2>
            <div className={styles.securityGrid}>
              <div className={styles.securityItem}>
                <h4>HMAC-подпись (рекомендуется)</h4>
                <p>Ваш сервер подписывает каждый запрос: <code>HMAC-SHA256(secretHash, apiKey:userId:timestamp)</code>. Мы валидируем подпись и создаём сессию — без формы логина.</p>
              </div>
              <div className={styles.securityItem}>
                <h4>Анонимный доступ</h4>
                <p>При создании ключа включите «Анонимный доступ». Пользователи смогут просматривать контент без идентификации (подходит для публичных ресурсов).</p>
              </div>
              <div className={styles.securityItem}>
                <h4>Защита данных</h4>
                <p>Embed-эндпоинты возвращают только публичные данные. Правильные ответы тестов не передаются. Токены живут 5 минут.</p>
              </div>
              <div className={styles.securityItem}>
                <h4>Изоляция контента</h4>
                <p>В iframe видны только материалы выбранного курса — нет доступа к другим курсам, ЛК или админке.</p>
              </div>
            </div>
          </section>

          <section className={styles.docSection}>
            <h2 className={styles.sectionTitle}>API Reference</h2>
            <p className={styles.docText}>Все эндпоинты доступны по базовому URL: <code>{baseUrl}</code></p>

            <div className={styles.accordionList}>
              {API_ENDPOINTS.map((ep, idx) => {
                const isOpen = openEndpoints.has(idx);
                const methodClass = ep.method === 'GET' ? styles.methodGet
                  : ep.method === 'POST' ? styles.methodPost
                  : ep.method === 'PATCH' ? styles.methodPatch
                  : styles.methodDelete;

                return (
                  <div key={idx} className={`${styles.accordionItem} ${isOpen ? styles.accordionOpen : ''}`}>
                    <button className={styles.accordionHeader} onClick={() => toggleEndpoint(idx)}>
                      <div className={styles.accordionLeft}>
                        <span className={methodClass}>{ep.method}</span>
                        <code className={styles.accordionPath}>{ep.path}</code>
                        <span className={styles.accordionSummary}>{ep.summary}</span>
                      </div>
                      <span className={styles.accordionChevron}>{isOpen ? '\u25B2' : '\u25BC'}</span>
                    </button>

                    {isOpen && (
                      <div className={styles.accordionBody}>
                        <p className={styles.accordionDesc}>{ep.description}</p>

                        <div className={styles.accordionMeta}>
                          <span className={styles.accordionAuthLabel}>Авторизация:</span>
                          <span className={styles.accordionAuthValue}>{ep.auth}</span>
                        </div>

                        {ep.requestParams && ep.requestParams.length > 0 && (
                          <div className={styles.paramSection}>
                            <h4 className={styles.paramTitle}>URL-параметры</h4>
                            <table className={styles.paramTable}>
                              <thead><tr><th>Параметр</th><th>Тип</th><th>Обяз.</th><th>Описание</th></tr></thead>
                              <tbody>
                                {ep.requestParams.map((p) => (
                                  <tr key={p.name}>
                                    <td><code>{p.name}</code></td>
                                    <td><span className={styles.paramType}>{p.type}</span></td>
                                    <td>{p.required ? <span className={styles.paramRequired}>да</span> : 'нет'}</td>
                                    <td>{p.description}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {ep.requestBody && ep.requestBody.length > 0 && (
                          <div className={styles.paramSection}>
                            <h4 className={styles.paramTitle}>Тело запроса (JSON)</h4>
                            <table className={styles.paramTable}>
                              <thead><tr><th>Поле</th><th>Тип</th><th>Обяз.</th><th>Описание</th></tr></thead>
                              <tbody>
                                {ep.requestBody.map((p) => (
                                  <tr key={p.name}>
                                    <td><code>{p.name}</code></td>
                                    <td><span className={styles.paramType}>{p.type}</span></td>
                                    <td>{p.required ? <span className={styles.paramRequired}>да</span> : 'нет'}</td>
                                    <td>{p.description}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        <div className={styles.paramSection}>
                          <h4 className={styles.paramTitle}>Ответ (200 OK)</h4>
                          <table className={styles.paramTable}>
                            <thead><tr><th>Поле</th><th>Тип</th><th>Описание</th></tr></thead>
                            <tbody>
                              {ep.responseFields.map((p) => (
                                <tr key={p.name}>
                                  <td><code>{p.name}</code></td>
                                  <td><span className={styles.paramType}>{p.type}</span></td>
                                  <td>{p.description}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <div className={styles.exampleSection}>
                          <h4 className={styles.paramTitle}>Пример</h4>
                          <div className={styles.exampleColumns}>
                            <div className={styles.codeBlock}>
                              <div className={styles.codeHeader}>
                                <span>Запрос</span>
                                <button className={styles.copyBtn} onClick={() => navigator.clipboard.writeText(ep.example.request)}>Копировать</button>
                              </div>
                              <pre className={styles.code}>{ep.example.request}</pre>
                            </div>
                            <div className={styles.codeBlock}>
                              <div className={styles.codeHeader}>
                                <span>Ответ</span>
                                <button className={styles.copyBtn} onClick={() => navigator.clipboard.writeText(ep.example.response)}>Копировать</button>
                              </div>
                              <pre className={styles.code}>{ep.example.response}</pre>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className={styles.docSection}>
            <h2 className={styles.sectionTitle}>События postMessage</h2>
            <p className={styles.docText}>Встроенные тесты отправляют события в родительское окно.</p>
            <div className={styles.codeBlock}>
              <div className={styles.codeHeader}><span>JavaScript</span></div>
              <pre className={styles.code}>{generatePostMessageCode()}</pre>
            </div>
          </section>
        </div>
      )}

      {/* ═══ Домены ═══ */}
      {activeTab === 'domains' && (
        <div className={styles.content}>
          <section className={styles.docSection}>
            <h2 className={styles.sectionTitle}>Разрешённые домены</h2>
            <p className={styles.docText}>Поддомены разрешаются автоматически (напр. <code>sub.example.com</code>).</p>

            <div className={styles.addDomainRow}>
              <input className={styles.domainInput} placeholder="example.com" value={newDomain}
                onChange={(e) => { setNewDomain(e.target.value); setDomainError(''); }}
                onKeyDown={(e) => e.key === 'Enter' && handleAddDomain()} />
              <button className={styles.addBtn} onClick={handleAddDomain}
                disabled={domainLoading || !newDomain.trim()}>
                {domainLoading ? 'Добавление...' : 'Добавить'}
              </button>
            </div>
            {domainError && <p className={styles.domainErrorText}>{domainError}</p>}

            <div className={styles.domainsList}>
              {domains.length === 0 && <p className={styles.emptyDomains}>Нет доменов. Добавьте домен для работы iframe.</p>}
              {domains.map((d) => (
                <div key={d.id} className={`${styles.domainCard} ${!d.isActive ? styles.domainInactive : ''}`}>
                  <div className={styles.domainInfo}>
                    <span className={`${styles.statusDot} ${d.isActive ? styles.statusActive : styles.statusPaused}`} />
                    <span className={styles.domainName}>{d.domain}</span>
                    <span className={styles.domainSubdomains}>+ поддомены</span>
                  </div>
                  <div className={styles.domainActions}>
                    <button className={styles.toggleBtn} onClick={() => embedApi.toggleDomain(d.id).then(loadDomains)}>
                      {d.isActive ? 'Пауза' : 'Включить'}
                    </button>
                    <button className={styles.removeBtn} onClick={() => { if (confirm('Удалить домен?')) embedApi.removeDomain(d.id).then(loadDomains); }}>
                      Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ═══ API-ключи ═══ */}
      {activeTab === 'keys' && (
        <div className={styles.content}>
          <section className={styles.docSection}>
            <h2 className={styles.sectionTitle}>Ключи интеграции</h2>
            <p className={styles.docText}>Каждый ключ — это отдельная точка подключения. Секрет показывается один раз при создании.</p>

            <div className={styles.generatorForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Название</label>
                <input className={styles.formInput} placeholder="Например: Мой сайт" value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)} />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.toggleRow} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="checkbox" checked={newKeyAnon} onChange={(e) => setNewKeyAnon(e.target.checked)}
                    style={{ accentColor: '#6366f1', width: 16, height: 16 }} />
                  <span style={{ color: 'var(--color-text-primary)', fontWeight: 500, fontSize: '0.9rem' }}>
                    Разрешить анонимный доступ
                  </span>
                </label>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginTop: 4 }}>
                  Если включено — пользователи видят контент без подписи. Подходит для публичных ресурсов.
                </p>
              </div>
              <button className={styles.addBtn} onClick={handleCreateKey}
                disabled={keyLoading || !newKeyName.trim()}>
                {keyLoading ? 'Создание...' : 'Создать ключ'}
              </button>
            </div>

            {freshSecret && (
              <div className={styles.secretAlert}>
                <strong>Секретный ключ (сохраните — он больше не будет показан!):</strong>
                <div className={styles.codeBlock} style={{ marginTop: 8 }}>
                  <div className={styles.codeHeader}>
                    <span>Secret Key</span>
                    <button className={styles.copyBtn} onClick={() => navigator.clipboard.writeText(freshSecret)}>Копировать</button>
                  </div>
                  <pre className={styles.code}>{freshSecret}</pre>
                </div>
              </div>
            )}

            <div className={styles.domainsList}>
              {keys.length === 0 && <p className={styles.emptyDomains}>Нет ключей. Создайте ключ для интеграции.</p>}
              {keys.map((k) => (
                <div key={k.id} className={`${styles.domainCard} ${!k.isActive ? styles.domainInactive : ''}`}>
                  <div className={styles.domainInfo}>
                    <span className={`${styles.statusDot} ${k.isActive ? styles.statusActive : styles.statusPaused}`} />
                    <div>
                      <span className={styles.domainName}>{k.name}</span>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>
                        {k.apiKey}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                        {k.allowAnonymous ? 'Анонимный доступ включён' : 'Только подписанные запросы'}
                        {k._count ? ` · ${k._count.sessions} сессий` : ''}
                      </div>
                    </div>
                  </div>
                  <div className={styles.domainActions}>
                    <button className={styles.toggleBtn} onClick={() => embedApi.toggleKey(k.id).then(loadKeys)}>
                      {k.isActive ? 'Пауза' : 'Включить'}
                    </button>
                    <button className={styles.removeBtn} onClick={() => { if (confirm('Удалить ключ и все его сессии?')) embedApi.deleteKey(k.id).then(loadKeys); }}>
                      Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ═══ Генератор кода ═══ */}
      {activeTab === 'generator' && (
        <div className={styles.content}>
          <section className={styles.docSection}>
            <h2 className={styles.sectionTitle}>Генератор кода для встраивания</h2>

            {materialsLoading ? (
              <p style={{ color: 'var(--color-text-muted)' }}>Загрузка материалов...</p>
            ) : materials.length === 0 ? (
              <div className={styles.secretAlert}>
                Нет доступных для интеграции материалов. Убедитесь, что у курса включён тоггл «Доступен для интеграции» и курс опубликован.
              </div>
            ) : (
              <div className={styles.generatorForm}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Тип контента</label>
                  <div className={styles.typeButtons}>
                    {([
                      { id: 'catalog', label: 'Каталог' },
                      { id: 'course', label: 'Курс' },
                      { id: 'lesson', label: 'Урок' },
                      { id: 'test', label: 'Тест' },
                    ] as const).map((t) => (
                      <button key={t.id}
                        className={`${styles.typeBtn} ${embedType === t.id ? styles.typeBtnActive : ''}`}
                        onClick={() => { setEmbedType(t.id); setSelectedId(''); setSelectedLabel(''); }}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {embedType !== 'catalog' && (
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>
                      Выберите {embedType === 'course' ? 'курс' : embedType === 'lesson' ? 'урок' : 'тест'}
                    </label>
                    <select className={styles.formInput}
                      value={selectedId}
                      onChange={(e) => {
                        const opt = e.target.selectedOptions[0];
                        handleSelect(e.target.value, opt?.text || '');
                      }}>
                      <option value="">-- Выберите --</option>
                      {embedType === 'course' && courseOptions.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                      {embedType === 'lesson' && (
                        (() => {
                          const groups = new Map<string, typeof lessonOptions>();
                          lessonOptions.forEach((o) => {
                            if (!groups.has(o.group)) groups.set(o.group, []);
                            groups.get(o.group)!.push(o);
                          });
                          return Array.from(groups.entries()).map(([g, opts]) => (
                            <optgroup key={g} label={g}>
                              {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </optgroup>
                          ));
                        })()
                      )}
                      {embedType === 'test' && (
                        (() => {
                          const groups = new Map<string, typeof testOptions>();
                          testOptions.forEach((o) => {
                            if (!groups.has(o.group)) groups.set(o.group, []);
                            groups.get(o.group)!.push(o);
                          });
                          return Array.from(groups.entries()).map(([g, opts]) => (
                            <optgroup key={g} label={g}>
                              {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </optgroup>
                          ));
                        })()
                      )}
                    </select>
                  </div>
                )}

                {keys.length > 0 && (
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>API-ключ (необязательно)</label>
                    <select className={styles.formInput} value={selectedApiKey}
                      onChange={(e) => setSelectedApiKey(e.target.value)}>
                      <option value="">Без ключа (только с вашего домена)</option>
                      {keys.filter((k) => k.isActive).map((k) => (
                        <option key={k.id} value={k.apiKey}>{k.name} ({k.apiKey.slice(0, 12)}...)</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className={styles.sizeRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Ширина</label>
                    <input className={styles.formInput} value={embedWidth} onChange={(e) => setEmbedWidth(e.target.value)} />
                  </div>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>Высота (px)</label>
                    <input className={styles.formInput} value={embedHeight} onChange={(e) => setEmbedHeight(e.target.value)} />
                  </div>
                </div>
              </div>
            )}

            {(embedType === 'catalog' || selectedId) && (
              <>
                <div className={styles.codeBlock}>
                  <div className={styles.codeHeader}>
                    <span>HTML (iframe)</span>
                    <button className={styles.copyBtn} onClick={() => navigator.clipboard.writeText(generateIframeCode())}>Копировать</button>
                  </div>
                  <pre className={styles.code}>{generateIframeCode()}</pre>
                </div>

                {selectedApiKey && (
                  <div className={styles.codeBlock}>
                    <div className={styles.codeHeader}>
                      <span>Подписанный URL (серверная генерация)</span>
                      <button className={styles.copyBtn} onClick={() => navigator.clipboard.writeText(generateSignedCode())}>Копировать</button>
                    </div>
                    <pre className={styles.code}>{generateSignedCode()}</pre>
                  </div>
                )}

                {embedType === 'test' && (
                  <div className={styles.codeBlock}>
                    <div className={styles.codeHeader}>
                      <span>Обработка событий</span>
                      <button className={styles.copyBtn} onClick={() => navigator.clipboard.writeText(generatePostMessageCode())}>Копировать</button>
                    </div>
                    <pre className={styles.code}>{generatePostMessageCode()}</pre>
                  </div>
                )}

                {(embedType === 'catalog' || selectedId) && (
                  <div className={styles.previewSection}>
                    <h3 className={styles.sectionTitle}>Предпросмотр</h3>
                    <div className={styles.previewFrame}>
                      <iframe src={buildEmbedSrc()} width={embedWidth} height={`${embedHeight}px`}
                        frameBorder="0" style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default IntegrationPage;
