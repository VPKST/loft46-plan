import { expect, test } from '@playwright/test';

test('a shared room link opens at eye level and W moves the visitor', async ({ page }) => {
  const wall = (id: string, x: number, y: number, x2: number, y2: number) => ({
    id, start: { x, y }, end: { x: x2, y: y2 }, thickness: 10, height: 300
  });
  const door = (id: string, wallId: string) => ({
    id, wallId, position: 0.5, width: 90, height: 210, type: 'opening'
  });
  await page.route('**/loft/loft46.openplan.json', route => route.fulfill({ json: {
    id: 'walk-test', floors: [{ id: 'floor', walls: [
      wall('near', 0, 0, 0, 500), wall('far', 900, 0, 900, 500),
      wall('north', 0, 0, 900, 0), wall('south', 0, 500, 900, 500)
    ], doors: [door('to-hall', 'near'), door('to-kitchen', 'far')] }]
  } }));
  await page.addInitScript(() => {
    const events = new EventTarget();
    Object.assign(window, { __THREE_DEVTOOLS__: events });
    events.addEventListener('observe', event => {
      const scene = (event as CustomEvent).detail;
      if (scene.isScene) scene.onBeforeRender = (_renderer: unknown, _scene: unknown, camera: { position: { x: number } }) => {
        Object.assign(window, { visitorX: camera.position.x });
      };
    });
  });
  await page.goto('/view/?room=hall');
  await expect(page.getByRole('button', { name: 'Прогулка', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const x = () => page.evaluate(() => (window as Window & { visitorX?: number }).visitorX);
  await expect.poll(x).toBeCloseTo(146);
  await page.getByRole('button', { name: 'Шаг вперёд' }).click();
  await expect.poll(x).toBeGreaterThanOrEqual(164);
  await page.keyboard.down('w');
  try { await expect.poll(x).toBeGreaterThan(245); }
  finally { await page.keyboard.up('w'); }
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Обзор', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
