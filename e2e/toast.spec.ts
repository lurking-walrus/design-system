import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// What toasts need a real browser for: computed colours, real timers, focus and axe.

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
	await expect(page.getByRole("button", { name: "With action" })).toBeFocused();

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

for (const name of ["Close", "Undo"]) {
	test(`after ${name} by keyboard the focus goes back to where F8 left`, async ({ page }) => {
		await open(page);
		await fire(page, "With action");
		const origin = page.getByRole("button", { name: "Default" });
		await origin.focus();
		await page.keyboard.press("F8");
		for (let step = 0; step < (name === "Undo" ? 2 : 3); step++) await page.keyboard.press("Tab");
		await expect(page.getByRole("button", { name })).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(toasts(page)).toHaveCount(0);
		await expect(origin).toBeFocused();
	});
}

test("with nowhere to return to, the focus goes to the body without scrolling", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 300 });
	await open(page);
	await fire(page, "Success");
	await page.evaluate(() => {
		(document.activeElement as HTMLElement).blur();
		window.scrollTo(0, 40);
	});
	const before = await page.evaluate(() => window.scrollY);
	await page.keyboard.press("F8");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Enter");
	await expect(toasts(page)).toHaveCount(0);
	expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
	expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test("Tab goes through the toasts newest first", async ({ page }) => {
	await open(page);
	await fire(page, "Four at once");
	await page.keyboard.press("F8");
	for (const name of ["Third", "Second", "First"]) {
		await page.keyboard.press("Tab");
		await expect(toasts(page).filter({ hasText: name })).toBeFocused();
		await page.keyboard.press("Tab");
		await expect(toasts(page).filter({ hasText: name }).getByRole("button")).toBeFocused();
	}
});

test("a link inside a toast is reached and followed by keyboard", async ({ page }) => {
	await open(page);
	await fire(page, "With link");
	await page.keyboard.press("F8");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await expect(toasts(page).getByRole("link", { name: "Downloads" })).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/#downloads$/);
});

test("closing one of several leaves the focus on the list, the last returns it", async ({
	page,
}) => {
	await open(page);
	await fire(page, "Four at once");
	const origin = page.getByRole("button", { name: "Default" });
	await origin.focus();
	await page.keyboard.press("F8");
	for (let left = 4; left > 1; left--) {
		await page.keyboard.press("Tab");
		await page.keyboard.press("Escape");
		await expect(toasts(page)).toHaveCount(Math.min(left - 1, 3));
		await expect(page.locator("ol")).toBeFocused();
	}
	await page.keyboard.press("Tab");
	await page.keyboard.press("Escape");
	await expect(toasts(page)).toHaveCount(0);
	await expect(origin).toBeFocused();
});

for (const [state, change] of [
	["removed", (node: HTMLElement) => node.remove()],
	["disabled", (node: HTMLElement) => node.setAttribute("disabled", "")],
	["hidden", (node: HTMLElement) => node.style.setProperty("visibility", "hidden")],
] as const) {
	test(`with the origin ${state}, the focus is not left on the empty list`, async ({ page }) => {
		await open(page);
		await fire(page, "Success");
		const origin = page.getByRole("button", { name: "Default" });
		await origin.focus();
		await page.keyboard.press("F8");
		await origin.evaluate(change);
		await page.keyboard.press("Tab");
		await page.keyboard.press("Escape");
		await expect(toasts(page)).toHaveCount(0);
		expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
	});
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
	test(`390x500, motion ${reducedMotion}: each new toast is scrolled into view`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 500 });
		await page.emulateMedia({ reducedMotion });
		await open(page);
		const button = page.getByRole("button", { name: "Long text" });
		for (let count = 1; count <= 3; count++) {
			await button.dispatchEvent("click");
			await expect(toasts(page)).toHaveCount(count);
			await finishAnimations(page);
			await expect(toasts(page).last()).toBeInViewport({ ratio: 0.99 });
		}
		expect(await page.locator("ol").evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
	});
}

// Pins a documented limit: the dialog's focus trap wins over F8.
test("F8 does not take the focus out of an open dialog", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto("/design-system/app-shell");
	await page.getByRole("button", { name: "Export" }).click();
	await expect(toasts(page)).toHaveCount(1);
	await page.getByRole("button", { name: "Menu" }).click();
	const sheet = page.getByRole("dialog", { name: "Menu" });
	await expect(sheet).toBeVisible();
	const inside = () => sheet.evaluate((node) => node.contains(document.activeElement));
	await expect.poll(inside).toBe(true);
	await page.keyboard.press("F8");
	expect(await inside()).toBe(true);
	for (let step = 0; step < 8; step++) {
		await page.keyboard.press("Tab");
		expect(await inside()).toBe(true);
	}
	await expect(toasts(page)).toHaveCount(1);
});

test.describe("touch on a short phone", () => {
	test.use({ viewport: { width: 390, height: 500 }, hasTouch: true });

	const threeLong = async (page: Page) => {
		await open(page);
		// The stack covers the buttons, so click them from script.
		const button = page.getByRole("button", { name: "Long text" });
		for (let count = 0; count < 3; count++) await button.dispatchEvent("click");
		await expect(toasts(page)).toHaveCount(3);
		await finishAnimations(page);
	};

	test("a finger on a toast scrolls the stack", async ({ page }) => {
		await threeLong(page);
		const list = page.locator("ol");
		expect(await list.evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true);
		await expect(toasts(page).first()).toHaveCSS("touch-action", "pan-y");
		const session = await page.context().newCDPSession(page);
		const before = await list.evaluate((node) => node.scrollTop);
		// Real touches: on Linux, Chromium never scrolls for a synthesized vertical gesture.
		const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...touchPoints: object[]) =>
			session.send("Input.dispatchTouchEvent", { type, touchPoints } as never);
		await touch("touchStart", { x: 120, y: 200 });
		for (let moved = 25; moved <= 250; moved += 25)
			await touch("touchMove", { x: 120, y: 200 + moved });
		await touch("touchEnd");
		await expect.poll(() => list.evaluate((node) => node.scrollTop)).toBeLessThan(before - 100);
		await expect(toasts(page)).toHaveCount(3);
	});

	test("a finger swiping right dismisses a toast", async ({ page }) => {
		await threeLong(page);
		const session = await page.context().newCDPSession(page);
		await session.send("Input.synthesizeScrollGesture", {
			x: 60,
			y: 200,
			xDistance: 250,
			yDistance: 0,
			gestureSourceType: "touch",
		});
		await expect(toasts(page)).toHaveCount(2);
	});
});
