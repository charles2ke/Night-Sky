import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = 'test-results/screenshots';

// Photographs live on Wikimedia Commons; stub them so the page renders offline.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

test.beforeEach(async ({ page }) => {
  await page.route('**/commons.wikimedia.org/**', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL })
  );
  await page.goto('/galaxies.html');
  await expect(page.locator('#galaxy-grid .galaxy-card').first()).toBeVisible();
});

test('highlights the Milky Way and lists the other known galaxies', async ({ page }) => {
  const home = page.locator('#milky-way');
  await expect(home.locator('h2')).toHaveText('The Milky Way');
  await expect(home).toContainText('Sagittarius A*');
  await expect(home).toContainText('Barred spiral');

  const cards = page.locator('#galaxy-grid .galaxy-card');
  await expect(cards).toHaveCount(15);
  await expect(page.locator('#andromeda')).toContainText('Messier 31');
  await expect(page.locator('#status')).toBeHidden();

  await page.screenshot({ path: `${SCREENSHOT_DIR}/galaxies.png`, fullPage: true });
});

test('every gallery entry has an image with alt text and a credited licence', async ({ page }) => {
  const figures = page.locator('.shot');
  expect(await figures.count()).toBeGreaterThan(15);

  for (const figure of await figures.all()) {
    const img = figure.locator('img');
    await expect(img).toHaveAttribute('alt', /.{20,}/);
    await expect(img).toHaveAttribute('src', /commons\.wikimedia\.org/);
    await expect(figure.locator('.credit a')).toHaveCount(2);
  }
});

test('the pages link to each other', async ({ page }) => {
  await page.click('.site-nav a[href="./index.html"]');
  await expect(page.locator('.masthead h1')).toHaveText('Night Sky');
  await page.click('.site-nav a[href="./galaxies.html"]');
  await expect(page.locator('.masthead h1')).toHaveText('Galaxies');
});

test('every galaxy is a collapsible section that starts closed', async ({ page }) => {
  const card = page.locator('#andromeda');
  await expect(card).toHaveJSProperty('open', false);
  await expect(card.locator('.galaxy-card-body')).toBeHidden();

  await card.locator('summary').click();
  await expect(card).toHaveJSProperty('open', true);
  await expect(card.locator('.galaxy-card-body')).toBeVisible();

  // The Milky Way is collapsible too, but opens by default.
  const home = page.locator('#milky-way details');
  await expect(home).toHaveJSProperty('open', true);
  await home.locator('summary').click();
  await expect(home).toHaveJSProperty('open', false);
});

test('the search bar opens a galaxy and scrolls to it', async ({ page }) => {
  await expect(page.locator('#galaxy-options option')).toHaveCount(16);

  await page.fill('#galaxy-search-input', 'Sombrero Galaxy');
  await page.click('#galaxy-search button[type="submit"]');

  const card = page.locator('#sombrero');
  await expect(card).toHaveJSProperty('open', true);
  await expect(card.locator('.galaxy-card-body')).toBeInViewport();
  await expect(page.locator('.search-message')).toHaveText('');

  await page.fill('#galaxy-search-input', 'not a galaxy');
  await page.click('#galaxy-search button[type="submit"]');
  await expect(page.locator('.search-message')).toContainText('No galaxy matches');
});

test('reports an error when the galaxy data cannot be loaded', async ({ page }) => {  await page.route('**/data/galaxies.json', (route) => route.fulfill({ status: 500, body: '' }));
  await page.goto('/galaxies.html');
  await expect(page.locator('#status')).toHaveAttribute('data-state', 'error');
});

test('shows our planets graphically under the Milky Way', async ({ page }) => {
  const section = page.locator('#solar-system');
  await expect(section.locator('h3')).toHaveText('Our planets — the Solar System');

  // Eight planets, drawn to scale and listed as cards.
  await expect(section.locator('.planet-card')).toHaveCount(8);
  await expect(section.locator('.scale-diagram .planet-disc')).toHaveCount(8);
  await expect(section.locator('.orbit-diagram .orbit-mark')).toHaveCount(8);

  // Jupiter's disc is the largest, Mercury's the smallest.
  const radii = await section
    .locator('.planet-disc')
    .evaluateAll((nodes) =>
      Object.fromEntries(nodes.map((node) => [node.dataset.planet, Number(node.getAttribute('r'))]))
    );
  expect(radii.jupiter).toBeGreaterThan(radii.saturn);
  expect(radii.mercury).toBeLessThan(radii.earth);

  const earth = page.locator('#earth');
  await earth.locator('summary').click();
  await expect(earth).toContainText('6,371 km');
  await expect(earth).toContainText('the Moon');

  // Moon counts follow NASA's latest tallies.
  const saturn = page.locator('#saturn');
  await saturn.locator('summary').click();
  await expect(saturn).toContainText('293 confirmed');

  await page.screenshot({ path: `${SCREENSHOT_DIR}/solar-system.png`, fullPage: true });
});

test('the 3D explorer rotates the selected planet and pauses for manual control', async ({ page }) => {
  const viewer = page.locator('.planet-viewer');
  const canvas = viewer.locator('canvas');
  const angle = viewer.getByRole('slider');
  const image = () => canvas.evaluate((node) => node.toDataURL());
  await viewer.getByRole('button', { name: 'Pause rotation' }).click();
  await expect(viewer.getByRole('option')).toHaveCount(8);
  await expect(canvas).toHaveAccessibleName('3D model of Saturn');
  const saturn = await image();
  await viewer.screenshot({ path: `${SCREENSHOT_DIR}/planet-viewer.png` });

  await viewer.getByRole('combobox').selectOption('earth');
  await expect(canvas).toHaveAccessibleName('3D model of Earth');
  const earth = await image();
  expect(earth !== saturn).toBe(true);
  await viewer.getByRole('button', { name: 'Play rotation' }).click();
  await expect.poll(async () => (await image()) !== earth).toBe(true);
  await angle.press('Home');
  await expect(viewer.getByRole('button')).toHaveText('Play rotation');
  await expect(angle).toHaveValue('0');
  const initial = await image();
  await angle.press('PageUp');
  expect((await image()) !== initial).toBe(true);
  await angle.press('End');
  expect((await image()) === initial).toBe(true);
});

test('the 3D explorer starts paused with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  const viewer = page.locator('.planet-viewer');
  await viewer.scrollIntoViewIfNeeded();
  await expect(viewer.getByRole('button')).toHaveText('Play rotation');
  await expect(viewer.getByRole('slider')).toHaveValue('0');
});

test('a deep link from another page scrolls to the planets', async ({ page }) => {
  await page.goto('/black-holes.html');
  await page.click('.sub-nav a[href="./galaxies.html#solar-system"]');
  await expect(page.locator('#solar-system .solar-system-header')).toBeInViewport();
});

test('a failure to load the planets leaves the galaxies in place', async ({ page }) => {
  await page.route('**/data/planets.json', (route) => route.fulfill({ status: 500, body: '' }));
  await page.goto('/galaxies.html');
  await expect(page.locator('#solar-system .status')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('#galaxy-grid .galaxy-card').first()).toBeVisible();
  await expect(page.locator('#status')).toBeHidden();
});
