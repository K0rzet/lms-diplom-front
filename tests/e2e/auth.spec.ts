import { test } from '@playwright/test';
import { expect, gotoApp, mockApi, setLightTheme } from './fixtures';

test.describe('authentication and guest routing', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page);
    await setLightTheme(page);
  });

  test('redirects protected pages to login for guests', async ({ page }) => {
    await gotoApp(page, '/dashboard');

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: 'Добро пожаловать!' })).toBeVisible();
  });

  test('logs in and opens the teacher dashboard', async ({ page }) => {
    await gotoApp(page, '/login');

    await page.getByLabel('Email').fill('teacher@example.com');
    await page.getByRole('textbox', { name: 'Пароль', exact: true }).fill('demo123');
    await page.getByRole('button', { name: 'Войти в систему' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /Добро пожаловать, Анна/ })).toBeVisible();
    await expect(page.getByText('Панель преподавателя')).toBeVisible();
  });

  test('registers a student through the two-step form', async ({ page }) => {
    await gotoApp(page, '/register');

    await page.getByLabel('Имя').fill('Иван');
    await page.getByLabel('Фамилия').fill('Смирнов');
    await page.getByRole('button', { name: /Продолжить/ }).click();
    await page.getByLabel('Email').fill('student@example.com');
    await page.getByRole('textbox', { name: 'Пароль', exact: true }).fill('demo123');
    await page.getByLabel('Подтвердите пароль').fill('demo123');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Создать аккаунт' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('Панель студента')).toBeVisible();
  });
});
