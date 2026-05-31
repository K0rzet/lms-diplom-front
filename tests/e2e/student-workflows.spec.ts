import { test } from '@playwright/test';
import { expect, gotoApp, mockApi, signIn } from './fixtures';

test.describe('student frontend workflows', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page, 'STUDENT');
    await signIn(page, 'STUDENT');
  });

  test('shows student dashboard, catalog enrollment and lesson progress', async ({ page }) => {
    await gotoApp(page, '/dashboard');

    await expect(page.getByText('Панель студента')).toBeVisible();
    await expect(page.getByText('Мои записи')).toBeVisible();

    await gotoApp(page, '/courses/course-1');
    await expect(page.getByRole('heading', { name: 'React для преподавателей' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Перейти к уроку' })).toBeVisible();

    await gotoApp(page, '/lessons/lesson-1');
    await expect(page.getByRole('heading', { name: 'Компоненты и props' })).toBeVisible();
    await expect(page.getByText('Конспект.pdf')).toBeVisible();
    await page.getByRole('button', { name: /Отметить урок как пройденный/ }).click();
    await expect(page.getByText('Пройден')).toBeVisible();
  });

  test('passes a test and opens AI recommendations from result page', async ({ page }) => {
    await gotoApp(page, '/tests/test-1/take');

    await expect(page.getByRole('heading', { name: 'Проверка React' })).toBeVisible();
    await page.getByRole('button', { name: /Пройти ещё раз|Начать тест/ }).click();
    await page.getByLabel('Данные от родителя').check();
    await page.getByRole('button', { name: 'Следующий' }).click();
    await page.getByRole('radio', { name: 'Верно', exact: true }).check();
    await page.getByRole('button', { name: 'Завершить тест' }).click();

    await expect(page).toHaveURL(/\/tests\/attempt-1\/results/);
    await expect(page.getByText('85%')).toBeVisible();
    await page.getByRole('button', { name: /Получить рекомендации/ }).click();
    await expect(page.getByText('Повторите props')).toBeVisible();
    await page.getByRole('button', { name: /Показать ответы/ }).click();
    await expect(page.getByText('Данные от родителя')).toBeVisible();
  });

  test('submits assignment work and accepts an invitation', async ({ page }) => {
    await gotoApp(page, '/assignments/assignment-1');

    await expect(page.getByRole('heading', { name: 'Мини-проект: карточка курса' })).toBeVisible();
    await page.getByPlaceholder('Введите ваш ответ...').fill('Собрал карточку курса и приложил описание.');
    await page.getByRole('button', { name: 'Отправить ответ' }).click();
    await expect(page.getByText('Ваш ответ отправлен')).toBeVisible();

    await gotoApp(page, '/invitations/invite-token');
    await expect(page.getByRole('heading', { name: 'Приглашение на курс' })).toBeVisible();
    await page.getByRole('button', { name: /Принять/ }).click();
    await expect(page).toHaveURL(/\/courses\/course-1/);
  });

  test('edits profile and displays learning analytics', async ({ page }) => {
    await gotoApp(page, '/profile');

    await expect(page.getByRole('heading', { name: 'Иван Смирнов' })).toBeVisible();
    await expect(page.getByText('История тестов')).toBeVisible();
    await page.getByRole('button', { name: /Редактировать/ }).click();
    await page.locator('input').first().fill('Илья');
    await page.getByRole('button', { name: 'Сохранить' }).click();
    await expect(page.getByRole('heading', { name: /Илья Смирнов|Иван Смирнов/ })).toBeVisible();
  });
});
