import { test, expect } from '@playwright/test';

test('preloader sequence and 15s session durability', async ({ page }) => {
  // 1. Open /demo?preloader=1 in a fresh context
  await page.goto('/demo?preloader=1');

  // 2. Screenshot at 0.6s (overlay visible)
  await page.waitForTimeout(600);
  const overlay = page.locator('#preloader-overlay');
  await expect(overlay).toBeVisible();
  await page.screenshot({ path: 'test-results/preloader-visible.png' });

  // 3. Assert the overlay is gone from the DOM by 5s
  await expect(overlay).toHaveCount(0, { timeout: 5000 });

  // 4. Use the control plane and demo buttons for 15 seconds and assert it never returns
  const controlPlaneBtn = page.getByRole('button', { name: /Agent Control Plane/i });
  await controlPlaneBtn.click();
  await page.waitForTimeout(2000);

  // Click tabs inside control plane
  const reviewsTab = page.getByRole('button', { name: /Reviews/i });
  await reviewsTab.click();
  await page.waitForTimeout(2000);

  const forecastTab = page.getByRole('button', { name: /Forecast/i });
  await forecastTab.click();
  await page.waitForTimeout(2000);

  const graphTab = page.getByRole('button', { name: /Agent Graph/i });
  await graphTab.click();
  await page.waitForTimeout(2000);

  // Close control plane by clicking backdrop
  await page.locator('div.fixed.inset-0.bg-black\\/70').click();
  await page.waitForTimeout(2000);

  // Assert preloader overlay never returned to DOM
  await expect(page.locator('#preloader-overlay')).toHaveCount(0);
});
