import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_STORAGE_KEY, ThemeScript, ThemeToggle } from "./theme-toggle";

afterEach(() => {
	document.documentElement.classList.remove("dark");
	localStorage.clear();
	vi.unstubAllGlobals();
});

/** Evaluate the generated script the way the browser would before first paint. */
function runThemeScript({ storageKey, osDark }: { storageKey?: string; osDark: boolean }) {
	vi.stubGlobal("matchMedia", () => ({ matches: osDark }));
	const { container } = render(<ThemeScript storageKey={storageKey} />);
	new Function(container.querySelector("script")?.innerHTML ?? "")();
	return document.documentElement.classList.contains("dark");
}

describe("ThemeScript", () => {
	it("renders a blocking inline script that references the storage key", () => {
		const { container } = render(<ThemeScript />);
		const script = container.querySelector("script");
		expect(script).toBeDefined();
		expect(script?.innerHTML).toContain(THEME_STORAGE_KEY);
	});

	it.each([
		{ stored: "dark", osDark: false, dark: true },
		{ stored: "light", osDark: true, dark: false },
		{ stored: "system", osDark: true, dark: true },
		{ stored: "system", osDark: false, dark: false },
		{ stored: null, osDark: true, dark: true },
		{ stored: null, osDark: false, dark: false },
	])("with $stored stored and OS dark $osDark, sets dark to $dark", ({ stored, osDark, dark }) => {
		if (stored !== null) localStorage.setItem(THEME_STORAGE_KEY, stored);
		expect(runThemeScript({ osDark })).toBe(dark);
	});

	it.each([
		"</script><script>alert(1)</script>",
		"</SCRIPT >",
		"<!--<script>",
		'quote " backslash \\ newline \n separators \u2028\u2029',
	])("keeps the storage key %j inside the script and reads it unchanged", (storageKey) => {
		const html = renderToStaticMarkup(<ThemeScript storageKey={storageKey} />);
		const parsed = new DOMParser().parseFromString(html, "text/html");
		expect(parsed.querySelectorAll("script")).toHaveLength(1);
		expect(html.match(/</g)).toHaveLength(2); // only <script> and </script>

		localStorage.setItem(storageKey, "dark");
		expect(runThemeScript({ storageKey, osDark: false })).toBe(true);
	});
});

describe("ThemeToggle", () => {
	it("renders a labeled toggle button", () => {
		render(<ThemeToggle />);
		expect(screen.getByRole("button", { name: "Toggle theme" })).toBeDefined();
	});

	it("flips the `dark` class on <html> when clicked", async () => {
		render(<ThemeToggle />);
		expect(document.documentElement.classList.contains("dark")).toBe(false);

		await userEvent.click(screen.getByRole("button", { name: "Toggle theme" }));
		expect(document.documentElement.classList.contains("dark")).toBe(true);

		await userEvent.click(screen.getByRole("button", { name: "Toggle theme" }));
		expect(document.documentElement.classList.contains("dark")).toBe(false);
	});

	it("persists the chosen mode under its storage key", async () => {
		render(<ThemeToggle />);
		await userEvent.click(screen.getByRole("button", { name: "Toggle theme" }));
		expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
	});
});
