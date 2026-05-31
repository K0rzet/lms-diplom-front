export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface NavigationTrailState {
  returnTo?: string;
  returnLabel?: string;
  breadcrumbs?: BreadcrumbItem[];
}

const STORAGE_PREFIX = 'focusuma-navigation-trail-v1:';

const isBrowser = () => typeof window !== 'undefined';

const normalizePath = (path: string) => path.split('?')[0].split('#')[0];

export const makeLessonTrail = (lesson: { id: string; title: string; courseId: string; courseName: string }): NavigationTrailState => ({
  returnTo: `/lessons/${lesson.id}`,
  returnLabel: 'Вернуться к уроку',
  breadcrumbs: [
    { label: 'Курсы', to: '/courses' },
    { label: lesson.courseName, to: `/courses/${lesson.courseId}` },
    { label: lesson.title, to: `/lessons/${lesson.id}` },
  ],
});

export const makeCourseTrail = (course: { id: string; title: string }): NavigationTrailState => ({
  returnTo: `/courses/${course.id}`,
  returnLabel: 'Вернуться к курсу',
  breadcrumbs: [
    { label: 'Курсы', to: '/courses' },
    { label: course.title, to: `/courses/${course.id}` },
  ],
});

export const makeMyTestsTrail = (): NavigationTrailState => ({
  returnTo: '/my-tests',
  returnLabel: 'Вернуться к тестам',
  breadcrumbs: [
    { label: 'Мои тесты', to: '/my-tests' },
  ],
});

export const saveNavigationTrail = (path: string, state: NavigationTrailState) => {
  if (!isBrowser()) return;
  window.sessionStorage.setItem(`${STORAGE_PREFIX}${normalizePath(path)}`, JSON.stringify(state));
};

export const readNavigationTrail = (path: string): NavigationTrailState | null => {
  if (!isBrowser()) return null;
  const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${normalizePath(path)}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as NavigationTrailState;
  } catch {
    return null;
  }
};

export const getNavigationTrailFromLocation = (location: { pathname: string; state: unknown }): NavigationTrailState | null => {
  const state = location.state as NavigationTrailState | null;
  if (state?.returnTo || state?.breadcrumbs?.length) return state;
  return readNavigationTrail(location.pathname);
};
