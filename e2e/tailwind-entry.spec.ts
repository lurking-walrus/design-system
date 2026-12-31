import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, type Page, test } from "@playwright/test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { type ConsumerApp, createConsumerApp, ONE_BUILD_CSS } from "../src/__tests__/consumer-app";

// An app that runs its own Tailwind build and uses `hidden` and `text-center`
// itself — the two utilities that used to override the components' variants.
const APP_MARKUP = '<p class="hidden text-center">App markup</p>';

let app: ConsumerApp;
let body: string;

test.beforeAll(async () => {
	test.setTimeout(180_000);
	app = createConsumerApp(APP_MARKUP);
	const entry = createRequire(join(app.dir, "app.js")).resolve(
		"@kornorg/design-system/tailwind.css",
	);
	// Rendered from the packed bundle, not from src/.
	const ds = await import(pathToFileURL(join(entry, "../index.mjs")).href);
	body =
		APP_MARKUP +
		renderToStaticMarkup(
			h(
				"div",
				null,
				h(ds.ThemeToggle),
				h(ds.DialogHeader, { id: "header" }, "Title"),
				h(ds.Input, { id: "invalid", "aria-invalid": true }),
			),
		);
});
test.afterAll(() => app?.remove());

async function show(page: Page, ...stylesheets: string[]) {
	const styles = stylesheets.map((css) => `<style>${css}</style>`).join("");
	await page.setContent(
		`<!doctype html><html class="dark"><head>${styles}</head><body>${body}</body></html>`,
	);
}

test("one Tailwind build: component variants beat the app's plain utilities", async ({ page }) => {
	await show(page, app.compile(ONE_BUILD_CSS));

	await expect(page.locator(".lucide-moon")).toBeVisible();
	await expect(page.locator(".lucide-sun")).toBeHidden();
	await expect(page.locator("#header")).toHaveCSS("text-align", "left");
	await expect(page.getByText("App markup")).toBeHidden();
	// The theme's variables reach the page and the component utilities.
	const { background, border, destructive } = await page.evaluate(() => {
		const probe = document.createElement("i");
		probe.style.color = "var(--destructive)";
		document.body.append(probe);
		const invalid = document.querySelector("#invalid") as Element;
		return {
			background: getComputedStyle(document.body).backgroundColor,
			border: getComputedStyle(invalid).borderTopColor,
			destructive: getComputedStyle(probe).color,
		};
	});
	expect(background).toBe("oklch(0.17 0.025 258)");
	expect(border).toBe(destructive);
	await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
});

test("two Tailwind builds: the collision this entry removes", async ({ page }) => {
	const theme = readFileSync(
		join(app.dir, "node_modules/@kornorg/design-system/dist/themes/cobalt.css"),
		"utf8",
	);
	await show(page, theme, app.compile('@import "tailwindcss";'));

	await expect(page.locator(".lucide-moon")).toBeHidden();
	await expect(page.locator("#header")).toHaveCSS("text-align", "center");
});
