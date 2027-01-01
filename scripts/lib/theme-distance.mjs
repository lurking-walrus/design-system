// How different two themes' `--primary` colours are, in light and in dark. Each
// product has its own theme (docs/THEMES.md), so a new theme must be visibly
// unlike every theme already in the package.
//
// Shared by scripts/theme-distance.mjs (`pnpm themes:distance`) and
// src/__tests__/theme-distance.test.ts, which is what gates CI.
import { oklchToLinearSrgb, parseOklch, tokensInBlock } from "./color-contrast.mjs";

export const MODES = [
	["light", ":root"],
	["dark", "\\.dark"],
];

/**
 * - `hue`: smallest OKLCH hue difference between two hued primaries, degrees.
 * - `ab`: distance in the OKLab a/b plane (ΔE-OK without the lightness term, so
 *   a lighter or darker step of one colour never counts as another colour).
 *   It catches two quiet colours whose hues differ but look alike.
 * - `neutralChroma`: a primary under this counts as neutral. Against a hued
 *   primary it must still be `ab` away.
 * - `neutralTint`: a neutral at or over this chroma still shows its hue, so it
 *   must also be `hue` away from a hued primary: a greyed copy is not a new colour.
 * - `neutralLightness`: how far apart in OKLab L two neutral primaries must be.
 */
export const THRESHOLDS = {
	hue: 30,
	ab: 0.04,
	neutralChroma: 0.04,
	neutralTint: 0.02,
	neutralLightness: 0.25,
};

/**
 * Pairs that were already closer than the thresholds when the check was added.
 * They are kept: no theme is recoloured to make room. Each records what it
 * measured then, and the check fails if a measure that is under its threshold
 * gets smaller. Do not add a pair for a new theme: change the new theme instead.
 */
export const CLOSE_PAIRS = [
	{
		themes: ["cobalt", "modern-neutral"],
		light: { hue: 28.5, ab: 0.148 },
		dark: { hue: 43.5, ab: 0.123 },
	},
	{
		themes: ["jade", "spartan"],
		light: { hue: 14, ab: 0.025 },
		dark: { hue: 12.6, ab: 0.035 },
	},
	{
		themes: ["jade", "sprout"],
		light: { hue: 28, ab: 0.051 },
		dark: { hue: 30, ab: 0.069 },
	},
	{
		themes: ["jade", "walrus"],
		light: { hue: 32.3, ab: 0.047 },
		dark: { hue: 13, ab: 0.031 },
	},
	{
		themes: ["spartan", "sprout"],
		light: { hue: 14, ab: 0.041 },
		dark: { hue: 17.4, ab: 0.06 },
	},
	{
		themes: ["spartan", "walrus"],
		light: { hue: 46.3, ab: 0.061 },
		dark: { hue: 25.6, ab: 0.041 },
	},
];

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** The colour as painted (clipped to sRGB), back in OKLab, with its chroma and hue. */
export function paintedColor(value) {
	const { r, g, b } = oklchToLinearSrgb(parseOklch(value));
	const [lr, lg, lb] = [r, g, b].map(clamp01);
	const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
	const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
	const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
	const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
	const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
	const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
	return { l: L, a: A, b: B, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180) / Math.PI };
}

const round = (value, places) => Number(value.toFixed(places));

/** Compare two oklch() primaries. `distinct` is the verdict for one mode. */
export function comparePrimaries(first, second, thresholds = THRESHOLDS) {
	const [p, q] = [first, second].map(paintedColor);
	const neutrals = [p, q].filter((color) => color.c < thresholds.neutralChroma).length;
	if (neutrals === 2) {
		const lightness = round(Math.abs(p.l - q.l), 3);
		return { kind: "neutral", lightness, distinct: lightness >= thresholds.neutralLightness };
	}
	const turn = Math.abs(p.h - q.h) % 360;
	const hue = round(Math.min(turn, 360 - turn), 1);
	const ab = round(Math.hypot(p.a - q.a, p.b - q.b), 3);
	if (neutrals === 1) {
		if (Math.min(p.c, q.c) < thresholds.neutralTint) {
			return { kind: "neutral-hued", ab, distinct: ab >= thresholds.ab };
		}
		return { kind: "neutral-hued", hue, ab, distinct: hue >= thresholds.hue && ab >= thresholds.ab };
	}
	return { kind: "hued", hue, ab, distinct: hue >= thresholds.hue && ab >= thresholds.ab };
}

/** `{ name: css source }` → `{ name: { light, dark } }` primaries. */
export function themePrimaries(sources) {
	return Object.fromEntries(
		Object.entries(sources).map(([name, css]) => [
			name,
			Object.fromEntries(
				MODES.map(([mode, selector]) => {
					const primary = tokensInBlock(css, selector).get("primary");
					if (!primary) throw new Error(`Theme "${name}" has no ${mode} --primary`);
					return [mode, primary];
				}),
			),
		]),
	);
}

/** Every pair of themes, compared in both modes. */
export function themePairs(primaries, thresholds = THRESHOLDS) {
	const names = Object.keys(primaries).sort();
	return names.flatMap((a, i) =>
		names.slice(i + 1).map((b) => ({
			themes: [a, b],
			...Object.fromEntries(
				MODES.map(([mode]) => [
					mode,
					comparePrimaries(primaries[a][mode], primaries[b][mode], thresholds),
				]),
			),
		})),
	);
}

const key = (themes) => [...themes].sort().join(" + ");

/** What is wrong with these themes, one message per problem; empty means they pass. */
export function checkDistances(primaries, closePairs = CLOSE_PAIRS, thresholds = THRESHOLDS) {
	const problems = [];
	const allowed = new Map(closePairs.map((pair) => [key(pair.themes), pair]));
	for (const pair of themePairs(primaries, thresholds)) {
		const name = key(pair.themes);
		const record = allowed.get(name);
		allowed.delete(name);
		if (MODES.every(([mode]) => pair[mode].distinct)) {
			if (record) problems.push(`${name}: no longer close; remove it from CLOSE_PAIRS`);
			continue;
		}
		for (const [mode] of MODES) {
			const now = pair[mode];
			if (now.distinct) continue;
			if (!record) {
				problems.push(`${name} (${mode}): too close, ${describe(now)}`);
				continue;
			}
			for (const measure of ["hue", "ab", "lightness"]) {
				if (now[measure] === undefined) continue;
				// A measure may move freely while it stays at or over its threshold.
				const floor = Math.min(
					record[mode]?.[measure] ?? Number.POSITIVE_INFINITY,
					thresholds[measure === "lightness" ? "neutralLightness" : measure],
				);
				if (now[measure] < floor) {
					problems.push(`${name} (${mode}): ${measure} fell to ${now[measure]} from ${floor}`);
				}
			}
		}
	}
	for (const name of allowed.keys()) problems.push(`${name}: in CLOSE_PAIRS but not a pair`);
	return problems;
}

/** One comparison as table text: `14.0° / 0.023`. */
export function describe(result) {
	if (result.hue === undefined && result.kind === "neutral-hued") {
		return `neutral and hued, ab ${result.ab.toFixed(3)}`;
	}
	if (result.kind === "neutral") return `neutrals, ΔL ${result.lightness.toFixed(3)}`;
	return `${result.hue.toFixed(1)}° / ${result.ab.toFixed(3)}`;
}

/** The pairs as a Markdown table, closest first. */
export function distanceTable(primaries, closePairs = CLOSE_PAIRS) {
	const kept = new Set(closePairs.map((pair) => key(pair.themes)));
	const closeness = (pair) =>
		Math.min(...MODES.map(([mode]) => pair[mode].hue ?? Number.POSITIVE_INFINITY));
	const rows = themePairs(primaries)
		.sort((p, q) => closeness(p) - closeness(q))
		.map((pair) => {
			const distinct = MODES.every(([mode]) => pair[mode].distinct);
			const status = distinct ? "distinct" : kept.has(key(pair.themes)) ? "kept" : "**too close**";
			return `| ${pair.themes.join(" | ")} | ${describe(pair.light)} | ${describe(pair.dark)} | ${status} |`;
		});
	return [
		"| Theme | Theme | Light (hue / ab) | Dark (hue / ab) | Status |",
		"|---|---|---|---|---|",
		...rows,
	].join("\n");
}

/**
 * The whole-degree OKLCH hues at which a hued primary would still be `hue` away from every
 * hued theme, in one mode, as `[from, to]` ranges. Chroma decides the a/b distance, so a
 * quiet colour inside a range can still fail.
 */
function freeHueList(primaries, mode, thresholds) {
	const taken = Object.values(primaries)
		.map((primary) => paintedColor(primary[mode]))
		.filter((color) => color.c >= thresholds.neutralChroma);
	return Array.from({ length: 360 }, (_, hue) => hue).filter((hue) =>
		taken.every((color) => {
			const turn = Math.abs(hue - color.h) % 360;
			return round(Math.min(turn, 360 - turn), 1) >= thresholds.hue;
		}),
	);
}

function ranges(hues) {
	const found = [];
	for (const hue of hues) {
		const last = found.at(-1);
		if (last && last[1] === hue - 1) last[1] = hue;
		else found.push([hue, hue]);
	}
	return found;
}

/** The free hues in light, in dark and in both, as `[from, to]` ranges. */
export function freeHues(primaries, thresholds = THRESHOLDS) {
	const [light, dark] = MODES.map(([mode]) => freeHueList(primaries, mode, thresholds));
	const both = light.filter((hue) => dark.includes(hue));
	return { light: ranges(light), dark: ranges(dark), both: ranges(both) };
}

/** The free hues as a Markdown table. */
export function freeHueTable(primaries) {
	const text = (found) => found.map(([from, to]) => `${from}° to ${to}°`).join(", ") || "none";
	const free = freeHues(primaries);
	return [
		"| Mode | Free hues for a new hued theme |",
		"|---|---|",
		`| Light | ${text(free.light)} |`,
		`| Dark | ${text(free.dark)} |`,
		`| Both | ${text(free.both)} |`,
	].join("\n");
}

const FREE = /(<!-- theme-free-hues:start -->\n)[\s\S]*?(\n<!-- theme-free-hues:end -->)/;

/** `doc` with the free-hue table between its markers replaced. */
export function withFreeHues(doc, table) {
	if (!FREE.test(doc)) throw new Error("No theme-free-hues markers found");
	return doc.replace(FREE, (_, start, end) => `${start}${table}${end}`);
}

const TABLE = /(<!-- theme-distance:start -->\n)[\s\S]*?(\n<!-- theme-distance:end -->)/;

/** `doc` with the table between its markers replaced. */
export function withTable(doc, table) {
	if (!TABLE.test(doc)) throw new Error("No theme-distance markers found");
	return doc.replace(TABLE, (_, start, end) => `${start}${table}${end}`);
}
