import { test, expect } from '@playwright/test';

test('seller photos, product filters and room fittings stay associated with the selected item', async ({ page, request }) => {
  // The catalog must stay usable if a seller changes their CDN or removes an image.
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => route.abort());
  await page.goto('/products/index.html');
  const cards = page.locator('article[data-product]');
  const catalog = await request.get('/products/catalog.json');
  const total = (await catalog.json()).products.length;
  await expect(cards).toHaveCount(total);
  await expect(cards.first()).toHaveAttribute('data-product', 'ash198');
  await expect(page.getByText('Ваше фото зоны')).toHaveCount(0);
  await expect(page.locator('.units')).toHaveCount(0);

  await page.getByLabel('Зона', { exact: true }).selectOption('Хранение у ниши');
  await expect(cards).toHaveCount(6);
  await expect(page).toHaveURL(/zone=/);
  await page.reload();
  await expect(cards).toHaveCount(6);
  const cabinet = page.locator('[data-product="ash198"]');
  await cabinet.getByRole('button', { name: 'Все фото товара' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Внутри' }).click();
  await expect(dialog.getByRole('button', { name: 'Внутри' })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.getByRole('link', { name: 'Три запасных стула в шкафу' })).toHaveAttribute('href', /photo=wall-tall-/);
  await dialog.getByRole('button', { name: 'Закрыть' }).click();

  await page.getByLabel('Поиск', { exact: true }).fill('НесуществующийАртикул');
  await expect(cards).toHaveCount(0);
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
  await expect(cards).toHaveCount(total);
  await page.getByLabel('Поиск', { exact: true }).fill('00962');
  await expect(cards).toHaveCount(1);
  await expect(cards.getByRole('link', { name: /заглушка/ })).toHaveAttribute('href', /1200h780/);
  await page.getByLabel('Поиск', { exact: true }).fill('');
  await page.getByRole('checkbox', { name: /С примеркой/ }).check();
  await expect(cards.first().getByRole('link', { name: 'На фото лофта' })).toHaveAttribute('href', /photo=wall-tall-step/);
  await expect(cards.getByRole('link', { name: 'На фото лофта' })).toHaveCount(await cards.count());
});
