import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// What toasts need a real browser for: computed colours, real timers, focus and axe. Local only (ADR-0008).

async function open(page: Page, theme = "light") {
	await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
	await page.goto("/design-system/toast");
	await expect(page.locator("html")).toHaveClass(theme === "dark" ? /\bdark\b/ : /antialiased/);
	await page.evaluate(() => document.fonts.ready);
}

const toasts = (page: Page) => page.locator("li[data-variant]");
const fire = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
const finishAnimations = (page: Page) =>
	page.evaluate(async () => {
		await Promise.all(document.getAnimations().map((animation) => animation.finished));
	});

const computedToken = (page: Page, token: string) =>
	page.evaluate((name) => {
		const probe = document.body.appendChild(document.createElement("span"));
		probe.style.color = `var(${name})`;
		const { color } = getComputedStyle(probe);
		probe.remove();
		return color;
	}, token);

for (const [button, variant, live] of [
	["Default", "default", "polite"],
	["Success", "success", "polite"],
	["Warning", "warning", "polite"],
	["Error", "error", "assertive"],
] as const) {
	test(`${variant} is announced ${live} and has a close button`, async ({ page }) => {
		await open(page);
		await fire(page, button);
		const announcer = page.locator('[role="status"][aria-live]');
		await expect(announcer).toHaveAttribute("aria-live", live);
		await expect(announcer).toContainText("Notification");
		await expect(page.getByRole("region", { name: "Notifications (F8)" })).toHaveCount(1);
		await expect(toasts(page)).toHaveAttribute("data-variant", variant);
		await expect(toasts(page).getByRole("button", { name: "Close" })).toBeVisible();
	});
}

for (const theme of ["light", "dark"]) {
	test(`${theme}: borders carry the variant colour and axe passes`, async ({ page }) => {
		await open(page, theme);
		for (const [button, variant, token] of [
			["Success", "success", "--success"],
			["Warning", "warning", "--warning"],
			["Error", "error", "--destructive"],
		] as const) {
			await fire(page, button);
			const item = page.locator(`li[data-variant="${variant}"]`);
			await expect(item).toHaveCSS("border-top-color", await computedToken(page, token));
			await expect(item).toHaveCSS("color", await computedToken(page, "--foreground"));
		}
		await finishAnimations(page);
		const { violations } = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
			.analyze();
		expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
	});
}

test("F8 reaches the toasts, and the keyboard closes them", async ({ page }) => {
	await open(page);
	await fire(page, "With action");
	await page.keyboard.press("F8");
	await expect(page.getByRole("region", { name: "Notifications (F8)" }).locator("ol")).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(toasts(page)).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(page.getByRole("button", { name: "Undo" })).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(toasts(page)).toHaveCount(0);

	await fire(page, "Success");
	await page.keyboard.press("Escape");
	await expect(toasts(page)).toHaveCount(0);
});

test("the timer stops under the pointer, and runs again after the last one is closed", async ({
	page,
}) => {
	await page.clock.install();
	await open(page);
	await fire(page, "Success");
	await toasts(page).hover();
	await page.clock.runFor(60_000);
	await expect(toasts(page)).toHaveCount(1);
	await page.mouse.move(0, 0);
	await page.clock.runFor(6000);
	await expect(toasts(page)).toHaveCount(0);

	await fire(page, "Success");
	await toasts(page).getByRole("button", { name: "Close" }).click();
	await fire(page, "Success");
	await page.clock.runFor(6000);
	await expect(toasts(page)).toHaveCount(0);
});

test("four at once shows three, then the fourth", async ({ page }) => {
	await open(page);
	await fire(page, "Four at once");
	await expect(toasts(page)).toHaveText(["First", "Second", "Third"]);
	await toasts(page).first().getByRole("button", { name: "Close" }).click();
	await expect(toasts(page)).toHaveText(["Second", "Third", "Fourth"]);
});

for (const [width, height] of [
	[390, 844],
	[390, 420],
	[1280, 800],
] as const) {
	test(`${width}x${height}: the stack sits at the bottom, clear of the top bar`, async ({
		page,
	}) => {
		await page.setViewportSize({ width, height });
		await open(page);
		await fire(page, "Long text");
		await fire(page, "Long text");
		await fire(page, "With action");
		await finishAnimations(page);
		const box = await page.locator("ol").boundingBox();
		if (!box) throw new Error("No viewport");
		// 3.5rem is the app shell's header, which also holds a sheet's close button.
		expect(box.y).toBeGreaterThanOrEqual(56);
		expect(box.y + box.height).toBe(height);
		expect(box.x + box.width).toBe(width);
		expect(box.width).toBe(width < 768 ? width : 416);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
	});
}

test("reduced motion: nothing slides", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page);
	await fire(page, "Success");
	await expect(toasts(page)).toHaveCSS("animation-name", "none");
});

test("a toast stays usable over the app shell's menu sheet", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/design-system/app-shell");
	await page.getByRole("button", { name: "Export" }).click();
	await page.getByRole("button", { name: "Menu" }).click();
	const sheet = page.getByRole("dialog", { name: "Menu" });
	await expect(sheet).toBeVisible();
	await toasts(page).getByRole("button", { name: "Close" }).click();
	await expect(toasts(page)).toHaveCount(0);
	await expect(sheet).toBeVisible();
});
