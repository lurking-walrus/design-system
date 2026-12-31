import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

// What Field needs a real browser for: computed colours, label clicks and axe. Local only (ADR-0008).

async function open(page: Page, theme: string) {
	await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
	await page.goto("/design-system/field");
	await expect(page.locator("html")).toHaveClass(theme === "dark" ? /\bdark\b/ : /antialiased/);
	await page.evaluate(async () => {
		await document.fonts.ready;
		await Promise.all(document.getAnimations().map((animation) => animation.finished));
	});
}

const computedToken = (page: Page, token: string) =>
	page.evaluate((name) => {
		const probe = document.body.appendChild(document.createElement("span"));
		probe.style.color = `var(${name})`;
		const { color } = getComputedStyle(probe);
		probe.remove();
		return color;
	}, token);

const borderColor = (locator: Locator) =>
	locator.evaluate((el) => getComputedStyle(el).borderTopColor);

async function tabTo(page: Page, target: Locator) {
	for (let presses = 0; presses < 40; presses++) {
		await page.keyboard.press("Tab");
		if (await target.evaluate((el) => el === document.activeElement)) return;
	}
	throw new Error("Tab never reached the control");
}

for (const theme of ["light", "dark"]) {
	test(`${theme}: invalid controls have the destructive border`, async ({ page }) => {
		await open(page, theme);
		const invalid = page.getByRole("region", { name: "Invalid" });
		const destructive = await computedToken(page, "--destructive");
		const controls = [
			invalid.getByRole("textbox", { name: "Email" }),
			invalid.getByRole("textbox", { name: "Description" }),
			invalid.getByRole("combobox", { name: "Role" }),
			invalid.getByRole("checkbox", { name: "I agree to the rules" }),
			invalid.getByRole("checkbox", { name: "Share with everyone" }),
		];
		for (const control of controls) {
			// Poll: the border transitions from the unstyled colour.
			await expect.poll(() => borderColor(control)).toBe(destructive);
		}
		const valid = page.getByRole("textbox", { name: "Name", exact: true });
		expect(await borderColor(valid)).not.toBe(destructive);
	});

	test(`${theme}: a keyboard-focused invalid control keeps the normal focus ring`, async ({
		page,
	}) => {
		await open(page, theme);
		const invalid = page.getByRole("region", { name: "Invalid" });
		const ring = await computedToken(page, "--ring");
		const destructive = await computedToken(page, "--destructive");
		const controls = [
			invalid.getByRole("textbox", { name: "Email" }),
			invalid.getByRole("textbox", { name: "Description" }),
			invalid.getByRole("combobox", { name: "Role" }),
			invalid.getByRole("checkbox", { name: "I agree to the rules" }),
		];
		for (const control of controls) {
			await tabTo(page, control);
			// The ring is the last box-shadow layer with a spread: 2px offset + 2px ring.
			await expect
				.poll(() => control.evaluate((el) => getComputedStyle(el).boxShadow))
				.toContain(`${ring} 0px 0px 0px 4px`);
			await expect.poll(() => borderColor(control)).toBe(destructive);
		}
	});

	test(`${theme}: the demo page has no axe violations`, async ({ page }) => {
		await open(page, theme);
		const { violations } = await new AxeBuilder({ page })
			.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
			.analyze();
		expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
	});
}

test("clicking a label focuses its control", async ({ page }) => {
	await open(page, "light");
	const invalid = page.getByRole("region", { name: "Invalid" });
	for (const [role, name] of [
		["textbox", "Email"],
		["textbox", "Description"],
		["combobox", "Role"],
		["checkbox", "I agree to the rules"],
	] as const) {
		await invalid.locator("label").filter({ hasText: name }).click();
		await expect(invalid.getByRole(role, { name })).toBeFocused();
	}
	await expect(page.getByRole("listbox")).toHaveCount(0);
	for (const [role, name] of [
		["textbox", "Website"],
		["switch", "Weekly summary"],
	] as const) {
		await page.locator("label").filter({ hasText: name }).click();
		await expect(page.getByRole(role, { name })).toBeFocused();
	}
});
