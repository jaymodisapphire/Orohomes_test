import { expect, test } from '@playwright/test';

test.describe('User Portal — Ahmedabad PG Search, Wishlist & Book Visit', () => {
  test('searches Navrangpura, toggles wishlist optimistically, and books a free visit', async ({ page }) => {
    await page.goto('/');

    // Hero & Ahmedabad lock visible
    await expect(page.getByText('Find Your Perfect')).toBeVisible();
    await expect(page.getByText('Location · Ahmedabad')).toBeVisible();

    // No horizontal overflow on mobile or desktop
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);

    // Click Popular Search chip: Navrangpura
    await page.getByRole('link', { name: 'Navrangpura' }).first().click();
    await expect(page).toHaveURL(/locality=navrangpura/);
    await expect(page.getByText('Urban Stay PG')).toBeVisible();

    // Optimistic wishlist toggle
    const heart = page.getByRole('button', { name: /wishlist/i }).first();
    const initialPressed = await heart.getAttribute('aria-pressed');
    await heart.click();
    await expect(heart).toHaveAttribute('aria-pressed', initialPressed === 'true' ? 'false' : 'true');

    // Open Book Visit modal and submit
    await page.getByRole('button', { name: 'Book Visit' }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Confirm Free Visit' }).click();
    await expect(page.getByText('Visit Request Sent!')).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
  });

  test('renders empty state gracefully for unmatched Ahmedabad query', async ({ page }) => {
    await page.goto('/search?q=NONEXISTENT_PG_XYZ_999');
    await expect(page.getByText('No matching PGs in Ahmedabad')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Request Free Assistance' })).toBeVisible();
  });
});
