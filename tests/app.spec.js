import { test, expect } from '@playwright/test';

test('page loads with heading and prompt input', async ({ page }) => {
  await page.goto('http://localhost:5173');

  await expect(page.locator('h1')).toHaveText('SoundForge');
  await expect(page.locator('textarea')).toBeVisible();
  await expect(page.locator('button', { hasText: 'Generate' })).toBeVisible();
});

test('generate button is disabled when prompt is empty', async ({ page }) => {
  await page.goto('http://localhost:5173');

  const button = page.locator('button', { hasText: 'Generate' });
  await expect(button).toBeDisabled();
});

test('generate button enables when prompt is typed', async ({ page }) => {
  await page.goto('http://localhost:5173');

  const textarea = page.locator('textarea');
  const button = page.locator('button', { hasText: 'Generate' });

  await textarea.fill('Upbeat jazz with saxophone');
  await expect(button).toBeEnabled();
});
