import { expect, test } from '@playwright/test';

test('сервер YADRO выполняет все примеры каталога', async ({ page }) => {
  await page.goto('/metaquery');
  const library = page.getByRole('complementary', { name: 'Библиотека' });
  const groups = library.getByRole('region');
  await expect(groups.first()).toBeVisible();
  for (const group of await groups.all()) {
    const isErrorGroup = (await group.getAttribute('aria-label')) === 'Ошибки';
    for (const example of await group.getByRole('button').all()) {
      await example.click();
      const pending = page.waitForResponse('**/api/v1/query');
      await page.getByRole('button', { name: 'Выполнить', exact: true }).click();
      const response = await pending;
      expect(response.status(), await example.innerText()).toBe(isErrorGroup ? 422 : 200);
    }
  }
});
