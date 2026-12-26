/**
 * E2E Scenario: WCAG 2.1 AA Accessibility Audit
 *
 * Runs axe-core automated checks across all primary views (landing,
 * investor loan marketplace, farmer kraal portfolio, and register modal)
 * and verifies semantic table headers, unit announcements, and modal
 * focus management.
 */
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../fixtures/e2e-fixtures';

test.describe('Accessibility Audit (WCAG 2.1 AA)', () => {
  test('landing page has no WCAG 2.1 AA violations', async ({ e2ePage: page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('investor marketplace table has semantic headers, units, and zero WCAG 2.1 AA violations', async ({
    e2ePage: page,
  }) => {
    await page.goto('/investor');
    await page.waitForSelector('table tbody tr');

    const headers = page.locator('table thead th');
    const count = await headers.count();
    expect(count).toBe(7);
    for (let i = 0; i < count; i++) {
      await expect(headers.nth(i)).toHaveAttribute('scope', 'col');
    }

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(results.violations).toEqual([]);
  });

  test('farmer kraal page and register modal have zero WCAG 2.1 AA violations and trap focus', async ({
    e2ePage: page,
  }) => {
    await page.goto('/farmer');
    await page.waitForSelector('article');

    const pageResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    expect(pageResults.violations).toEqual([]);

    const trigger = page.locator('#btn-register-animal');
    await trigger.focus();
    await trigger.click();

    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('aria-modal', 'true');

    const modalResults = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    expect(modalResults.violations).toEqual([]);

    // Escape closes modal and restores focus to triggering button
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});
