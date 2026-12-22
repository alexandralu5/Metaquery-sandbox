import { expect, test, type Page } from '@playwright/test';

const editor = (page: Page) => page.getByLabel('Редактор запроса MetaQuery');
const library = (page: Page) => page.getByRole('complementary', { name: 'Библиотека' });
const result = (page: Page) => page.getByRole('region', { name: 'Результат' });
const code = (page: Page) => page.locator('.view-lines');

async function run(page: Page) {
  await page.getByRole('button', { name: 'Выполнить', exact: true }).click();
}

test('пример из каталога: таблица, JSON и дерево разбора', async ({ page }) => {
  await page.goto('/metaquery');
  await library(page)
    .getByRole('button', { name: /Три лучших рейтинга/ })
    .click();
  await run(page);
  await result(page).getByRole('tab', { name: 'Таблица' }).click();
  await expect(result(page).getByRole('row')).toHaveText([
    'namerating',
    'Олег4.8',
    'Илья4.7',
    'Анна4.5',
  ]);
  await result(page).getByRole('tab', { name: 'JSON' }).click();
  await expect(result(page).locator('pre')).toContainText('"rating": 4.8');
  await result(page).getByRole('tab', { name: 'AST' }).click();
  await expect(result(page).getByText('OrderItem')).toBeVisible();
  await result(page).getByRole('button', { name: 'Свернуть всё' }).click();
  await expect(result(page).getByText('OrderItem')).toBeHidden();
});

test('правки и сохранённый запрос переживают переключение и перезагрузку', async ({ page }) => {
  await page.goto('/metaquery');
  await editor(page).press('Control+Home');
  await page.keyboard.type('(: моя правка :) ');
  await library(page)
    .getByRole('button', { name: /Все студенты/ })
    .click();
  await expect(code(page)).not.toContainText('моя');
  await library(page)
    .getByRole('button', { name: /Студенты второго курса/ })
    .click();
  await expect(code(page)).toContainText('моя');

  await library(page).getByRole('tab', { name: 'Сохранённые' }).click();
  await library(page).getByLabel('Название запроса').fill('Мой запрос');
  await library(page).getByRole('button', { name: 'Сохранить', exact: true }).click();
  await page.reload();
  await expect(
    library(page).getByRole('button', { name: 'Мой запрос', exact: true }),
  ).toBeVisible();
  await expect(code(page)).toContainText('моя');
});

test('история показывает запуски и повторяет выбранный', async ({ page }) => {
  await page.goto('/metaquery');
  await run(page);
  await expect(result(page).locator('pre')).toContainText('Анна');
  await library(page)
    .getByRole('button', { name: /Неизвестная переменная/ })
    .click();
  await run(page);
  await expect(result(page).getByRole('alert')).toContainText('Строка 2, столбец 7');
  await expect(page.locator('.squiggly-error')).toBeVisible();

  await library(page).getByRole('tab', { name: 'История' }).click();
  const entries = library(page).getByRole('listitem');
  await expect(entries).toHaveCount(2);
  await expect(entries.first()).toContainText('Ошибка в строке 2');
  await entries.last().getByRole('button', { name: 'Повторить' }).click();
  await expect(result(page).locator('pre')).toContainText('Анна');
  await expect(entries).toHaveCount(3);
});

test('заглушка отвечает после остановки service worker браузером', async ({ page }) => {
  await page.goto('/metaquery');
  await run(page);
  await expect(result(page).locator('pre')).toContainText('Анна');
  const session = await page.context().newCDPSession(page);
  await session.send('ServiceWorker.enable');
  await session.send('ServiceWorker.stopAllWorkers');
  await library(page)
    .getByRole('button', { name: /Три лучших рейтинга/ })
    .click();
  await run(page);
  await expect(result(page).locator('pre')).toContainText('4.8');
});

test('повтор из истории и удаление открытого запроса не меняют черновик', async ({ page }) => {
  await page.goto('/metaquery');
  await run(page);
  await expect(result(page).locator('pre')).toContainText('Анна');
  const panel = library(page);
  const openDraft = async () => {
    await panel.getByRole('tab', { name: 'Сохранённые' }).click();
    await panel.getByRole('button', { name: /^Черновик/ }).click();
  };
  await openDraft();
  await editor(page).press('Control+Home');
  await page.keyboard.type('важный текст');

  await panel.getByRole('tab', { name: 'История' }).click();
  await panel.getByRole('button', { name: 'Повторить' }).click();
  await expect(result(page).locator('pre')).toContainText('Анна');
  await openDraft();
  await expect(code(page)).toContainText('важный');

  await panel.getByRole('tab', { name: 'Примеры' }).click();
  await panel.getByRole('button', { name: /Все студенты/ }).click();
  await panel.getByRole('tab', { name: 'Сохранённые' }).click();
  await panel.getByLabel('Название запроса').fill('Временный');
  await panel.getByRole('button', { name: 'Сохранить', exact: true }).click();
  await panel.getByRole('button', { name: 'Удалить' }).click();
  await expect(code(page)).toContainText('$s.Rating');
  await openDraft();
  await expect(code(page)).toContainText('важный');
});
