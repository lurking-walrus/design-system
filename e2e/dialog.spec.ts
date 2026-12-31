import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Focus trapping and Escape-to-close come from Radix's FocusScope, which only
 * does anything in a real browser (jsdom never moves focus). These specs
 * exist to catch a regression in how Dialog wires those primitives up, not to
 * re-test Radix itself.
 */

test("alert dialog opens on Cancel, passes axe and returns focus on Escape", async ({ page }) => {
	await page.goto("/design-system");

	const trigger = page.getByRole("button", { name: "Delete account" });
	await trigger.click();

	const dialog = page.getByRole("alertdialog", { name: "Delete your account?" });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
	// The fade-in would otherwise be scanned mid-way.
	await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
	const results = await new AxeBuilder({ page })
		.include('[role="alertdialog"]')
		.disableRules(["color-contrast"])
		.analyze();
	expect(results.violations).toEqual([]);

	await page.keyboard.press("Escape");
	await expect(dialog).not.toBeVisible();
	await expect(trigger).toBeFocused();
});

test("confirm dialog without a trigger returns focus to its opener", async ({ page }) => {
	await page.goto("/design-system");

	const opener = page.getByRole("button", { name: "Open confirm dialog" });
	await opener.click();
	await page.getByRole("button", { name: "Archive" }).click();
	await page.keyboard.press("Escape");
	await expect(page.getByRole("alertdialog")).toBeVisible();
	await expect(page.getByRole("alertdialog")).not.toBeVisible();
	await expect(opener).toBeFocused();
});

test("dialog traps focus and closes on Escape", async ({ page }) => {
	await page.goto("/design-system");

	const trigger = page.getByRole("button", { name: "Open dialog" });
	await trigger.click();

	const dialog = page.getByRole("dialog");
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText("Are you sure?");

	const focusIsInsideDialog = () =>
		page.evaluate(() => {
			const dialogEl = document.querySelector('[role="dialog"]');
			return dialogEl != null && dialogEl.contains(document.activeElement);
		});

	// Focus lands inside the dialog on open, and stays there through more Tab
	// presses than the dialog has focusable elements — proving it wraps
	// instead of escaping to the page behind it.
	expect(await focusIsInsideDialog()).toBe(true);
	for (let i = 0; i < 6; i++) {
		await page.keyboard.press("Tab");
		expect(await focusIsInsideDialog()).toBe(true);
	}

	await page.keyboard.press("Escape");
	await expect(dialog).not.toBeVisible();

	// Radix restores focus to the trigger that opened the dialog.
	await expect(trigger).toBeFocused();
});
