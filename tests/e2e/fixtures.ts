import { expect, type Page, type Route } from '@playwright/test';

export { expect };

export type MockRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

const now = '2026-05-29T09:00:00.000Z';
const cookieConsent = JSON.stringify({
  version: 'cookie-consent-2026-05-30',
  updatedAt: now,
  necessary: true,
  functional: true,
  analytics: false,
  marketing: false,
});

export const users = {
  STUDENT: {
    id: 'student-1',
    email: 'student@example.com',
    firstName: 'Иван',
    lastName: 'Смирнов',
    role: 'STUDENT',
    bio: 'Люблю интерактивные курсы',
    createdAt: now,
  },
  TEACHER: {
    id: 'teacher-1',
    email: 'teacher@example.com',
    firstName: 'Анна',
    lastName: 'Иванова',
    role: 'TEACHER',
    bio: 'Преподаватель frontend-разработки',
    createdAt: now,
  },
  ADMIN: {
    id: 'admin-1',
    email: 'admin@example.com',
    firstName: 'Олег',
    lastName: 'Админов',
    role: 'ADMIN',
    createdAt: now,
  },
} as const;

const teacherUser = users.TEACHER;
const studentUser = users.STUDENT;

export const course = {
  id: 'course-1',
  title: 'React для преподавателей',
  description: 'Практический курс по современному React, тестам и встроенной аналитике.',
  status: 'PUBLISHED',
  enrollmentType: 'BY_REQUEST',
  isEmbeddable: true,
  createdAt: now,
  updatedAt: now,
  creator: { id: teacherUser.id, firstName: teacherUser.firstName, lastName: teacherUser.lastName },
  creatorId: teacherUser.id,
  isOwner: true,
  isEnrolled: false,
  isCoAuthor: false,
  coAuthorPermissions: null,
  coAuthors: [
    {
      id: 'coauthor-1',
      userId: 'teacher-2',
      user: { id: 'teacher-2', firstName: 'Мария', lastName: 'Кузнецова', email: 'maria@example.com' },
      canManageModules: true,
      canManageLessons: true,
      canManageTests: true,
      canManageAssignments: false,
      canEnrollStudents: false,
      canIntegrate: true,
      fullAccess: false,
      createdAt: now,
    },
  ],
  _count: { enrollments: 24, modules: 1 },
  modules: [
    {
      id: 'module-1',
      title: 'Модуль 1: Основы React',
      description: 'Компоненты, props, state и hooks.',
      order: 1,
      createdAt: now,
      updatedAt: now,
      lessons: [
        {
          id: 'lesson-1',
          title: 'Компоненты и props',
          content: '<h2>Компоненты</h2><p>React-компоненты помогают делить интерфейс на независимые части.</p>',
          order: 1,
          createdAt: now,
          updatedAt: now,
          tests: [{ id: 'test-1', title: 'Проверка React', status: 'PUBLISHED' }],
        },
      ],
      assignments: [
        {
          id: 'assignment-1',
          title: 'Мини-проект: карточка курса',
          description: 'Соберите компонент карточки курса.',
          responseType: 'TEXT_WITH_FILE',
          order: 2,
          createdAt: now,
          _count: { submissions: 3 },
        },
      ],
    },
  ],
};

const studentCourse = {
  ...course,
  isOwner: false,
  isEnrolled: true,
  modules: course.modules.map((module) => ({
    ...module,
    lessons: module.lessons.map((lesson) => ({ ...lesson, content: null })),
  })),
};

export const testData = {
  id: 'test-1',
  title: 'Проверка React',
  description: 'Контрольный тест по компонентам и props.',
  status: 'PUBLISHED',
  type: 'TEST',
  access: 'AUTH_LINK',
  isEmbeddable: true,
  maxAttempts: 3,
  creatorId: teacherUser.id,
  lessonId: 'lesson-1',
  createdAt: now,
  updatedAt: now,
  lesson: { id: 'lesson-1', title: 'Компоненты и props', module: { id: 'module-1', title: 'Основы React', course: { id: 'course-1', title: course.title } } },
  _count: { questions: 2, attempts: 5 },
  questions: [
    {
      id: 'q1',
      text: 'Что передают компоненту через props?',
      type: 'MULTIPLE_CHOICE',
      options: ['Данные от родителя', 'CSS-файлы', 'Серверные миграции'],
      correctAnswer: 'Данные от родителя',
      explanation: 'Props используются для передачи данных в компонент.',
      showStats: true,
      order: 1,
    },
    {
      id: 'q2',
      text: 'React-компонент обязан возвращать JSX или null.',
      type: 'TRUE_FALSE',
      options: ['Верно', 'Неверно'],
      correctAnswer: 'Верно',
      explanation: 'Компонент возвращает описание UI или null.',
      showStats: true,
      order: 2,
    },
  ],
};

const completedAttempt = {
  id: 'attempt-1',
  testId: 'test-1',
  score: 85,
  completed: true,
  createdAt: now,
  updatedAt: now,
  test: {
    id: 'test-1',
    title: testData.title,
    type: 'TEST',
    questions: [{ id: 'q1' }, { id: 'q2' }],
    lesson: { module: { course: { id: 'course-1', title: course.title } } },
  },
  answers: [
    {
      id: 'answer-1',
      text: 'Данные от родителя',
      isCorrect: true,
      feedback: 'Правильно',
      createdAt: now,
      question: {
        id: 'q1',
        text: testData.questions[0].text,
        type: 'MULTIPLE_CHOICE',
        correctAnswer: 'Данные от родителя',
        explanation: testData.questions[0].explanation,
      },
      files: [],
    },
    {
      id: 'answer-2',
      text: 'Неверно',
      isCorrect: false,
      feedback: 'Нужно повторить жизненный цикл компонента.',
      createdAt: now,
      question: {
        id: 'q2',
        text: testData.questions[1].text,
        type: 'TRUE_FALSE',
        correctAnswer: 'Верно',
        explanation: testData.questions[1].explanation,
      },
      files: [],
    },
  ],
};

const lesson = {
  id: 'lesson-1',
  title: 'Компоненты и props',
  content: '<h2>Компоненты</h2><p>Props позволяют передавать данные от родительского компонента дочернему.</p>',
  order: 1,
  moduleId: 'module-1',
  moduleName: 'Модуль 1: Основы React',
  courseId: 'course-1',
  courseName: course.title,
  isCompleted: false,
  tests: [{ id: 'test-1', title: testData.title, description: testData.description, status: 'PUBLISHED', questionsCount: 2, userAttempts: 1, bestScore: 85 }],
};

const groups = [
  {
    id: 'group-1',
    name: '221-322',
    description: 'Студенты направления веб-разработки',
    createdAt: now,
    creator: { id: teacherUser.id, firstName: teacherUser.firstName, lastName: teacherUser.lastName },
    _count: { members: 2 },
    members: [
      { id: 'gm-1', addedAt: now, user: { id: studentUser.id, firstName: studentUser.firstName, lastName: studentUser.lastName, email: studentUser.email, role: 'STUDENT' } },
    ],
  },
];

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });

export async function mockApi(page: Page, role: MockRole = 'TEACHER') {
  await page.route(/^https?:\/\/[^/]+\/api(?:\/|$)/, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const pathName = url.pathname.replace(/^\/api/, '') || '/';
    const activeUser = users[role];
    const activeCourse = role === 'STUDENT' ? studentCourse : course;

    if (pathName === '/auth/profile' || pathName === '/users/profile') return json(route, activeUser);
    if (method === 'POST' && pathName === '/auth/login') return json(route, { access_token: 'mock-token', user: users.TEACHER });
    if (method === 'POST' && pathName === '/auth/register') return json(route, { access_token: 'mock-token', user: users.STUDENT });
    if (method === 'PATCH' && pathName === '/users/profile') return json(route, { ...activeUser, ...JSON.parse(request.postData() || '{}') });

    if (pathName === '/notifications/unread-count') return json(route, 2);
    if (pathName.startsWith('/notifications')) {
      if (method === 'GET') return json(route, [
        { id: 'n1', type: 'ENROLLMENT', title: 'Запись на курс', message: 'Вы записаны на React', isRead: false, createdAt: now },
        { id: 'n2', type: 'NEW_LESSON', title: 'Новый урок', message: 'Компоненты и props', isRead: true, createdAt: now },
      ]);
      return json(route, { ok: true });
    }

    if (pathName === '/search') {
      return json(route, {
        results: [
          { id: 'course-1', type: 'course', title: course.title, snippet: course.description, breadcrumb: 'Курс', url: '/courses/course-1', rank: 1 },
          { id: 'lesson-1', type: 'lesson', title: lesson.title, snippet: 'Props и компоненты', breadcrumb: course.title, url: '/lessons/lesson-1', rank: 0.8 },
        ],
        total: 2,
      });
    }

    if (pathName === '/users/enrollments') return json(route, [{ id: 'enrollment-1', course: studentCourse, enrolledAt: now }]);
    if (pathName === '/users/test-attempts') return json(route, [completedAttempt]);
    if (pathName === '/users/teachers') return json(route, [teacherUser]);
    if (pathName === '/users/courses/course-1/progress') {
      return json(route, {
        courseId: 'course-1',
        totalLessons: 1,
        completedLessons: 1,
        progressPercent: 100,
        modules: [{ id: 'module-1', title: 'Модуль 1', lessons: [{ id: 'lesson-1', title: lesson.title, completed: true, testScore: 85 }] }],
      });
    }
    if (method === 'POST' && pathName === '/users/lessons/lesson-1/complete') return json(route, { completed: true });

    if (pathName === '/courses') {
      if (method === 'GET') return json(route, [course]);
      if (method === 'POST') return json(route, { ...course, id: 'course-new', title: JSON.parse(request.postData() || '{}').title || 'Новый курс' });
    }
    if (pathName === '/courses/search-users') return json(route, [teacherUser]);
    if (pathName === '/courses/invitations/by-token/invite-token') return json(route, { token: 'invite-token', isExpired: false, course: { id: 'course-1', title: course.title, description: course.description, creator: teacherUser } });
    if (pathName === '/courses/invitations/by-token/invite-token/accept' || pathName === '/courses/invitations/by-token/invite-token/decline') return json(route, { ok: true });
    if (pathName === '/courses/course-1/enrollment-requests') return json(route, [{ id: 'request-1', status: 'PENDING', createdAt: now, user: studentUser }]);
    if (pathName === '/courses/course-1/co-authors') {
      if (method === 'GET') return json(route, course.coAuthors);
      if (method === 'POST') return json(route, { id: 'coauthor-new', user: teacherUser, fullAccess: false });
    }
    if (pathName === '/courses/course-1/invitations') {
      if (method === 'GET') return json(route, [{ id: 'invite-1', token: 'invite-token', isUsed: false, createdAt: now }]);
      if (method === 'POST') return json(route, { id: 'invite-new', token: 'new-token', isUsed: false, createdAt: now });
    }
    if (pathName === '/courses/course-1/enroll' || pathName === '/courses/course-1/enroll-student' || pathName === '/courses/course-1/enroll-group') return json(route, { id: 'enrollment-1', enrolled: 1, total: 1 });
    if (pathName === '/courses/course-1/status') return json(route, { ...course, status: 'PUBLISHED' });
    if (pathName === '/courses/course-1') return json(route, activeCourse);
    if (pathName === '/courses/modules/module-1') return json(route, { id: 'module-1' });
    if (pathName === '/courses/course-1/modules' && method === 'POST') return json(route, { id: 'module-new' });
    if (pathName === '/courses/modules/module-1/lessons' && method === 'POST') return json(route, { id: 'lesson-new' });
    if (pathName === '/courses/modules/module-1/assignments' && method === 'POST') return json(route, { id: 'assignment-new' });
    if (pathName === '/courses/lessons/lesson-1') return json(route, lesson);
    if (pathName === '/courses/lessons/lesson-1/complete') return json(route, { completed: true });

    if (pathName === '/groups') {
      if (method === 'GET') return json(route, groups);
      if (method === 'POST') return json(route, { ...groups[0], id: 'group-new', name: JSON.parse(request.postData() || '{}').name || 'Новая группа' });
    }
    if (pathName === '/groups/group-1') return json(route, groups[0]);
    if (pathName === '/groups/group-1/members') return json(route, groups[0].members[0]);

    if (pathName === '/tests/my') return json(route, [testData, { ...testData, id: 'survey-1', title: 'Опрос по курсу', type: 'SURVEY', lessonId: null, _count: { questions: 1, attempts: 2 } }]);
    if (pathName === '/tests') {
      if (method === 'POST') return json(route, { ...testData, id: 'test-new', title: JSON.parse(request.postData() || '{}').title || 'Новый тест' });
    }
    if (pathName === '/tests/test-1/my-attempts') return json(route, [{ id: 'attempt-1', score: 85, completed: true, createdAt: now, updatedAt: now }]);
    if (pathName === '/tests/test-1/question-stats') return json(route, { q1: { 'Данные от родителя': { count: 8, percent: 80 } } });
    if (pathName === '/tests/test-1/statistics') {
      return json(route, {
        title: testData.title,
        type: 'TEST',
        totalAttempts: 5,
        avgScore: 82,
        questions: [
          { questionId: 'q1', text: testData.questions[0].text, type: 'MULTIPLE_CHOICE', total: 5, correctPercent: 80, options: [{ option: 'Данные от родителя', count: 4, percent: 80, isCorrect: true }] },
        ],
      });
    }
    if (pathName === '/tests/test-1/start') return json(route, { id: 'attempt-1', completed: false, createdAt: now, updatedAt: now, test: testData });
    if (pathName === '/tests/test-1/submit') return json(route, completedAttempt);
    if (pathName === '/tests/attempts/attempt-1') return json(route, completedAttempt);
    if (pathName === '/tests/attempts/attempt-1/recommendations') return json(route, { recommendations: '## Рекомендации\n- Повторите props и условный рендеринг.' });
    if (pathName === '/tests/test-1') return json(route, testData);
    if (pathName === '/tests/lessons/lesson-1/generate-questions') return json(route, { questions: testData.questions });
    if (pathName === '/tests/answers/answer-1/files') return json(route, { id: 'file-1' });

    if (pathName === '/assignments/assignment-1') {
      return json(route, {
        ...course.modules[0].assignments[0],
        module: { course: { id: 'course-1', title: course.title, creatorId: teacherUser.id } },
        submission: role === 'STUDENT' ? null : undefined,
      });
    }
    if (pathName === '/assignments/assignment-1/submissions') {
      return json(route, [{ id: 'submission-1', text: 'Готово', grade: 90, status: 'GRADED', createdAt: now, updatedAt: now, files: [], user: studentUser }]);
    }
    if (pathName === '/assignments/assignment-1/submit') return json(route, { id: 'submission-1', status: 'SUBMITTED', files: [] });
    if (pathName === '/assignments/submissions/submission-1/ai-grade') return json(route, { id: 'submission-1', grade: 88, feedback: 'Хороший ответ', files: [] });
    if (pathName === '/assignments/submissions/submission-1/grade') return json(route, { id: 'submission-1', grade: 95, feedback: 'Отлично', files: [] });

    if (pathName === '/analytics/teacher') return json(route, {
      summary: { totalCourses: 1, totalStudents: 24, totalTests: 2, totalAttempts: 17, avgScore: 82 },
      courses: [{ id: 'course-1', title: course.title, studentsCount: 24, modulesCount: 1, lessonsCount: 1, testsCount: 1, avgScore: 82 }],
    });
    if (pathName === '/analytics/student') return json(route, {
      summary: { totalCourses: 1, totalTestsCompleted: 1, avgScore: 85, totalLessonsCompleted: 1 },
      courseProgress: [{ courseId: 'course-1', courseTitle: course.title, progressPercent: 100, avgScore: 85 }],
      testHistory: [{ id: 'attempt-1', testTitle: testData.title, courseTitle: course.title, score: 85, completedAt: now }],
    });

    if (pathName === '/admin/stats') return json(route, { totalUsers: 42, activeUsers: 39, totalCourses: 8, totalTests: 14, totalEnrollments: 120, avgTestScore: 81 });
    if (pathName === '/admin/users') return json(route, [studentUser, teacherUser, users.ADMIN].map((u) => ({ ...u, isActive: true, _count: { enrollments: 1, createdCourses: 1 } })));
    if (pathName === '/admin/courses') return json(route, [{ ...course, isPublished: true }]);
    if (pathName.startsWith('/admin/')) return json(route, { ok: true });

    if (pathName === '/embed/domains') {
      if (method === 'GET') return json(route, [{ id: 'domain-1', domain: 'example.com', isActive: true, createdAt: now, updatedAt: now }]);
      if (method === 'POST') return json(route, { id: 'domain-new', domain: 'school.example.com', isActive: true, createdAt: now, updatedAt: now });
    }
    if (pathName === '/embed/keys') {
      if (method === 'GET') return json(route, [{ id: 'key-1', name: 'Портал кафедры', apiKey: 'ek_demo', isActive: true, allowAnonymous: true, createdAt: now, _count: { sessions: 12 } }]);
      if (method === 'POST') return json(route, { id: 'key-new', name: 'Новый ключ', apiKey: 'ek_new', secretKey: 'sk_new', isActive: true, allowAnonymous: false, createdAt: now });
    }
    if (pathName === '/embed/materials') {
      return json(route, {
        courses: [{ id: course.id, title: course.title, description: course.description, creator: teacherUser, modules: [{ id: 'module-1', title: 'Модуль 1', lessons: [{ id: 'lesson-1', title: lesson.title, tests: [{ id: 'test-1', title: testData.title }] }] }] }],
        standaloneTests: [{ id: 'survey-1', title: 'Опрос по курсу', type: 'SURVEY', description: 'Обратная связь' }],
      });
    }
    if (pathName === '/embed/catalog') return json(route, [{ id: course.id, title: course.title, description: course.description, creator: teacherUser, studentsCount: 24, modulesCount: 1 }]);
    if (pathName === '/embed/course/course-1') return json(route, { id: course.id, title: course.title, description: course.description, creator: teacherUser, studentsCount: 24, modules: [{ id: 'module-1', title: 'Модуль 1', description: 'Основы', order: 1, lessons: [{ id: 'lesson-1', title: lesson.title, order: 1 }] }] });
    if (pathName === '/embed/lesson/lesson-1') return json(route, { id: lesson.id, title: lesson.title, content: lesson.content, course: { id: course.id, title: course.title }, module: { id: 'module-1', title: 'Модуль 1' }, attachments: [{ id: 'att-1', originalName: 'Конспект.pdf', mimeType: 'application/pdf', url: '/uploads/documents/lesson.pdf' }], tests: [{ id: 'test-1', title: testData.title, description: testData.description }] });
    if (pathName === '/embed/test/test-1') return json(route, { id: testData.id, title: testData.title, description: testData.description, type: 'TEST', questions: testData.questions.map(({ correctAnswer, explanation, ...q }) => q), course: { id: course.id, title: course.title } });
    if (pathName.startsWith('/embed/')) return json(route, { ok: true });

    if (pathName === '/uploads/lessons/lesson-1/attachments') return json(route, [{ id: 'att-1', filename: 'lesson.pdf', originalName: 'Конспект.pdf', mimeType: 'application/pdf', size: 2048, url: '/uploads/documents/lesson.pdf', createdAt: now }]);
    if (pathName.startsWith('/uploads/')) return json(route, { url: '/uploads/images/generated.png', filename: 'generated.png', originalName: 'generated.png', mimeType: 'image/png', size: 512 });

    if (pathName === '/courses/lessons/generate-content') return json(route, { content: '<h2>Новый материал</h2><p>Сгенерированный контент урока.</p>' });
    if (pathName === '/ai/suggest-titles') return json(route, { titles: ['React: полный путь', 'Практический React'] });
    if (pathName === '/ai/suggest-descriptions') return json(route, { descriptions: ['Описание курса с практическими кейсами.'] });
    if (pathName === '/ai/suggest-structure') return json(route, { structures: [{ label: 'Быстрый старт', modules: [{ title: 'Основы', description: 'База', lessons: [{ title: 'JSX', testTopic: 'JSX' }], assignmentTopic: 'Карточка' }] }] });
    if (pathName === '/ai/generate-questions') return json(route, { questions: testData.questions });

    if (pathName === '/chat/history') return json(route, []);
    if (pathName === '/chat/send') return json(route, { userMessage: { id: 'chat-1', message: 'Привет', isFromAI: false, createdAt: now }, aiMessage: { id: 'chat-2', message: 'Здравствуйте! Чем помочь?', isFromAI: true, createdAt: now } });

    return json(route, {});
  });
}

export async function signIn(page: Page, role: MockRole = 'TEACHER') {
  await page.addInitScript(({ user, consent }) => {
    window.sessionStorage.setItem('access_token', 'mock-token');
    window.sessionStorage.setItem('user', JSON.stringify(user));
    window.localStorage.setItem('focusuma_cookie_consent', consent);
    window.localStorage.setItem('themePreference', 'light');
  }, { user: users[role], consent: cookieConsent });
}

export async function setLightTheme(page: Page) {
  await page.addInitScript((consent) => {
    window.localStorage.setItem('focusuma_cookie_consent', consent);
    window.localStorage.setItem('themePreference', 'light');
  }, cookieConsent);
}

export async function gotoApp(page: Page, path: string) {
  const separator = path.includes('?') ? '&' : '?';
  await page.goto(`${path}${separator}theme=light`);
  await page.waitForLoadState('networkidle');
}

export async function expectReady(page: Page, text: string | RegExp) {
  await expect(page.getByText(text).first()).toBeVisible();
}
