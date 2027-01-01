// @vitest-environment node
//
// Packs the package and builds a small app's stylesheet against it. The same
// set-up is checked in a real browser by e2e/tailwind-entry.spec.ts (local only).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { THEME_INIT_SCRIPT, THEME_INIT_SCRIPT_HASH } from "../lib/theme-script";
import { type ConsumerApp, createConsumerApp, ONE_BUILD_CSS } from "./consumer-app";
import { tokensInBlock } from "./theme-tokens";

const THEMES_DIR = join(__dirname, "../styles/themes");
const themes = readdirSync(THEMES_DIR)
	.filter((file) => file.endsWith(".css"))
	.map((file) => file.slice(0, -4));

let app: ConsumerApp;
let packageDir: string;

beforeAll(() => {
	app = createConsumerApp('<p class="hidden text-center">App markup</p>');
	packageDir = join(app.dir, "node_modules/@kornorg/design-system");
}, 180_000);
afterAll(() => app?.remove());

/** One marker each from Tailwind's base styles and utilities layer, and an app utility. */
function tailwindCopies(css: string) {
	const count = (marker: RegExp) => css.match(marker)?.length ?? 0;
	return {
		base: count(/-webkit-text-size-adjust:/g),
		utilities: count(/^@layer utilities \{/gm),
		hidden: count(/^\s*\.hidden \{/gm),
	};
}

/** Every class that has a rule in the stylesheet, unescaped. */
function classesIn(css: string): Set<string> {
	const names = css.matchAll(/\.((?:\\.|[\w-])+)/g);
	return new Set([...names].map((match) => (match[1] ?? "").replace(/\\(.)/g, "$1")));
}

describe("an app with its own Tailwind build", () => {
	it("gets Tailwind's base styles and utilities once", () => {
		expect(tailwindCopies(app.compile(ONE_BUILD_CSS))).toEqual({
			base: 1,
			utilities: 1,
			hidden: 1,
		});
	});

	it("would get them twice from a self-contained theme", () => {
		const css = app.compile(
			'@import "tailwindcss";\n@import "@kornorg/design-system/themes/cobalt.css";',
		);
		expect(tailwindCopies(css)).toEqual({ base: 2, utilities: 2, hidden: 2 });
	});

	it("generates every class the built components use", () => {
		const generated = classesIn(app.compile(ONE_BUILD_CSS));
		const bundle = readFileSync(join(packageDir, "dist/index.mjs"), "utf8");
		const words = new Set(bundle.split(/[\s"'`]+/));
		// The self-contained theme is the reference for which words are classes.
		const reference = classesIn(readFileSync(join(packageDir, "dist/themes/cobalt.css"), "utf8"));
		const used = reference.intersection(words);

		expect(used.size).toBeGreaterThan(100);
		expect([...used]).toEqual(
			expect.arrayContaining([
				"dark:block",
				"sm:text-left",
				"bg-primary",
				"motion-safe:data-[state=open]:animate-in",
			]),
		);
		expect([...used.difference(generated)]).toEqual([]);
	});

	it("still loads the Geist fonts, from files that are in the package", () => {
		const fonts = readFileSync(join(packageDir, "dist/fonts.css"), "utf8");
		const urls = [...fonts.matchAll(/url\("([^"]+)"\)/g)].map((match) => match[1] ?? "");
		expect(urls).toHaveLength(6);
		for (const url of urls) expect(existsSync(join(packageDir, "dist", url)), url).toBe(true);
		expect(app.compile(ONE_BUILD_CSS).match(/@font-face/g)).toHaveLength(6);
	});
});

describe("variables-only themes", () => {
	it("found the themes", () => {
		expect(themes).toContain("modern-neutral");
	});

	it.each(themes)("%s.vars.css has only the theme's custom properties", (theme) => {
		const css = readFileSync(join(packageDir, `dist/themes/${theme}.vars.css`), "utf8");
		const source = readFileSync(join(THEMES_DIR, `${theme}.css`), "utf8");

		// Exactly two blocks, holding nothing but `--name: value;` declarations.
		const declarations = String.raw`\{(?:\s*--[\w-]+:[^;{}@]+;)+\s*\}`;
		expect(css).toMatch(
			new RegExp(String.raw`^:root ${declarations}\s*\.dark ${declarations}\s*$`),
		);
		for (const selector of [":root", "\\.dark"]) {
			expect(tokensInBlock(css, selector)).toEqual(tokensInBlock(source, selector));
		}
	});
});

describe("files for products that are not React", () => {
	const pascal = (name: string) => name.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
	const subpaths = [
		"tokens/tokens.json",
		...themes.flatMap((theme) => [
			`tokens/${theme}.json`,
			`tokens/${theme}.hex.css`,
			`swift/${pascal(theme)}Tokens.swift`,
			`terminal/${theme}.json`,
		]),
	];

	it.each(subpaths)("ships and exports ./%s", (subpath) => {
		const resolved = createRequire(join(app.dir, "app.js")).resolve(
			`@kornorg/design-system/${subpath}`,
		);
		expect(resolved).toBe(join(packageDir, "dist", subpath));
		expect(app.packedFiles).toContain(`dist/${subpath}`);
	});

	it("lists every theme in the index, and nothing else", () => {
		const index = JSON.parse(readFileSync(join(packageDir, "dist/tokens/tokens.json"), "utf8"));
		expect(index.themes.map((theme: { name: string }) => theme.name)).toEqual(themes);
		const files = index.themes.flatMap((theme: Record<string, string>) =>
			Object.values(theme).filter((value) => value !== theme.name),
		);
		expect([...files, "tokens/tokens.json"].sort()).toEqual([...subpaths].sort());
	});
});

describe("package exports in the tarball", () => {
	it.each([
		["tailwind.css", "dist/tailwind.css"],
		...themes.map((theme) => [`themes/${theme}.vars.css`, `dist/themes/${theme}.vars.css`]),
		["styles.css", "dist/styles.css"],
		...themes.map((theme) => [`themes/${theme}.css`, `dist/themes/${theme}.css`]),
	])("resolves ./%s", (subpath, file) => {
		const resolved = createRequire(join(app.dir, "app.js")).resolve(
			`@kornorg/design-system/${subpath}`,
		);
		expect(resolved).toBe(join(packageDir, file as string));
		expect(app.packedFiles).toContain(file);
	});

	it("ships theme-init.js holding exactly the exported script", () => {
		const resolved = createRequire(join(app.dir, "app.js")).resolve(
			"@kornorg/design-system/theme-init.js",
		);
		expect(resolved).toBe(join(packageDir, "dist/theme-init.js"));
		expect(app.packedFiles).toContain("dist/theme-init.js");
		expect(readFileSync(resolved, "utf8")).toBe(THEME_INIT_SCRIPT);
	});

	it("exports the script from a module that server code can import", () => {
		const module = join(packageDir, "dist/theme-script.mjs");
		expect(readFileSync(module, "utf8")).not.toContain("use client");
		const values = execFileSync(
			process.execPath,
			[
				"--input-type=module",
				"-e",
				'import * as m from "@kornorg/design-system/theme-script"; console.log(JSON.stringify([m.THEME_INIT_SCRIPT, m.THEME_INIT_SCRIPT_HASH]));',
			],
			{ cwd: app.dir, encoding: "utf8" },
		);
		expect(JSON.parse(values)).toEqual([THEME_INIT_SCRIPT, THEME_INIT_SCRIPT_HASH]);
		expect(existsSync(join(packageDir, "dist/theme-script.d.ts"))).toBe(true);
	});

	it("still resolves the JavaScript entries", () => {
		const { exports } = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
		for (const entry of [exports["."], exports["./tokens"]]) {
			for (const file of [entry.types, entry.import]) {
				expect(existsSync(join(packageDir, file)), file).toBe(true);
			}
		}
	});
});
