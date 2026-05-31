import { test } from '@playwright/test';
import { expect, gotoApp, mockApi, signIn, setLightTheme } from './fixtures';

test.describe('visual regression screenshots', () => {
  test('login page light theme', async ({ page }) => {
    await mockApi(page, 'TEACHER');
    await setLightTheme(page);

    await gotoApp(page, '/login');
    await expect(page).toHaveScreenshot('login-page-light.png', { fullPage: true });
  });

  test('teacher dashboard light theme', async ({ page }) => {
    await mockApi(page, 'TEACHER');
    await signIn(page, 'TEACHER');

    await gotoApp(page, '/dashboard');
    await page.waitForTimeout(350);
    await expect(page).toHaveScreenshot('teacher-dashboard-light.png', { fullPage: true });
  });

  test('course management light theme', async ({ page }) => {
    await mockApi(page, 'TEACHER');
    await signIn(page, 'TEACHER');

    await gotoApp(page, '/courses/course-1');
    await page.waitForTimeout(350);
    await expect(page).toHaveScreenshot('course-management-light.png', { fullPage: true });
  });

  test('student test result light theme', async ({ page }) => {
    await mockApi(page, 'STUDENT');
    await signIn(page, 'STUDENT');

    await gotoApp(page, '/tests/attempt-1/results');
    await page.waitForTimeout(350);
    await expect(page).toHaveScreenshot('student-test-result-light.png', { fullPage: true });
  });

  test('integration dashboard light theme', async ({ page }) => {
    await mockApi(page, 'TEACHER');
    await signIn(page, 'TEACHER');

    await gotoApp(page, '/integration');
    await page.waitForTimeout(350);
    await expect(page).toHaveScreenshot('integration-dashboard-light.png', { fullPage: true });
  });

  test('embed catalog light theme', async ({ page }) => {
    await mockApi(page, 'TEACHER');
    await setLightTheme(page);

    await gotoApp(page, '/embed/catalog?apiKey=ek_demo');
    await page.waitForTimeout(350);
    await expect(page).toHaveScreenshot('embed-catalog-light.png', { fullPage: true });
  });
});
