import { chromium } from '@playwright/test';

const browser = await chromium.launch({ headless: false, slowMo: 600 });
const page = await browser.newPage();

// Log all API calls and their responses
page.on('response', async response => {
  const url = response.url();
  if (url.includes('minimax') || url.includes('api')) {
    try {
      const body = await response.text();
      console.log(`\n→ ${response.request().method()} ${url}`);
      console.log(`← ${response.status()} ${body.slice(0, 300)}`);
    } catch {}
  } else if (!response.ok() && !url.includes('favicon')) {
    console.log(`❌ ${response.status()} ${url}`);
  }
});

page.on('console', msg => {
  if (msg.type() === 'error') console.log('❌ Console:', msg.text());
  if (msg.type() === 'warn')  console.log('⚠️  Console:', msg.text());
});

await page.goto('http://localhost:5173');
console.log('✓ Page loaded');

await page.locator('textarea').fill('Upbeat jazz with saxophone and piano, energetic, 120bpm');
await page.locator('button', { hasText: 'Generate' }).click();
console.log('✓ Clicked Generate — watching API calls...');

// Wait for either success (player) or failure (error message)
const result = await Promise.race([
  page.waitForSelector('.player-section',           { timeout: 180000 }).then(() => 'success'),
  page.waitForSelector('.status-section.error',     { timeout: 180000 }).then(() => 'error'),
]);

console.log(`\n→ Result: ${result}`);

if (result === 'error') {
  const msg = await page.locator('.status-section.error').innerText();
  console.log('❌ Error shown in UI:', msg);
} else {
  console.log('✓ Audio player appeared — generation succeeded!');
}

await page.screenshot({ path: '/tmp/after-generate.png' });
console.log('✓ Screenshot saved to /tmp/after-generate.png');

await page.waitForTimeout(5000);
await browser.close();
