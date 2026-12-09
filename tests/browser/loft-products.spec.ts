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

test('each furniture alternative opens its scene and two scenes can be compared', async ({ page }) => {
  await page.goto('/products/room.html?product=family200&v=bench-family-mareon&compare=bench-wotan-markus');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('img.scene')).toHaveCount(2);
  await expect(dialog.locator('.panel').first().getByRole('heading', { name: /Семья/ })).toBeVisible();
  await expect(dialog.locator('.panel').last().getByRole('heading', { name: /Маркус/ })).toBeVisible();
  await expect(dialog.locator('.panel').first().getByRole('link', { name: /Мареон/ })).toHaveAttribute('href', /^https:/);
  await page.getByLabel('Сравнить с другим кадром').selectOption('');
  await expect(dialog.locator('img.scene')).toHaveCount(1);
  await page.getByRole('button', { name: 'Закрыть' }).click();
  await expect(page.getByLabel('Предмет', { exact: true })).toHaveValue('family200');
  await expect(page.locator('.tile').first()).toHaveAttribute('data-scene', 'bench-family-front');
  await page.getByLabel('Предмет', { exact: true }).selectOption('brown120-used');
  await expect(page.locator('.tile').first()).toContainText('Есть предметы по описанию');
});


test('current photo variants keep the chosen wall and curtain treatment', async ({page}) => {
  await page.goto('/concepts/?photo=bench-front-vienna-plain');
  await expect(page.locator('[data-photo-fit]')).toHaveAttribute('data-photo-fit','bench-front-vienna');
  await expect(page.getByRole('button',{name:'Со стволами'})).toHaveCount(0);
  await page.goto('/products/room.html?v=window-drapes-open&compare=window-drapes-closed');
  const dialog=page.getByRole('dialog');
  await expect(dialog.locator('img.scene')).toHaveCount(2);
  await expect(dialog.getByText(/Готовая длина IRIS/)).toBeVisible();
  await page.goto('/products/index.html?q=BEROSSI');
  await expect(page.getByText('Отложено по решению владельца')).toBeVisible();
  await expect(page.getByRole('link',{name:'На фото лофта'})).toHaveCount(0);
});

test('the direct vestibule view opens the empty room before furnishing', async ({page}) => {
  await page.goto('/products/room.html?v=entry-base');
  const dialog=page.getByRole('dialog');
  await expect(dialog.getByRole('heading',{name:'Тамбур после снятия реек'})).toBeVisible();
  await expect(dialog.locator('img.scene')).toHaveAttribute('src',/room-fits\/full\/entry-base\.webp$/);
  await expect(dialog.locator('.items a')).toHaveCount(0);
});

test('winter vestibule photos and seller previews are bundled with the published page', async ({ page }) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => route.abort());
  await page.goto('/products/index.html');
  await page.getByRole('link', { name: 'Тамбур зимой' }).click();
  await expect(page.getByRole('heading', { name: 'Тамбур зимой' })).toBeVisible();
  for (const angle of ['seat', 'street', 'hall']) {
    const views = page.locator('#' + angle + ' img.fit');
    await expect(views).toHaveCount(2);
    for (const view of await views.all()) {
      await view.scrollIntoViewIfNeeded();
      await expect.poll(() => view.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
  }
  const firstProduct = page.locator('#goods .item').first();
  await firstProduct.scrollIntoViewIfNeeded();
  await expect.poll(() => firstProduct.locator('img').evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(firstProduct.getByRole('link', { name: 'Карточка товара' })).toHaveAttribute('href', /market\.yandex\.ru\/card\//);
});

test('washroom fittings and the entry trim open directly with local photos', async ({page,request}) => {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => route.abort());
  await page.goto('/products/index.html');
  await page.getByRole('link',{name:'Санузел',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Санузел лофта'})).toBeVisible();
  for(const id of ['basin','toilet','boiler','service']){
    const pair=page.locator('#'+id+' figure img');
    await expect(pair).toHaveCount(2);
    for(const frame of await pair.all()){
      await frame.scrollIntoViewIfNeeded();
      await expect.poll(()=>frame.evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
  }
  for(const id of ['capsule','leron','prostor','shelf','shutter','metal','tech','gunnar']){
    const card=page.locator('#item-'+id);
    await expect(card.getByRole('link',{name:'Карточка товара ↗'})).toHaveAttribute('href',/^https:/);
    const src=await card.locator('img').getAttribute('src');
    expect((await request.get('/products/'+src)).ok()).toBe(true);
  }
  const link=page.locator('#basin figure').last().getByRole('link',{name:/в 3D/});
  await expect(link).toHaveAttribute('href',/p.wc-mirror=prostor-50/);
  await page.getByRole('link',{name:'← Тамбур и отделка двери'}).click();
  await expect(page).toHaveURL(/entrance\.html#trim$/);
  await expect(page.locator('#trim').getByRole('heading',{name:'Наличник Брус-Ок'})).toBeVisible();
  await expect.poll(()=>page.locator('#trim figure img').evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});
