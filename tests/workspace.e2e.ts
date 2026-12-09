import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('create, edit, download and reopen a text document', async ({ page, browserName }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /new text document/i }).click();
  await page.getByLabel('Document name').fill('My ideas.txt');
  await page.getByLabel('Document content').fill('A good idea starts here.');
  await expect(page.getByText('Saved on this device')).toHaveText(/Saved on this device/);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  const downloaded = await download;
  expect(downloaded.suggestedFilename()).toBe(
    browserName === 'webkit' ? 'My_ideas.txt' : 'My ideas.txt',
  );
  expect(await readFile(await downloaded.path(), 'utf8')).toBe('A good idea starts here.');
  await page.getByRole('button', { name: 'All files' }).click();
  await page.locator('.file-name').filter({ hasText: 'My ideas.txt' }).click();
  await expect(page.getByLabel('Document content')).toHaveValue('A good idea starts here.');
});

test('import, star, search and delete a device file', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Choose files to open').setInputFiles({
    name: 'example.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('Local content'),
  });
  await expect(page.locator('.file-name').filter({ hasText: 'example.txt' })).toBeVisible();
  await page.getByRole('button', { name: 'Star example.txt' }).click();
  if (await page.getByRole('button', { name: 'Open menu' }).isVisible())
    await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'Starred' }).click();
  await expect(page.locator('.file-name').filter({ hasText: 'example.txt' })).toBeVisible();
  await page.getByPlaceholder('Search files...').fill('missing');
  await expect(page.getByText('No matching files')).toBeVisible();
  await page.getByPlaceholder('Search files...').fill('');
  await page.getByRole('button', { name: 'Delete example.txt' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete file' }).click();
  await expect(page.getByText('Nothing starred yet')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.file-name').filter({ hasText: 'example.txt' })).toBeVisible();
});

test('flushes an edit immediately on navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /new text document/i }).click();
  await page.getByLabel('Document content').fill('Saved before navigation');
  await page.getByRole('button', { name: 'All files' }).click();
  await page.locator('.file-name').filter({ hasText: 'Untitled document.txt' }).click();
  await expect(page.getByLabel('Document content')).toHaveValue('Saved before navigation');
  await expect(page.getByText('Saved on this device')).toHaveText(/Saved on this device/);
});

test('deep links load directly', async ({ page }) => {
  await page.goto('/starred');
  await expect(page.getByRole('heading', { name: 'Starred files' })).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
});
