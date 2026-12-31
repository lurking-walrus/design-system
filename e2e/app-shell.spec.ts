import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

// The parts of AppShell that need a real layout: which of the column and the
// sheet shows at each width, overflow, target sizes and focus. Local only (ADR-0008).

const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

// The seeded theme avoids scanning a colour transition; see accessibility.spec.ts,
// which also explains why `color-contrast` is checked elsewhere.
async function open(page: Page, viewport: typeof MOBILE, theme = "light") {
	await page.setViewportSize(viewport);
	await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
	await page.goto("/design-system/app-shell");
	await expect(page.locator("html")).toHaveClass(theme === "dark" ? /\bdark\b/ : /antialiased/);
}

async function expectNoAxeViolations(page: Page) {
	const { violations } = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
		.disableRules(["color-contrast"])
		.analyze();
	expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

async function expectNoHorizontalOverflow(page: Page) {
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	);
	expect(overflow).toBe(0);
}

const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
const menuButton = (page: Page) => page.getByRole("button", { name: "Menu" });

async function openSheet(page: Page) {
	await menuButton(page).click();
	const sheet = page.getByRole("dialog", { name: "Menu" });
	await expect(sheet).toBeVisible();
	await sheet.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
	return sheet;
}

for (const theme of ["light", "dark"]) {
	test(`390px, ${theme}: the sidebar is a sheet`, async ({ page }) => {
		await open(page, MOBILE, theme);
		await expect(nav(page)).toBeHidden();
		await expectNoHorizontalOverflow(page);
		await expectNoAxeViolations(page);

		const sheet = await openSheet(page);
		await expect(nav(page)).toBeVisible();
		await expectNoHorizontalOverflow(page);
		await expectNoAxeViolations(page);

		const link = await sheet.getByRole("link", { name: "Approvals 3 pending" }).boundingBox();
		expect(link?.height).toBeGreaterThanOrEqual(44);
		const close = await sheet.getByRole("button", { name: "Close" }).boundingBox();
		expect(close?.height).toBeGreaterThanOrEqual(44);
	});

	test(`1280px, ${theme}: the sidebar is a column`, async ({ page }) => {
		await open(page, DESKTOP, theme);
		await expect(nav(page)).toBeVisible();
		await expect(menuButton(page)).toBeHidden();
		await expectNoHorizontalOverflow(page);
		await expectNoAxeViolations(page);

		const link = await nav(page).getByRole("link", { name: "Reports" }).boundingBox();
		expect(link?.height).toBe(36);
	});
}

// Computed colours, not class names: unlayered CSS once beat every border utility.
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

for (const theme of ["light", "dark"]) {
	test(`${theme}: colour border utilities beat the default border colour`, async ({ page }) => {
		await open(page, DESKTOP, theme);
		const avatar = page.getByRole("complementary").getByText("AL", { exact: true });
		expect(await borderColor(avatar)).toBe(await computedToken(page, "--muted-foreground"));
		expect(await borderColor(avatar)).not.toBe(await computedToken(page, "--border"));

		await page.goto("/design-system");
		const checkbox = page.getByRole("checkbox", { name: "Accept terms and conditions" });
		await expect(checkbox).toBeChecked();
		// The checkbox transitions its colours from the unstyled state.
		await expect
			.poll(() => borderColor(checkbox))
			.toBe(await computedToken(page, "--primary"));
	});
}

test("Escape closes the sheet and returns the focus to the menu button", async ({ page }) => {
	await open(page, MOBILE);
	const sheet = await openSheet(page);
	await page.keyboard.press("Escape");
	await expect(sheet).toBeHidden();
	await expect(menuButton(page)).toBeFocused();
});

// Without the slide-out animation the link leaves the page during its own click.
for (const reducedMotion of ["no-preference", "reduce"] as const) {
	test(`a link in the sheet navigates and closes it (motion: ${reducedMotion})`, async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion });
		await open(page, MOBILE);
		const sheet = await openSheet(page);
		await sheet.getByRole("link", { name: "Invoices" }).click();
		await expect(sheet).toBeHidden();
		await expect(page).toHaveURL(/#invoices$/);
		await expect(page.getByRole("heading", { level: 1, name: "Invoices" })).toBeVisible();
	});
}

test("the sheet does not slide under reduced motion", async ({ page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	await open(page, MOBILE);
	await menuButton(page).click();
	const sheet = page.getByRole("dialog", { name: "Menu" });
	expect(await sheet.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});

test("the reopened sheet shows the current page and keeps the chosen company", async ({ page }) => {
	await open(page, MOBILE);
	let sheet = await openSheet(page);
	await expect(sheet.getByRole("button", { name: "Close" })).toBeFocused();
	await sheet.getByRole("combobox", { name: "Company" }).click();
	await page.getByRole("option", { name: "Globex" }).click();
	await sheet.getByRole("link", { name: "Settings" }).click();
	await expect(sheet).toBeHidden();

	sheet = await openSheet(page);
	await expect(sheet.getByRole("link", { name: "Settings" })).toBeInViewport({ ratio: 1 });
	await expect(sheet.getByRole("combobox", { name: "Company" })).toHaveText("Globex");
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("widening the window closes the sheet", async ({ page }) => {
	await open(page, MOBILE);
	const sheet = await openSheet(page);
	await page.setViewportSize(DESKTOP);
	await expect(sheet).toBeHidden();
	await expect(nav(page)).toBeVisible();
});

test("the skip link is first, shows on focus and moves the focus to main", async ({ page }) => {
	await open(page, DESKTOP);
	const skipLink = page.getByRole("link", { name: "Skip to content" });
	await expect(skipLink).not.toBeInViewport();
	await page.keyboard.press("Tab");
	await expect(skipLink).toBeFocused();
	await expect(skipLink).toBeInViewport();
	await page.keyboard.press("Enter");
	await expect(page.getByRole("main")).toBeFocused();
	await expect(skipLink).not.toBeInViewport();
});
