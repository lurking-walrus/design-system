// @vitest-environment node
//
// The colour conversion and the files built from it (scripts/lib/gamut.mjs and
// token-export.mjs). That the files are in the package is checked in
// tailwind-entry.test.ts, which packs it.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
	contrastRatio,
	oklchToLinearSrgb,
	parseOklch,
	scoreStatus,
	scoreThemeMode,
	tokensInBlock,
} from "../../scripts/lib/color-contrast.mjs";
import { oklchToHex } from "../../scripts/lib/gamut.mjs";
import { exportTheme, nearestAnsi256 } from "../../scripts/lib/token-export.mjs";
import { fontSize, fontWeight, spacing } from "../tokens";

const THEMES_DIR = join(__dirname, "../styles/themes");
const themes = readdirSync(THEMES_DIR).map((file) => file.replace(/\.css$/, ""));
const source = (theme: string) =>
	readFileSync(join(THEMES_DIR, `${theme}.css`), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

const hex = (oklch: string) => oklchToHex(parseOklch(oklch));

describe("oklch → hex", () => {
	// Reference values: the in-gamut ones match what Chromium paints on a canvas;
	// all of them match colorjs.io's `toGamut({ method: "css" })`, the CSS Color 4
	// algorithm. Chromium clips channels instead for the out-of-gamut ones.
	it.each([
		["oklch(1 0 0)", "#ffffff"],
		["oklch(0 0 0)", "#000000"],
		["oklch(0.21 0.006 285.9)", "#18181b"],
		["oklch(0.967 0.001 286.4)", "#f4f4f5"],
		["oklch(0.628 0.2577 29.23)", "#ff0000"],
		// Out of gamut.
		["oklch(0.5 0.1 200)", "#00747a"],
		["oklch(0.585 0.233 277.1)", "#615fff"],
		["oklch(0.696 0.17 162.5)", "#00bc7d"],
		["oklch(0.626 0.16 168)", "#00a376"],
		["oklch(0.7 0.4 150)", "#00c248"],
		["oklch(0.9 0.3 100)", "#ffdf00"],
		["oklch(0.4 0.35 265)", "#0f00e3"],
	])("%s is %s", (oklch, expected) => {
		expect(hex(oklch)).toBe(expected);
	});

	it("adds an alpha byte only below 1", () => {
		expect(hex("oklch(1 0 0 / 0.1)")).toBe("#ffffff1a");
		expect(hex("oklch(0 0 0 / 1)")).toBe("#000000");
	});
});

/** WCAG contrast of two opaque `#rrggbb`, from the definition. */
function hexContrast(a: string, b: string) {
	const [hi, lo] = [a, b]
		.map((value) => {
			const [r, g, bl] = [1, 3, 5].map((i) => {
				const s = Number.parseInt(value.slice(i, i + 2), 16) / 255;
				return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
			}) as [number, number, number];
			return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
		})
		.sort((x, y) => y - x) as [number, number];
	return (hi + 0.05) / (lo + 0.05);
}

const outOfGamut = (oklch: string) =>
	Object.values(oklchToLinearSrgb(parseOklch(oklch))).some((v) => v < -0.0005 || v > 1.0005);

describe.each(themes)("%s hex colours keep their contrast", (theme) => {
	// The contrast check clips the channels of a colour outside sRGB, as browsers
	// do today; the export reduces its chroma. So a pair with such a colour may
	// differ a little more, and must still meet its threshold.
	it.each([":root", "\\.dark"])("%s", (selector) => {
		const tokens: Map<string, string> = tokensInBlock(source(theme), selector);
		for (const pair of [...scoreThemeMode(tokens), ...scoreStatus(tokens)]) {
			const fg = tokens.get(pair.fg) as string;
			const bg = tokens.get(pair.bg) as string;
			const ratio = hexContrast(hex(fg), hex(bg));
			const name = `${pair.fg} on ${pair.bg}`;
			const limit = outOfGamut(fg) || outOfGamut(bg) ? 0.13 : 0.05;
			expect(Math.abs(ratio - pair.ratio), name).toBeLessThanOrEqual(limit);
			expect(ratio, name).toBeGreaterThanOrEqual(pair.minRatio);
		}
	});

	it("scores in-gamut pairs as the check does", () => {
		const [a, b] = ["oklch(0.21 0.006 285.9)", "oklch(1 0 0)"];
		expect(hexContrast(hex(a), hex(b))).toBeCloseTo(contrastRatio(parseOklch(a), parseOklch(b)), 2);
	});
});

describe.each(themes)("%s exports", (theme) => {
	const css = readFileSync(join(THEMES_DIR, `${theme}.css`), "utf8");
	const vars = source(theme).replace(/^@import .*;$/gm, "");
	const files: Record<string, string> = exportTheme({
		theme,
		css,
		vars,
		scales: { spacing, fontSize, fontWeight },
		version: "1.2.3",
	});
	const file = (start: string, end: string) =>
		Object.entries(files).find(([path]) => path.startsWith(start) && path.endsWith(end))?.[1] ?? "";

	it("writes design tokens with a $type and a hex for every colour", () => {
		const tokens = JSON.parse(file("tokens/", ".json"));
		const names = [...tokensInBlock(source(theme), ":root").keys()].filter(
			(name) => !name.startsWith("shadow"),
		);
		for (const mode of ["light", "dark"]) {
			expect(Object.keys(tokens.color[mode]).sort()).toEqual([...names].sort());
			for (const token of Object.values<{ $value: string }>(tokens.color[mode])) {
				expect(token.$value).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
			}
			expect(tokens.shadow[mode].md.$value).toHaveLength(2);
		}
		expect(tokens.color.$type).toBe("color");
		expect(tokens.spacing["0-5"].$value).toBe("0.125rem");
		expect(tokens.lineHeight.base.$value).toBe(1.5);
		expect(tokens.fontFamily.sans.$value[0]).toBe("Geist");
	});

	it("writes the variables as hex, with a colour scheme per mode", () => {
		const hexCss = file("tokens/", ".hex.css");
		expect(hexCss).not.toContain("oklch");
		expect(hexCss).toMatch(/:root \{\n\tcolor-scheme: light;/);
		expect(hexCss).toMatch(/\.dark \{\n\tcolor-scheme: dark;/);
		const names = (text: string) => [...text.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]);
		expect(names(hexCss)).toEqual(names(vars));
	});

	it("writes Swift that names its source", () => {
		const swift = file("swift/", ".swift");
		expect(swift).toContain(`the ${theme} theme of @kornorg/design-system 1.2.3. Do not edit`);
		expect(swift).toMatch(
			/static let cardForeground = SwiftUI\.Color\(light: 0x[0-9A-F]{8}, dark:/,
		);
		expect(swift).toContain("static let s0_5: CGFloat = 2");
		expect(swift).toContain("static let xl2: CGFloat = 24");
	});

	it("writes terminal colours for both kinds of terminal", () => {
		const terminal = JSON.parse(file("terminal/", ".json"));
		expect(terminal.README).toContain("NO_COLOR");
		for (const mode of ["light", "dark"]) {
			expect(Object.keys(terminal[mode])).toEqual([
				"success",
				"warning",
				"destructive",
				"muted",
				"primary",
			]);
			for (const { hex: value, ansi256 } of Object.values<{ hex: string; ansi256: number }>(
				terminal[mode],
			)) {
				expect(ansi256).toBe(nearestAnsi256(value));
			}
		}
	});
});

describe("the nearest 256-colour index", () => {
	it.each([
		["#000000", 16],
		["#ffffff", 231],
		["#ff0000", 196],
		["#808080", 244],
		["#5f87af", 67],
	])("of %s is %i", (value, index) => {
		expect(nearestAnsi256(value)).toBe(index);
	});
});
