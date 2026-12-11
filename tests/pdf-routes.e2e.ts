import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('PDF query URLs survive direct open and refresh, and guard history between IDs', async ({
  page,
  request,
}) => {
  await page.goto('/');
  await page.getByLabel('Choose files to open').setInputFiles('fixtures/rotated.pdf');
  await page.locator('.file-name').filter({ hasText: 'rotated.pdf' }).click();
  await expect(page.getByRole('img', { name: 'Page 1', exact: true })).toBeVisible();
  const original = page.url();
  expect(new URL(original).pathname).toBe('/pdf/');
  expect((await request.get(original)).status()).toBe(200);
  expect([200, 304]).toContain((await page.goto(original))?.status());
  await expect(page.getByRole('img', { name: 'Page 1', exact: true })).toBeVisible();
  expect([200, 304]).toContain((await page.reload())?.status());
  await expect(page.getByRole('img', { name: 'Page 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save copy', exact: true }).click();
  await expect(page.getByText('rotated-edited.pdf')).toBeVisible();
  const copy = page.url();
  expect(new URL(copy).searchParams.get('id')).not.toBe(new URL(original).searchParams.get('id'));
  if (await page.getByRole('button', { name: 'Mobile rotate' }).isVisible())
    await page.getByRole('button', { name: 'Mobile rotate' }).click();
  else await page.getByRole('button', { name: 'Rotate', exact: true }).click();
  await page.goBack();
  await expect(page.getByRole('alertdialog', { name: 'Unsaved changes' })).toBeVisible();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page).toHaveURL(copy);
  await page.goBack();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Discard' }).click();
  await expect(page).toHaveURL(original);
  await expect(page.getByText('rotated.pdf', { exact: true })).toBeVisible();
});

test('unknown PDF ID shows not-found without redirecting home', async ({ page }) => {
  expect([200, 304]).toContain((await page.goto('/pdf/?id=unknown-pdf'))?.status());
  await expect(page.getByRole('heading', { name: 'Document not found' })).toBeVisible();
  await expect(page).toHaveURL(/\/pdf\/\?id=unknown-pdf$/);
});
