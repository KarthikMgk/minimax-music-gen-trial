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

test('shows lyrics and music steps when generating without lyrics', async ({ page }) => {
  await page.route('**/v1/lyrics_generation', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: { lyrics: 'La la la, the sun goes down' },
        base_resp: { status_code: 0, status_msg: 'success' },
      }),
    })
  })
  await page.route('**/v1/music_generation', async route => {
    await new Promise(r => setTimeout(r, 600))
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: { audio: '494433' },
        base_resp: { status_code: 0, status_msg: 'success' },
      }),
    })
  })

  await page.goto('http://localhost:5173')
  await page.locator('#music-prompt').fill('Indie folk, melancholic')
  await page.locator('button', { hasText: 'Generate' }).click()

  await expect(page.locator('.step-lyrics')).toBeVisible({ timeout: 3000 })
  await expect(page.locator('.step-music')).toBeVisible({ timeout: 3000 })
})

test('shows only music step when user provides lyrics', async ({ page }) => {
  await page.route('**/v1/music_generation', async route => {
    await new Promise(r => setTimeout(r, 600))
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: { audio: '494433' },
        base_resp: { status_code: 0, status_msg: 'success' },
      }),
    })
  })

  await page.goto('http://localhost:5173')
  await page.locator('#music-prompt').fill('Indie folk, melancholic')
  await page.locator('.lyrics-toggle').click()
  await page.locator('#lyrics-input').fill('Verse 1: Walking in the rain')
  await page.locator('button', { hasText: 'Generate' }).click()

  await expect(page.locator('.step-lyrics')).not.toBeVisible({ timeout: 3000 })
  await expect(page.locator('.step-music')).toBeVisible({ timeout: 3000 })
})

test('shows error banner when lyrics API fails', async ({ page }) => {
  await page.route('**/v1/lyrics_generation', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: null,
        base_resp: { status_code: 1000, status_msg: 'service unavailable' },
      }),
    })
  })

  await page.goto('http://localhost:5173')
  await page.locator('#music-prompt').fill('Indie folk, melancholic')
  await page.locator('button', { hasText: 'Generate' }).click()

  await expect(page.locator('.status-section.error')).toBeVisible({ timeout: 5000 })
  await expect(page.locator('.status-section.error')).toContainText('service unavailable')
})
