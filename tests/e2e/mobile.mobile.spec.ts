import { test } from '@playwright/test';
import { expect, gotoApp, mockApi, signIn } from './fixtures';

test.describe('mobile responsive shell', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page, 'TEACHER');
    await signIn(page, 'TEACHER');
  });

  test('opens mobile navigation and keeps core links accessible', async ({ page }) => {
    await gotoApp(page, '/dashboard');

    await expect(page.getByText('ФокусУма').first()).toBeVisible();
    await page.getByLabel('Меню').click();
    await expect(page.getByText('Анна Иванова')).toBeVisible();
    await expect(page.getByRole('link', { name: /Курсы/ })).toBeVisible();
    await page.getByRole('link', { name: /Курсы/ }).click();
    await expect(page).toHaveURL(/\/courses/);
  });
});
