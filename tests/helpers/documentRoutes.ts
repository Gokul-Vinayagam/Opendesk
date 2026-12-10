import { expect, test, type Page, type Response } from '@playwright/test';

function expectHtml(response: Response | null) {
  // Firefox exposes conditional GETs as 304; fresh API requests below must still return 200.
  expect([200, 304]).toContain(response?.status());
}

async function createDocument(page: Page): Promise<string> {
  await page.goto('./');
  await page.getByRole('button', { name: /new text document/i }).click();
  await page.getByLabel('Document name').fill('Route persistence.txt');
  await page.getByLabel('Document content').fill('Keep this exact document and its existing ID.');
  await expect(page.getByText('Saving…', { exact: true })).toBeVisible();
  await expect(page.getByText('Saved on this device')).toBeVisible();
  const url = new URL(page.url());
  expect(url.pathname.endsWith('/file/')).toBe(true);
  expect(url.searchParams.get('id')).toBeTruthy();
  return url.href;
}

async function expectDocument(page: Page, url: string) {
  await expect(page).toHaveURL(url);
  await expect(page.getByLabel('Document name')).toHaveValue('Route persistence.txt');
  await expect(page.getByLabel('Document content')).toHaveValue(
    'Keep this exact document and its existing ID.',
  );
  await expect(page.getByText('Saved on this device')).toBeVisible();
}

export function documentRouteTests() {
  test.describe('document URL persistence', () => {
    test.use({ serviceWorkers: 'block' });

    test('direct URL, refresh and file-manager reopen preserve the ID and content', async ({
      page,
      context,
      request,
    }) => {
      const url = await createDocument(page);
      // This is an actual server request; no service worker or response interception can mask a 404.
      expect((await request.get(url, { headers: { 'Cache-Control': 'no-cache' } })).status()).toBe(
        200,
      );
      const direct = await context.newPage();
      expectHtml(await direct.goto(url));
      await expectDocument(direct, url);
      expectHtml(await direct.reload());
      await expectDocument(direct, url);
      await direct.getByRole('button', { name: 'All files', exact: true }).click();
      expectHtml(await direct.reload());
      await direct.locator('.file-name').filter({ hasText: 'Route persistence.txt' }).click();
      await expectDocument(direct, url);
      await expect(page.getByLabel('Document content')).toHaveValue(
        'Keep this exact document and its existing ID.',
      );
      await direct.close();
    });

    test('browser back and forward return to the same saved document', async ({ page }) => {
      const url = await createDocument(page);
      await page.getByRole('button', { name: 'All files', exact: true }).click();
      await expect(page.getByRole('button', { name: /new text document/i })).toBeVisible();
      await page.goBack();
      await expectDocument(page, url);
      await page.goForward();
      await expect(page.getByRole('button', { name: /new text document/i })).toBeVisible();
      await page.locator('.file-name').filter({ hasText: 'Route persistence.txt' }).click();
      await expectDocument(page, url);
    });

    test('unknown and missing IDs show a not-found state without creating files', async ({
      page,
      request,
    }) => {
      for (const route of ['file/?id=not-on-this-device', 'file/']) {
        expect(
          (await request.get(route, { headers: { 'Cache-Control': 'no-cache' } })).status(),
        ).toBe(200);
        expectHtml(await page.goto(route));
        await expect(page.getByRole('heading', { name: 'Document not found' })).toBeVisible();
        expectHtml(await page.reload());
        await expect(page.getByRole('heading', { name: 'Document not found' })).toBeVisible();
        await page.getByRole('link', { name: 'Back to files' }).click();
        await expect(page.getByRole('button', { name: /new text document/i })).toBeVisible();
        await expect(page.locator('.file-row')).toHaveCount(0);
      }
    });

    test('legacy bookmarks request the canonical entry and preserve the stored ID', async ({
      page,
    }) => {
      const url = await createDocument(page);
      const legacy = new URL(url);
      legacy.pathname += encodeURIComponent(legacy.searchParams.get('id')!);
      legacy.search = '';
      const canonicalResponse = page.waitForResponse(
        (response) => response.url() === url && response.request().resourceType() === 'document',
      );
      await page.goto(legacy.href);
      expect((await canonicalResponse).status()).toBe(200);
      await expectDocument(page, url);
      expectHtml(await page.reload());
    });
  });
}
