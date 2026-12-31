import { expect, type Locator, type Page, test } from "@playwright/test";

// Sizing, motion and colour scheme, as computed by a real browser. Local only (ADR-0008).

async function open(page: Page, theme = "light") {
	await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
	await page.goto("/design-system");
	await page.evaluate(() => document.fonts.ready);
}

const animationsDone = (locator: Locator) =>
	locator.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));

async function box(locator: Locator) {
	const found = await locator.boundingBox();
	if (!found) throw new Error("not rendered");
	return found;
}

for (const [trigger, role, action] of [
	["Open long dialog", "dialog", "Accept"],
	["Open long alert dialog", "alertdialog", "Accept terms"],
] as const) {
	test(`a long ${role} fits a 390×500 screen and scrolls to its actions`, async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 500 });
		await open(page);
		await page.getByRole("button", { name: trigger }).click();
		const dialog = page.getByRole(role);
		await animationsDone(dialog);

		const panel = await box(dialog);
		expect(panel.x).toBeCloseTo(16, 0);
		expect(panel.width).toBeCloseTo(358, 0);
		expect(panel.y).toBeGreaterThanOrEqual(0);
		expect(panel.y + panel.height).toBeLessThanOrEqual(500);
		await expect(dialog).toHaveCSS("overflow-y", "auto");
		// It opens at the top, so reading starts at the start.
		expect(await dialog.evaluate((el) => el.scrollTop)).toBe(0);

		const button = dialog.getByRole("button", { name: action });
		await expect(button).not.toBeInViewport();
		for (let presses = 0; presses < 4; presses++) {
			if (await button.evaluate((el) => el === document.activeElement)) break;
			await page.keyboard.press("Tab");
		}
		await expect(button).toBeFocused();
		await expect(button).toBeInViewport({ ratio: 1 });
	});
}

test("the close button stays in its corner while the dialog scrolls", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 500 });
	await open(page);
	await page.getByRole("button", { name: "Open long dialog" }).click();
	const dialog = page.getByRole("dialog");
	await animationsDone(dialog);
	const close = dialog.getByRole("button", { name: "Close" });
	const before = await box(close);

	await dialog.evaluate((el) => el.scrollTo(0, el.scrollHeight));
	await expect.poll(async () => (await box(close)).y).toBeCloseTo(before.y, 0);
	await expect(close).toBeInViewport({ ratio: 1 });
	// On top of the content, not under it.
	await close.click();
	await expect(dialog).not.toBeVisible();
});

for (const theme of ["light", "dark"]) {
	for (const [width, size] of [
		[390, 44],
		[1280, 24],
	] as const) {
		test(`${theme} ${width}px: the close button is ${size}px with a full-strength ring`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 800 });
			await open(page, theme);
			await page.getByRole("button", { name: "Open dialog" }).focus();
			await page.keyboard.press("Enter");
			const dialog = page.getByRole("dialog");
			await animationsDone(dialog);
			const close = dialog.getByRole("button", { name: "Close" });
			for (let presses = 0; presses < 4; presses++) {
				if (await close.evaluate((el) => el === document.activeElement)) break;
				await page.keyboard.press("Tab");
			}
			await expect(close).toBeFocused();

			const ring = await page.evaluate(() => {
				const probe = document.body.appendChild(document.createElement("span"));
				probe.style.color = "var(--ring)";
				const { color } = getComputedStyle(probe);
				probe.remove();
				return color;
			});
			await expect
				.poll(() => close.evaluate((el) => getComputedStyle(el).boxShadow))
				.toContain(`${ring} 0px 0px 0px 2px`);
			const opacity = await close.evaluate((el) => {
				let product = 1;
				for (let node: Element | null = el; node; node = node.parentElement) {
					product *= Number(getComputedStyle(node).opacity);
				}
				return product;
			});
			expect(opacity).toBe(1);

			const hit = await box(close);
			expect(hit.width).toBe(size);
			expect(hit.height).toBe(size);
			// The icon has not moved: 16px, 16px inside the panel's border.
			const panel = await box(dialog);
			const icon = await box(close.locator("svg"));
			expect(icon.width).toBe(16);
			expect(panel.x + panel.width - (icon.x + icon.width)).toBeCloseTo(17, 0);
			expect(icon.y - panel.y).toBeCloseTo(17, 0);
		});
	}

	test(`${theme}: color-scheme follows the mode`, async ({ page }) => {
		await open(page, theme);
		await expect(page.locator("html")).toHaveCSS("color-scheme", theme);
	});
}

for (const reducedMotion of ["reduce", "no-preference"] as const) {
	test(`prefers-reduced-motion: ${reducedMotion}`, async ({ page }) => {
		await page.emulateMedia({ reducedMotion });
		await open(page);
		const moves = reducedMotion === "no-preference";
		const animates = async (locator: Locator) => {
			await expect(locator).toHaveCSS("animation-name", moves ? "enter" : "none");
		};
		/** A panel and the overlay before it. Closing must still remove them. */
		const overlayAndPanel = async (trigger: string, role: "dialog" | "alertdialog") => {
			await page.getByRole("button", { name: trigger }).click();
			const panel = page.getByRole(role);
			await animates(panel);
			await animates(panel.locator("xpath=preceding-sibling::div[@data-state='open'][1]"));
			await page.keyboard.press("Escape");
			await expect(panel).toHaveCount(0);
		};

		await overlayAndPanel("Open dialog", "dialog");
		await overlayAndPanel("Delete account", "alertdialog");
		await overlayAndPanel("Open right sheet", "dialog");

		await page.locator("#role").click();
		await animates(page.getByRole("listbox"));
		await page.keyboard.press("Escape");
		await expect(page.getByRole("listbox")).toHaveCount(0);

		// The select hands the focus back to its trigger; wait, or it takes it from the tooltip.
		await expect(page.locator("#role")).toBeFocused();
		await page.getByRole("button", { name: "Mail" }).hover();
		await animates(page.locator("[data-radix-popper-content-wrapper] > *"));

		const thumb = page.getByRole("switch", { name: "Enable notifications" }).locator("span");
		await expect(thumb).toHaveCSS("transition-duration", moves ? "0.15s" : "0s");
	});
}
