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

test('boot converges into the core, enter builds the Core Hall', async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto('./');

  // Prerendered content is in the HTML before any JS runs.
  await expect(page.locator('#root h1')).toContainText('Arman Hossen');

  // Benchmark settles a tier, the backdrop fades, the swarm compresses into the core.
  await expect(page.locator('html')).toHaveClass(/world-ready/, { timeout: 30_000 });
  await expect(page.locator('#boot-log')).toContainText('GPU PROFILE');
  const enter = page.locator('#boot-enter');
  await expect(enter).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: info.outputPath('boot-converged.png') });

  await enter.click();
  await expect.poll(() => frames(page), { timeout: 30_000 }).toBeGreaterThan(60);
  const particles = await page.evaluate(() => Number(document.documentElement.dataset.particles));
  expect(particles).toBeGreaterThan(1000);
  expect(await page.evaluate(() => document.documentElement.dataset.tier)).toMatch(
    /high|medium|low/,
  );

  await page.mouse.move(5, 5); // keep the cursor force field away from the text
  await page.waitForTimeout(4500);
  await page.screenshot({ path: info.outputPath('hub.png') });

  // Core pulse (Space) rolls a shockwave + floor ripple through the hall.
  await page.keyboard.press('Space');
  await page.waitForTimeout(450);
  await page.screenshot({ path: info.outputPath('hub-pulse.png') });

  // Clicking the core also pulses.
  await page.waitForTimeout(1500);
  await page.mouse.click(640, 330);

  // Keyboard navigation updates the URL.
  await page.keyboard.press('2');
  await expect(page).toHaveURL(/\/assembly$/);
  await page.goBack();
  await expect(page).toHaveURL(/(:\d+|\/portfolio)\/$/);

  expect(errors).toEqual([]);
});

test('quality tier change resizes the swarm live', async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto('./');
  await page.locator('#boot-enter').click({ timeout: 40_000 });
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
  await page.mouse.move(5, 5);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: info.outputPath('hub-high-tier.png') });
  expect(errors).toEqual([]);
});

test('simple mode shows the 2D site without a canvas', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('forge:mode', 'simple'));
  const errors = trackErrors(page);
  await page.goto('./assembly');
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
      ['./', 'Md. Arman Hossen'],
      ['./skills', 'Skills'],
      ['./projects/labinv', 'LabINV'],
      ['./contact', 'Contact'],
    ] as const) {
      // Relative paths so they resolve under the base (/portfolio/ on Pages).
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(h1);
    }
  });
});
