import { test } from '@playwright/test';
import { expect, gotoApp, mockApi, signIn } from './fixtures';

test.describe('teacher frontend workflows', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page, 'TEACHER');
    await signIn(page, 'TEACHER');
  });

  test('shows dashboard widgets and global search results', async ({ page }) => {
    await gotoApp(page, '/dashboard');

    await expect(page.getByRole('heading', { name: /Добро пожаловать, Анна/ })).toBeVisible();
    await expect(page.getByText('React для преподавателей')).toBeVisible();

    await page.getByLabel('Открыть поиск').first().click();
    await page.getByPlaceholder('Введите запрос').fill('React');
    await expect(page.getByText('Найдено 2 результатов')).toBeVisible();
    await expect(page.getByText('Компоненты и props')).toBeVisible();
    await page.getByLabel('Закрыть поиск').click();
  });

  test('filters course catalog and teacher courses', async ({ page }) => {
    await gotoApp(page, '/courses');

    await expect(page.getByRole('heading', { name: 'Курсы' })).toBeVisible();
    await page.getByPlaceholder('Поиск курсов...').fill('React');
    await expect(page.getByText('React для преподавателей')).toBeVisible();

    await page.getByRole('button', { name: 'Мои курсы' }).click();
    await expect(page.getByText('Ваши созданные курсы')).toBeVisible();
    await expect(page.getByRole('link', { name: '+ Создать курс' })).toBeVisible();
  });

  test('shows selected enrollment type in the light theme', async ({ page }) => {
    await gotoApp(page, '/create-course');

    const openOption = page.locator('input[name="enrollmentType"][value="OPEN"]').locator('xpath=ancestor::label[1]');
    const requestOption = page.locator('input[name="enrollmentType"][value="BY_REQUEST"]').locator('xpath=ancestor::label[1]');

    await requestOption.click();
    const requestRadio = page.locator('input[name="enrollmentType"][value="BY_REQUEST"]');
    await expect(requestRadio).toBeChecked();

    const [activeStyles, inactiveStyles, radioStyles] = await Promise.all([
      requestOption.evaluate((element) => {
        const styles = window.getComputedStyle(element);
        return { background: styles.backgroundImage, borderColor: styles.borderColor };
      }),
      openOption.evaluate((element) => {
        const styles = window.getComputedStyle(element);
        return { background: styles.backgroundImage, borderColor: styles.borderColor };
      }),
      requestRadio.evaluate((element) => {
        const styles = window.getComputedStyle(element);
        return { background: styles.backgroundImage, borderColor: styles.borderColor };
      }),
    ]);

    expect(activeStyles.background).not.toBe(inactiveStyles.background);
    expect(activeStyles.borderColor).not.toBe(inactiveStyles.borderColor);
    expect(radioStyles.background).toContain('radial-gradient');
    expect(radioStyles.borderColor).not.toBe(inactiveStyles.borderColor);
  });

  test('opens course management tabs for content, coauthors, requests and invitations', async ({ page }) => {
    await gotoApp(page, '/courses/course-1');

    await expect(page.getByRole('heading', { name: 'React для преподавателей' })).toBeVisible();
    await expect(page.getByText('Модуль 1: Основы React')).toBeVisible();
    await expect(page.getByText('Компоненты и props')).toBeVisible();

    await page.getByRole('button', { name: /Соавторы/ }).click();
    await expect(page.getByRole('heading', { name: 'Соавторы курса' })).toBeVisible();
    await expect(page.getByText('Мария Кузнецова')).toBeVisible();

    await page.getByRole('button', { name: /Запросы/ }).click();
    await expect(page.getByRole('heading', { name: 'Запросы на запись' })).toBeVisible();
    await expect(page.getByText('student@example.com')).toBeVisible();

    await page.getByRole('button', { name: 'Приглашения' }).click();
    await expect(page.getByRole('heading', { name: 'Приглашения' })).toBeVisible();
    await expect(page.getByText('invite-token')).toBeVisible();

    await page.getByRole('button', { name: 'Запись студентов' }).click();
    await expect(page.getByRole('heading', { name: 'Запись студентов' })).toBeVisible();
    await expect(page.getByText('Записать по email')).toBeVisible();
  });

  test('opens standalone test creation and AI suggestions', async ({ page }) => {
    await gotoApp(page, '/my-tests');

    await expect(page.getByRole('heading', { name: 'Мои тесты и опросы' })).toBeVisible();
    await page.getByRole('button', { name: '+ Создать тест / опрос' }).click();
    await page.getByPlaceholder('Введите название').fill('React контроль');
    await page.getByRole('button', { name: /Улучшить/ }).click();

    await expect(page.getByRole('button', { name: 'React: полный путь' })).toBeVisible();
    await page.getByRole('button', { name: 'React: полный путь' }).click();
    await page.getByRole('button', { name: 'Создать', exact: true }).click();

    await expect(page).toHaveURL(/\/tests\/test-new\/questions/);
  });

  test('manages groups and analytics pages', async ({ page }) => {
    await gotoApp(page, '/groups');

    await expect(page.getByRole('heading', { name: 'Группы' })).toBeVisible();
    await expect(page.getByText('221-322')).toBeVisible();
    await page.getByRole('button', { name: '+ Создать группу' }).click();
    await page.getByPlaceholder('Название группы').fill('221-323');
    await page.getByRole('button', { name: 'Создать' }).click();
    await expect(page).toHaveURL(/\/groups\/group-new/);

    await gotoApp(page, '/analytics');
    await expect(page.getByRole('heading', { name: /Аналитика/ })).toBeVisible();
    await expect(page.getByText('24').first()).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Средний балл' })).toBeVisible();
  });

  test('opens integration dashboard with domains, keys and material generator', async ({ page }) => {
    await gotoApp(page, '/integration');

    await expect(page.getByRole('heading', { name: 'Интеграция' })).toBeVisible();
    await page.getByRole('button', { name: /Домены/ }).click();
    await expect(page.getByText('example.com', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /API-ключи/ }).click();
    await expect(page.getByText('Портал кафедры')).toBeVisible();
    await page.getByRole('button', { name: /Генератор кода/ }).click();
    await page.getByRole('combobox').first().selectOption('course-1');
    await expect(page.locator('pre').filter({ hasText: '/embed/course/course-1' })).toBeVisible();
  });
});
