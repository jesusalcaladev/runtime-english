import { expect, test } from '@playwright/test'

test.describe('account sync on phones', () => {
  test('sign-in buttons are visible without expanding anything', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/settings.html')

    // The profile/account section starts open on phones, and with Supabase
    // configured at build time the Google/GitHub buttons render right away.
    // (Regression: APK builds without PUBLIC_SUPABASE_* baked in hid them
    // behind "La sincronización no está configurada en esta versión".)
    await expect(page.getByText('Cuenta y sincronización')).toBeVisible()
    await expect(page.getByRole('button', { name: /Google/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /GitHub/ })).toBeVisible()
  })
})
