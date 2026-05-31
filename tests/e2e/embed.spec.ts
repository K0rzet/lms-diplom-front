import { test } from '@playwright/test';
import { expect, gotoApp, mockApi, setLightTheme } from './fixtures';

test.describe('public embed frontend', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page, 'TEACHER');
    await setLightTheme(page);
  });

  test('renders embed catalog, course and lesson pages', async ({ page }) => {
    await gotoApp(page, '/embed/catalog?apiKey=ek_demo');

    await expect(page.getByRole('heading', { name: 'Каталог курсов' })).toBeVisible();
    await page.getByRole('link', { name: /React для преподавателей/ }).click();
    await expect(page).toHaveURL(/\/embed\/course\/course-1/);
    await expect(page.getByText('24 студентов')).toBeVisible();

    await page.getByRole('link', { name: /Компоненты и props/ }).click();
    await expect(page).toHaveURL(/\/embed\/lesson\/lesson-1/);
    await expect(page.getByRole('heading', { name: 'Компоненты и props' })).toBeVisible();
    await expect(page.getByText('Конспект.pdf')).toBeVisible();
  });

  test('runs an embedded test and posts completion state', async ({ page }) => {
    await gotoApp(page, '/embed/test/test-1?apiKey=ek_demo&uid=external-1');

    await expect(page.getByRole('heading', { name: /Проверка React/ })).toBeVisible();
    await page.getByLabel('Данные от родителя').check();
    await page.getByRole('button', { name: 'Далее' }).click();
    await page.getByRole('radio', { name: 'Верно', exact: true }).check();

    const messagePromise = page.evaluate(() => new Promise((resolve) => {
      window.addEventListener('message', (event) => resolve(event.data), { once: true });
    }));
    await page.getByRole('button', { name: 'Завершить тест' }).click();

    await expect(page.getByRole('heading', { name: 'Тест завершён' })).toBeVisible();
    await expect(messagePromise).resolves.toMatchObject({
      type: 'edumind-test-complete',
      testId: 'test-1',
      answeredCount: 2,
      totalQuestions: 2,
      externalUserId: 'external-1',
    });
  });
});
