import { expect, test } from '@playwright/test';

test('live Pages assets, file saving and direct routes', async ({ page, request }, testInfo) => {
  const errors: string[] = [];
  const failedAssets: string[] = [];
  const loadedTypes = new Set<string>();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    const type = response.request().resourceType();
    if (['script', 'stylesheet', 'font', 'image'].includes(type)) {
      loadedTypes.add(type);
      if (!response.ok()) failedAssets.push(`${response.status()} ${response.url()}`);
    }
  });
  expect((await page.goto('./'))?.status()).toBe(200);
  await expect(page.getByRole('button', { name: /new text document/i })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(await page.evaluate(() => document.styleSheets.length)).toBeGreaterThan(0);
  expect(loadedTypes.has('script')).toBe(true);
  expect(loadedTypes.has('stylesheet')).toBe(true);
  expect(loadedTypes.has('font')).toBe(true);
  for (const asset of ['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable.png']) {
    const response = await request.get(asset);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toMatch(/^image\//);
  }
  const name = `Deployment ${testInfo.project.name}.txt`;
  await page.getByRole('button', { name: /new text document/i }).click();
  await page.getByLabel('Document name').fill(name);
  await page.getByLabel('Document content').fill('Saved during live deployment verification.');
  await page.getByRole('button', { name: 'All files', exact: true }).click();
  await page.locator('.file-name').filter({ hasText: name }).click();
  await expect(page.getByLabel('Document content')).toHaveValue(
    'Saved during live deployment verification.',
  );
  await expect(page.getByText('Saved on this device')).toBeVisible();
  await page.getByRole('button', { name: 'All files', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `docs/screenshots/${testInfo.project.name}.png`, fullPage: true });
  for (const [route, heading] of [
    ['settings', 'Settings'],
    ['starred', 'Starred files'],
  ]) {
    expect((await page.goto(route))?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    expect((await page.reload())?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
  expect(errors).toEqual([]);
  expect(failedAssets).toEqual([]);
});
