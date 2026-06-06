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

  test('keeps login page open when credentials are invalid', async ({ page }) => {
    await page.route('**/api/auth/login', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Неверный email или пароль' }),
      });
    });

    await gotoApp(page, '/login');
    await page.getByLabel('Email').fill('wrong@example.com');
    await page.getByRole('textbox', { name: 'Пароль', exact: true }).fill('wrongpass');
    await page.getByRole('button', { name: 'Войти в систему' }).click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText('Неверный email или пароль')).toBeVisible();
    await expect(page.getByLabel('Email')).toHaveValue('wrong@example.com');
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

  test('keeps register page open when registration fails', async ({ page }) => {
    await page.route('**/api/auth/register', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Email уже используется' }),
      });
    });

    await gotoApp(page, '/register');
    await page.getByLabel('Имя').fill('Иван');
    await page.getByLabel('Фамилия').fill('Смирнов');
    await page.getByRole('button', { name: /Продолжить/ }).click();
    await page.getByLabel('Email').fill('student@example.com');
    await page.getByRole('textbox', { name: 'Пароль', exact: true }).fill('demo123');
    await page.getByLabel('Подтвердите пароль').fill('demo123');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Создать аккаунт' }).click();

    await expect(page).toHaveURL(/\/register/);
    await expect(page.getByText('Email уже используется')).toBeVisible();
    await expect(page.getByLabel('Email')).toHaveValue('student@example.com');
  });
});
