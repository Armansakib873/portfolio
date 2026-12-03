import { expect, test, type Page } from '@playwright/test';

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

const frames = (page: Page) =>
  page.evaluate(() => Number(document.documentElement.dataset.frames ?? 0));

test('3D world boots, swarm simulates, navigation works', async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto('/');

  // Prerendered content is in the HTML before any JS runs.
  await expect(page.locator('#root h1')).toContainText('Arman Hossen');

  const enter = page.locator('#boot-enter');
  await expect(enter).toBeVisible({ timeout: 30_000 });
  await enter.click();

  await expect.poll(() => frames(page), { timeout: 30_000 }).toBeGreaterThan(60);
  const particles = await page.evaluate(() => Number(document.documentElement.dataset.particles));
  expect(particles).toBeGreaterThan(1000);

  await page.waitForTimeout(3500);
  await page.screenshot({ path: info.outputPath('swarm-sphere.png') });

  // Pointer force field + shockwave.
  await page.mouse.move(640, 300);
  await page.mouse.move(700, 320, { steps: 8 });
  await page.mouse.click(660, 330);
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath('swarm-shockwave.png') });

  // Later demo shapes (cube, name text).
  await page.waitForTimeout(5500);
  await page.screenshot({ path: info.outputPath('swarm-cube.png') });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: info.outputPath('swarm-name.png') });

  // Keyboard navigation updates the URL.
  await page.keyboard.press('2');
  await expect(page).toHaveURL(/\/assembly$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);

  expect(errors).toEqual([]);
});

test('quality tier change resizes the swarm live', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await page.locator('#boot-enter').click({ timeout: 30_000 });
  await expect.poll(() => frames(page), { timeout: 30_000 }).toBeGreaterThan(30);

  await page.getByLabel('Quality').selectOption('low');
  await expect
    .poll(() => page.evaluate(() => document.documentElement.dataset.particles), {
      timeout: 15_000,
    })
    .toBe(String(128 * 128));
  await page.getByLabel('Quality').selectOption('high');
  await expect
    .poll(() => page.evaluate(() => document.documentElement.dataset.particles), {
      timeout: 15_000,
    })
    .toBe(String(384 * 384));
  expect(errors).toEqual([]);
});

test('simple mode shows the 2D site without a canvas', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('forge:mode', 'simple'));
  const errors = trackErrors(page);
  await page.goto('/assembly');
  await expect(page.locator('#world canvas')).toHaveCount(0);
  await page.getByRole('link', { name: 'labGenie' }).click();
  await expect(page).toHaveURL(/\/projects\/labgenie$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('labGenie');
  expect(errors).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('every page is readable', async ({ page }) => {
    for (const [path, h1] of [
      ['/', 'Md. Arman Hossen'],
      ['/skills', 'Skills'],
      ['/projects/labinv', 'LabINV'],
      ['/contact', 'Contact'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
    }
  });
});
