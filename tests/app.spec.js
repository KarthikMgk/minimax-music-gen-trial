import { test, expect } from '@playwright/test';

test('page loads with heading and prompt input', async ({ page }) => {
  await page.goto('http://localhost:5173');

  await expect(page.locator('h1')).toHaveText('SoundForge');
  await expect(page.locator('#music-prompt')).toBeVisible();
  await expect(page.locator('button', { hasText: 'Generate' })).toBeVisible();
});

test('generate button is disabled when prompt is empty', async ({ page }) => {
  await page.goto('http://localhost:5173');

  const button = page.locator('button', { hasText: 'Generate' });
  await expect(button).toBeDisabled();
});

test('generate button enables when prompt is typed', async ({ page }) => {
  await page.goto('http://localhost:5173');

  const promptInput = page.locator('#music-prompt');
  const button = page.locator('button', { hasText: 'Generate' });

  await promptInput.fill('Upbeat jazz with saxophone');
  await expect(button).toBeEnabled();
});

test('lyrics textarea is hidden on load', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await expect(page.locator('#lyrics-input')).not.toBeVisible();
});

test('clicking lyrics toggle shows lyrics textarea', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.locator('.lyrics-toggle').click();
  await expect(page.locator('#lyrics-input')).toBeVisible();
});
