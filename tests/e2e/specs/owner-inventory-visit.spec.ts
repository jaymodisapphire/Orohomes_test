import { expect, test } from '@playwright/test';

test.describe('Owner Portal — Add Bed, Toggle Occupancy & Approve Visit', () => {
  test('owner adds a new bed, toggles occupancy status, and approves a visit', async ({ page }) => {
    await page.goto('/owner');
    await expect(page.getByText('Owner & Caretaker Portal')).toBeVisible();

    // Add a new bed
    await page.getByLabel('Room number').fill('405');
    await page.getByLabel('Bed code').fill('C');
    await page.getByRole('button', { name: 'Add Bed' }).click();
    await expect(page.getByText(/Room 405-C/)).toBeVisible();

    // Toggle occupancy status on Room 405-C
    const bedButton = page.getByRole('button', { name: /Room 405-C/ });
    await expect(bedButton).toContainText('available');
    await bedButton.click();
    await expect(bedButton).toContainText('occupied');

    // Switch to Visit Approvals tab and approve first pending visit
    await page.getByRole('button', { name: /Visit Approvals/ }).click();
    await page.getByRole('button', { name: 'Approve' }).first().click();
    await expect(page.getByText('confirmed').first()).toBeVisible();
  });
});
