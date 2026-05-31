import { test } from '@playwright/test';
import { expect, mockApi } from './fixtures';

test.describe('privacy and cookie controls', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page);
  });

  test('rejects all cookies and clears optional browser storage', async ({ page, context }) => {
    await page.goto('/login?theme=light');

    await expect(page.getByRole('heading', { name: 'Добро пожаловать!' })).toBeVisible();
    await expect(page.getByLabel('Настройки cookie')).toBeVisible();
    await expect(await context.cookies()).toEqual([]);
    await expect.poll(() => page.evaluate(() => document.cookie)).toBe('');

    await page.evaluate(() => {
      document.cookie = 'legacy_cookie=1; path=/; SameSite=Lax';
      document.cookie = 'legacy_path_cookie=1; path=/login; SameSite=Lax';
      window.localStorage.setItem('themePreference', 'dark');
      window.localStorage.setItem('create-course-ai-draft-v1', '{"title":"draft"}');
    });
    await expect.poll(() => page.evaluate(() => document.cookie)).toContain('legacy_cookie=1');

    await page.getByRole('button', { name: 'Отклонить все cookie' }).click();

    await expect(await context.cookies()).toEqual([]);
    await expect.poll(() => page.evaluate(() => document.cookie)).toBe('');
    await expect.poll(() => page.evaluate(() => window.localStorage.getItem('themePreference'))).toBeNull();
    await expect.poll(() => page.evaluate(() => window.localStorage.getItem('create-course-ai-draft-v1'))).toBeNull();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const raw = window.localStorage.getItem('focusuma_cookie_consent');
          return raw ? JSON.parse(raw).functional : null;
        }),
      )
      .toBe(false);
  });

  test('does not create browser cookies before or after saving settings', async ({ page, context }) => {
    await page.goto('/login?theme=light');

    await expect(page.getByRole('heading', { name: 'Добро пожаловать!' })).toBeVisible();
    await expect(page.getByLabel('Настройки cookie')).toBeVisible();
    await expect(await context.cookies()).toEqual([]);
    await expect.poll(() => page.evaluate(() => document.cookie)).toBe('');

    await page.getByRole('button', { name: 'Настроить' }).click();
    await expect(page.getByRole('heading', { name: 'Настройки конфиденциальности' })).toBeVisible();
    await page.getByRole('button', { name: 'Сохранить настройки' }).click();

    await expect(await context.cookies()).toEqual([]);
    await expect.poll(() => page.evaluate(() => document.cookie)).toBe('');
  });

  test('requires personal data consent on registration', async ({ page }) => {
    await page.goto('/register?theme=light');

    await page.getByLabel('Имя').fill('Иван');
    await page.getByLabel('Фамилия').fill('Смирнов');
    await page.getByRole('button', { name: /Продолжить/ }).click();
    await page.getByLabel('Email').fill('student@example.com');
    await page.getByRole('textbox', { name: 'Пароль', exact: true }).fill('demo123');
    await page.getByLabel('Подтвердите пароль').fill('demo123');
    await page.getByRole('button', { name: 'Создать аккаунт' }).click();

    await expect(page.getByText('Подтвердите согласие на обработку персональных данных')).toBeVisible();
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Создать аккаунт' }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
