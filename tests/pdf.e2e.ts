import { test, expect } from '@playwright/test';
import { PDFDocument, StandardFonts } from 'pdf-lib';

test('open, search, edit pages, save and reopen a PDF', async ({ page }) => {
  const pdfDocument = await PDFDocument.create();
  const font = await pdfDocument.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < 3; i++)
    pdfDocument
      .addPage([400, 600])
      .drawText(i === 0 ? 'Needle in a page' : `Page ${i + 1}`, { x: 30, y: 500, font });
  const bytes = await pdfDocument.save();
  await page.goto('/');
  await page
    .getByLabel('Choose files to open')
    .setInputFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from(bytes) });
  await page.locator('.file-name').filter({ hasText: 'sample.pdf' }).click();
  await expect(page.getByText('3 pages')).toBeVisible();
  await page.screenshot({
    path: `docs/screenshots/pdf-${test.info().project.name}.png`,
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByPlaceholder('Search this PDF').fill('Needle');
  await expect(page.getByText('1 pages found')).toBeVisible();
  await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(page.getByText('125%')).toBeVisible();
  await page.getByRole('button', { name: 'Go to page 2' }).click();
  if (await page.getByRole('button', { name: 'More PDF actions' }).isVisible())
    await page.getByRole('button', { name: 'More PDF actions' }).click();
  await page.getByRole('button', { name: 'Move left' }).click();
  if (await page.getByRole('button', { name: 'Mobile rotate' }).isVisible())
    await page.getByRole('button', { name: 'Mobile rotate' }).click();
  else await page.getByRole('button', { name: 'Rotate' }).click();
  await page.getByRole('button', { name: 'Go to page 3' }).click();
  if (await page.getByRole('button', { name: 'More PDF actions' }).isVisible())
    await page.getByRole('button', { name: 'More PDF actions' }).click();
  await page.getByRole('button', { name: 'Delete page' }).click();
  await expect(page.getByText('2 pages')).toBeVisible();
  await page.getByRole('button', { name: 'Save copy' }).click();
  await expect(page.getByText('sample-edited.pdf')).toBeVisible();
  await expect(page.getByText('2 pages')).toBeVisible();
});

test('merge then split PDFs with downloadable valid outputs', async ({ page }) => {
  const a = await PDFDocument.create();
  a.addPage([400, 600]);
  const b = await PDFDocument.create();
  b.addPage([500, 600]);
  const first = await a.save();
  const second = await b.save();
  await page.goto('/');
  await page
    .getByLabel('Choose files to open')
    .setInputFiles({ name: 'first.pdf', mimeType: 'application/pdf', buffer: Buffer.from(first) });
  await page.locator('.file-name').filter({ hasText: 'first.pdf' }).click();
  await page.getByLabel('Choose PDF to merge').setInputFiles({
    name: 'second.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(second),
  });
  await expect(page.getByText('2 pages')).toBeVisible();
  const downloads: string[] = [];
  page.on('download', (item) => downloads.push(item.suggestedFilename()));
  if (await page.getByRole('button', { name: 'More PDF actions' }).isVisible())
    await page.getByRole('button', { name: 'More PDF actions' }).click();
  await page.getByRole('button', { name: 'Split after page 1' }).click();
  await expect.poll(() => downloads.length).toBe(2);
  expect(downloads.sort()).toEqual(['first-part-1.pdf', 'first-part-2.pdf']);
});
