import { createHash } from "node:crypto";
import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getThemeInitScript, THEME_INIT_SCRIPT, THEME_INIT_SCRIPT_HASH } from "@/lib/theme-script";
import { THEME_STORAGE_KEY, ThemeScript, ThemeToggle, useTheme } from "./theme-toggle";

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

describe("theme init script", () => {
	it("has a CSP hash that is the SHA-256 of its text", () => {
		const digest = createHash("sha256").update(THEME_INIT_SCRIPT, "utf8").digest("base64");
		expect(THEME_INIT_SCRIPT_HASH).toBe(`sha256-${digest}`);
	});

	it("is exactly what ThemeScript renders, with the nonce", () => {
		const html = renderToStaticMarkup(<ThemeScript nonce="abc123" />);
		expect(html).toBe(`<script nonce="abc123">${THEME_INIT_SCRIPT}</script>`);
		expect(renderToStaticMarkup(<ThemeScript />)).toBe(`<script>${THEME_INIT_SCRIPT}</script>`);
		expect(THEME_INIT_SCRIPT).toBe(getThemeInitScript(THEME_STORAGE_KEY));
	});

	it.each([
		{ stored: "light", osDark: false, dark: false },
		{ stored: "light", osDark: true, dark: false },
		{ stored: "dark", osDark: false, dark: true },
		{ stored: "dark", osDark: true, dark: true },
		{ stored: "system", osDark: false, dark: false },
		{ stored: "system", osDark: true, dark: true },
	])("run as text with $stored stored and OS dark $osDark, leaves dark $dark", (row) => {
		localStorage.setItem(THEME_STORAGE_KEY, row.stored);
		vi.stubGlobal("matchMedia", () => ({ matches: row.osDark }));
		// Start from the other state, so the script has to set or remove the class.
		document.documentElement.classList.toggle("dark", !row.dark);
		new Function(THEME_INIT_SCRIPT)();
		expect(document.documentElement.classList.contains("dark")).toBe(row.dark);
	});
});

describe("useTheme", () => {
	/** A matchMedia whose answer the test can change, telling its listeners. */
	function stubOs() {
		const query = Object.assign(new EventTarget(), { matches: false });
		vi.stubGlobal("matchMedia", () => query);
		return (dark: boolean) =>
			act(() => {
				query.matches = dark;
				query.dispatchEvent(new Event("change"));
			});
	}
	const isDark = () => document.documentElement.classList.contains("dark");

	it("updates resolvedTheme when the OS changes while following it", () => {
		const setOsDark = stubOs();
		const { result } = renderHook(() => useTheme());
		expect(result.current.resolvedTheme).toBe("light");

		setOsDark(true);
		expect(result.current.resolvedTheme).toBe("dark");
		expect(isDark()).toBe(true);

		setOsDark(false);
		expect(result.current.resolvedTheme).toBe("light");
		expect(isDark()).toBe(false);
	});

	it("shares a choice between users of the same storage key only", () => {
		const setOsDark = stubOs();
		const first = renderHook(() => useTheme());
		const second = renderHook(() => useTheme());
		const other = renderHook(() => useTheme("other-key"));

		act(() => first.result.current.setTheme("light"));
		expect(second.result.current.theme).toBe("light");
		expect(other.result.current.theme).toBe("system");

		other.unmount();
		// Nobody is left on "system", so the OS cannot override the choice.
		setOsDark(true);
		expect(isDark()).toBe(false);
	});

	it.each([THEME_STORAGE_KEY, null])("follows a storage event from another tab (key %j)", (key) => {
		stubOs();
		localStorage.setItem(THEME_STORAGE_KEY, "dark");
		const { result } = renderHook(() => useTheme());
		expect(result.current.theme).toBe("dark");

		act(() => {
			if (key === null) localStorage.clear();
			else localStorage.setItem(key, "light");
			window.dispatchEvent(new StorageEvent("storage", { key }));
		});
		expect(result.current.theme).toBe(key === null ? "system" : "light");
		expect(isDark()).toBe(false);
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
