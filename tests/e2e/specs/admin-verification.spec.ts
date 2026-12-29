import { expect, test } from '@playwright/test';

test.describe('Admin Portal — Verify PG & Immutable Audit Log', () => {
  test('admin verifies a pending Ahmedabad PG and sees audit log entry', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.getByText('Admin Governance Portal')).toBeVisible();

    const row = page.locator('tr', { hasText: 'Bodakdev Luxe Suites' });
    await expect(row).toContainText('pending');
    await row.getByRole('button', { name: 'Verify PG' }).click();
    await expect(row).toContainText('verified');

    await expect(page.getByText('pg.verified')).toBeVisible();
  });
});
