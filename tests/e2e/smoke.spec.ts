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

const stationLabel = (page: Page) => page.locator('#hud-station');

async function enterWorld(page: Page) {
  await page.locator('#boot-enter').click({ timeout: 40_000 });
  await expect.poll(() => frames(page), { timeout: 30_000 }).toBeGreaterThan(30);
}

test('every station is reachable by HUD, wheel and Esc', async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto('./');
  await enterWorld(page);

  // HUD nav → flight with warp streaks + transit banner.
  await page.getByRole('button', { name: /^Projects/ }).click();
  await expect(page.locator('.transit-banner')).toBeVisible();
  await page.waitForTimeout(800);
  await page.screenshot({ path: info.outputPath('transit.png') });
  await expect(stationLabel(page)).toHaveText('ASSEMBLY LINE', { timeout: 5000 });
  await expect(page).toHaveURL(/\/assembly$/);
  // The station's own floating label is shown (near); far ones are hidden.
  await expect(
    page.locator('.station-label:not(.far)', { hasText: 'ASSEMBLY LINE' }),
  ).toBeVisible();
  await expect(page.locator('.station-label:not(.far)', { hasText: 'ARCHIVE' })).toHaveCount(0);
  await page.mouse.move(5, 5);
  await page.waitForTimeout(2000);
  await page.screenshot({ path: info.outputPath('assembly.png') });

  // Wheel → next station.
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 120);
  await expect(stationLabel(page)).toHaveText('SCHEMATICS', { timeout: 5000 });
  await expect(page).toHaveURL(/\/skills$/);

  // Wheel again → next station (arrows switch items at content stations).
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 120);
  await expect(stationLabel(page)).toHaveText('ARCHIVE', { timeout: 5000 });
  await expect(page).toHaveURL(/\/about$/);

  // HUD nav button.
  await page.getByRole('button', { name: /^Contact/ }).click();
  await expect(stationLabel(page)).toHaveText('COMMS', { timeout: 5000 });
  await expect(page).toHaveURL(/\/contact$/);

  // Esc → back to the core.
  await page.keyboard.press('Escape');
  await expect(stationLabel(page)).toHaveText('CORE HALL', { timeout: 5000 });

  // Browser back retraces the history.
  await page.goBack();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(stationLabel(page)).toHaveText('COMMS', { timeout: 5000 });

  expect(errors).toEqual([]);
});

test('deep link boots straight into its station', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./contact');
  await expect(page.locator('#root h1')).toHaveText('Contact');
  await enterWorld(page);
  await expect(stationLabel(page)).toHaveText('COMMS');
  expect(errors).toEqual([]);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('flights become quick cuts', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('./');
    await enterWorld(page);
    const t0 = Date.now();
    await page.getByRole('button', { name: /^Contact/ }).click();
    await expect(stationLabel(page)).toHaveText('COMMS', { timeout: 3000 });
    expect(Date.now() - t0).toBeLessThan(1500);
    await expect(page).toHaveURL(/\/contact$/);
    expect(errors).toEqual([]);
  });
});

const card = (page: Page) => page.locator('.project-card');

test('assembly line: arms build each project, switching and detail panel work', async ({
  page,
}, info) => {
  const errors = trackErrors(page);
  await page.goto('./');
  await enterWorld(page);
  await page.getByRole('button', { name: /^Projects/ }).click();
  await expect(stationLabel(page)).toHaveText('ASSEMBLY LINE', { timeout: 5000 });

  // Mid-build: arms working, beams on, card says BUILDING.
  await expect(card(page)).toContainText('labGenie');
  await expect(card(page)).toContainText('BUILDING');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(2200);
  await page.screenshot({ path: info.outputPath('building.png') });
  await expect(card(page)).toContainText('BUILD COMPLETE', { timeout: 8000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: info.outputPath('built.png') });

  // Arrow → next project; fast switching settles on the last one.
  await page.keyboard.press('ArrowRight');
  await expect(card(page)).toContainText('LabINV');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await expect(card(page)).toContainText('LabRoster');
  await expect(card(page)).toContainText('BUILD COMPLETE', { timeout: 10_000 });

  // Explore → camera pushes in, panel opens, URL follows.
  await card(page)
    .getByRole('button', { name: /explore/i })
    .click();
  const panel = page.locator('.project-panel');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('LabRoster');
  await expect(page).toHaveURL(/\/projects\/labroster$/);
  await page.waitForTimeout(1600);
  await page.screenshot({ path: info.outputPath('detail.png') });

  // Next inside the panel updates URL and content.
  await panel.getByRole('button', { name: /Next/ }).click();
  await expect(page).toHaveURL(/\/projects\/mealcalpro$/);
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('MealCalPro');

  // Esc closes the panel back to the Assembly Line.
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(page).toHaveURL(/\/assembly$/);
  await expect(card(page)).toContainText('MealCalPro');

  expect(errors).toEqual([]);
});

test('deep link to a project opens its panel after enter', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./projects/labinv');
  await enterWorld(page);
  await expect(page.locator('.project-panel h2')).toHaveText('LabINV');
  expect(errors).toEqual([]);
});

test('simple mode can switch back to 3D', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('forge:mode', 'simple');
      sessionStorage.setItem('seeded', '1');
    }
  });
  const errors = trackErrors(page);
  await page.goto('./skills');
  await expect(page.locator('#world canvas')).toHaveCount(0);
  await page.getByRole('button', { name: /switch to 3d/i }).click();
  await expect(page.locator('#world canvas')).toHaveCount(1, { timeout: 15_000 });
  await expect(stationLabel(page)).toHaveText('SCHEMATICS', { timeout: 15_000 });
  await expect(page.getByRole('button', { name: /switch to 3d/i })).toBeHidden();
  expect(errors).toEqual([]);
});

const stationCard = (page: Page) => page.locator('.station-card');

test('schematics, archive and comms show real content with item switching', async ({
  page,
}, info) => {
  const errors = trackErrors(page);
  await page.goto('./');
  await enterWorld(page);

  // SCHEMATICS: skill groups morph on ←/→.
  await page.keyboard.press('3');
  await expect(stationLabel(page)).toHaveText('SCHEMATICS', { timeout: 5000 });
  await expect(stationCard(page).locator('h2')).toHaveText('Laboratory Medicine');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(2200);
  await page.screenshot({ path: info.outputPath('schematics.png') });
  await page.keyboard.press('ArrowRight');
  await expect(stationCard(page).locator('h2')).toHaveText('Lab Instruments');
  await page.keyboard.press('ArrowRight');
  await expect(stationCard(page)).toContainText('TypeScript');
  await page.waitForTimeout(2400);
  await page.screenshot({ path: info.outputPath('schematics-brackets.png') });

  // ARCHIVE: helix timeline; ←/→ and the card's › button step entries.
  await page.keyboard.press('4');
  await expect(stationLabel(page)).toHaveText('ARCHIVE', { timeout: 5000 });
  await expect(stationCard(page)).toContainText('Aurora Specialized Hospital');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(2400);
  await page.screenshot({ path: info.outputPath('archive.png') });
  await stationCard(page).getByRole('button', { name: 'Next' }).click();
  await expect(stationCard(page)).toContainText('labGenie · LabINV · LabRoster');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(stationCard(page)).toContainText('Institute of Health Technology');

  // COMMS: channel icons; TRANSMIT links are real.
  await page.keyboard.press('5');
  await expect(stationLabel(page)).toHaveText('COMMS', { timeout: 5000 });
  await expect(stationCard(page).locator('h2')).toHaveText('Email');
  await expect(stationCard(page).getByRole('link', { name: /Transmit/ })).toHaveAttribute(
    'href',
    /^mailto:/,
  );
  await page.mouse.move(5, 5);
  await page.waitForTimeout(2200);
  await page.screenshot({ path: info.outputPath('comms.png') });
  await page.keyboard.press('ArrowRight');
  await expect(stationCard(page).locator('h2')).toHaveText('GitHub');
  const gh = stationCard(page).getByRole('link', { name: /Transmit/ });
  await expect(gh).toHaveAttribute('href', 'https://github.com/Armansakib873');
  await expect(gh).toHaveAttribute('target', '_blank');

  expect(errors).toEqual([]);
});

const audioState = (page: Page) =>
  page.evaluate(() => document.documentElement.dataset.audio ?? 'none');

test('sound: silent until a gesture, toggle persists across reloads', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./');
  // World is loaded and waiting at the boot screen: no AudioContext yet.
  await expect(page.locator('#boot-enter')).toBeVisible({ timeout: 40_000 });
  expect(await audioState(page)).toBe('locked');

  // ENTER is a gesture: context exists, but sound is off by default.
  await enterWorld(page);
  await expect.poll(() => audioState(page)).toBe('off');

  await page.getByRole('button', { name: /Sound: Off/ }).click();
  await expect.poll(() => audioState(page)).toBe('running');
  // Exercise the voices: pulse, transit whoosh, item blip. Blur first: Space on
  // the still-focused Sound button would (correctly) toggle it back off.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Space');
  await page.keyboard.press('5');
  await expect(stationLabel(page)).toHaveText('COMMS', { timeout: 5000 });
  await page.keyboard.press('ArrowRight');

  // Reload: preference remembered, but still no sound before the next gesture.
  await page.reload();
  await expect(page.locator('#boot-enter')).toBeVisible({ timeout: 40_000 });
  expect(await audioState(page)).toBe('locked');
  await enterWorld(page);
  await expect.poll(() => audioState(page)).toBe('running');
  await expect(page.getByRole('button', { name: /Sound: On/ })).toBeVisible();

  expect(errors).toEqual([]);
});

test.describe('accessibility', () => {
  test('without WebGL the 2D site is served and fully usable', async ({ page }) => {
    await page.addInitScript(() => {
      // Simulate a browser with no WebGL2 at all.
      delete (window as { WebGL2RenderingContext?: unknown }).WebGL2RenderingContext;
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...rest: unknown[]
      ) {
        if (type.startsWith('webgl')) return null;
        return (orig as (...a: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof orig;
    });
    const errors = trackErrors(page);
    await page.goto('./');
    await expect(page.locator('html')).toHaveClass(/simple/);
    await expect(page.locator('#world canvas')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /switch to 3d/i })).toHaveCount(0);
    await page.getByRole('link', { name: 'View projects' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Projects');
    expect(errors).toEqual([]);
  });

  test('2D site works by keyboard alone', async ({ page }) => {
    await page.goto('./?mode=simple');
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveText('Skip to content');
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
    // Reach the Skills nav link and follow it.
    await page.locator('nav[aria-label="Main"] a', { hasText: 'Skills' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Skills');
    await expect(page).toHaveURL(/\/skills/);
  });

  test('3D mode: skip link first, focus never lands on hidden content', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('#boot-enter')).toBeVisible({ timeout: 40_000 });
    // ENTER is auto-focused when ready; Skip 3D is the only control before it.
    await expect(page.locator('#boot-enter')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator(':focus')).toHaveText(/Skip 3D/);
    await expect(page.locator(':focus')).toBeVisible();
    await page.locator('#boot-enter').click();
    await expect.poll(() => frames(page), { timeout: 30_000 }).toBeGreaterThan(30);
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      // Wrapping to the browser toolbar (body) is fine; hidden 2D content is not.
      const inHidden = await page.evaluate(() => !!document.activeElement?.closest('#root'));
      expect(inHidden).toBe(false);
    }
  });
});
