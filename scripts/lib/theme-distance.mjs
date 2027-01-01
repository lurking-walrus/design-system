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
 * - `hueWithNeutrals`: two hued primaries may be this close in hue, instead of `hue`,
 *   when the themes' neutrals differ in that mode.
 * - `neutralsDelta`: neutrals differ when `--background` is at least this far apart in
 *   OKLab (ΔE-OK, lightness included), or
 * - `inkTint`: when `--foreground` is at least this far apart in the a/b plane. A lighter
 *   or darker ink is not seen, so lightness never counts.
 * - `neutralChroma`: a primary under this counts as neutral. Against a hued
 *   primary it must still be `ab` away.
 * - `neutralTint`: a neutral at or over this chroma still shows its hue, so it
 *   must also be `hue` away from a hued primary: a greyed copy is not a new colour.
 * - `neutralLightness`: how far apart in OKLab L two neutral primaries must be.
 */
export const THRESHOLDS = {
	hue: 30,
	hueWithNeutrals: 20,
	neutralsDelta: 0.035,
	inkTint: 0.04,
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
		themes: ["jade", "walrus"],
		light: { hue: 32.3, ab: 0.047 },
		dark: { hue: 13, ab: 0.031 },
	},
	{
		themes: ["spartan", "sprout"],
		light: { hue: 14, ab: 0.041 },
		dark: { hue: 17.4, ab: 0.06 },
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

export const NEUTRAL_TOKENS = ["background", "foreground"];

/** How far apart two themes' ground (`--background`, ΔE-OK) and ink tint (`--foreground`, a/b) are. */
export function neutralDistance(first, second) {
	const pair = (token) => [first[token], second[token]].map(paintedColor);
	const [p, q] = pair("background");
	const [s, t] = pair("foreground");
	return {
		ground: round(Math.hypot(p.l - q.l, p.a - q.a, p.b - q.b), 3),
		ink: round(Math.hypot(s.a - t.a, s.b - t.b), 3),
	};
}

const neutralsDiffer = ({ ground, ink }, thresholds) =>
	ground >= thresholds.neutralsDelta || ink >= thresholds.inkTint;

const SAME_NEUTRALS = { ground: 0, ink: 0 };

/**
 * Compare two oklch() primaries. `distinct` is the verdict for one mode. `neutrals` is the
 * themes' neutralDistance in that mode; without it the neutrals count as the same.
 */
export function comparePrimaries(first, second, thresholds = THRESHOLDS, neutrals = SAME_NEUTRALS) {
	const [p, q] = [first, second].map(paintedColor);
	const greys = [p, q].filter((color) => color.c < thresholds.neutralChroma).length;
	if (greys === 2) {
		const lightness = round(Math.abs(p.l - q.l), 3);
		return { kind: "neutral", lightness, distinct: lightness >= thresholds.neutralLightness };
	}
	const turn = Math.abs(p.h - q.h) % 360;
	const hue = round(Math.min(turn, 360 - turn), 1);
	const ab = round(Math.hypot(p.a - q.a, p.b - q.b), 3);
	if (greys === 1) {
		if (Math.min(p.c, q.c) < thresholds.neutralTint) {
			return { kind: "neutral-hued", ab, distinct: ab >= thresholds.ab };
		}
		return { kind: "neutral-hued", hue, ab, distinct: hue >= thresholds.hue && ab >= thresholds.ab };
	}
	const minHue = neutralsDiffer(neutrals, thresholds) ? thresholds.hueWithNeutrals : thresholds.hue;
	return { kind: "hued", hue, ab, neutrals, distinct: hue >= minHue && ab >= thresholds.ab };
}

/** `{ name: css source }` → `{ name: { light, dark, neutrals } }`, the colours compared. */
export function themePrimaries(sources) {
	return Object.fromEntries(
		Object.entries(sources).map(([name, css]) => {
			const theme = { neutrals: {} };
			for (const [mode, selector] of MODES) {
				const tokens = tokensInBlock(css, selector);
				const value = (token) => {
					const found = tokens.get(token);
					if (!found) throw new Error(`Theme "${name}" has no ${mode} --${token}`);
					return found;
				};
				theme[mode] = value("primary");
				theme.neutrals[mode] = Object.fromEntries(
					NEUTRAL_TOKENS.map((token) => [token, value(token)]),
				);
			}
			return [name, theme];
		}),
	);
}

/** Every pair of themes, compared in both modes. */
export function themePairs(primaries, thresholds = THRESHOLDS) {
	const names = Object.keys(primaries).sort();
	return names.flatMap((a, i) =>
		names.slice(i + 1).map((b) => ({
			themes: [a, b],
			...Object.fromEntries(
				MODES.map(([mode]) => {
					const [first, second] = [primaries[a], primaries[b]].map((t) => t.neutrals?.[mode]);
					const neutrals = first && second ? neutralDistance(first, second) : SAME_NEUTRALS;
					return [
						mode,
						comparePrimaries(primaries[a][mode], primaries[b][mode], thresholds, neutrals),
					];
				}),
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
			const byNeutrals = MODES.some(([mode]) => pair[mode].hue < THRESHOLDS.hue);
			const status = distinct
				? byNeutrals
					? `distinct by neutrals (ground / ink: ${MODES.map(([mode]) => `${pair[mode].neutrals.ground.toFixed(3)} / ${pair[mode].neutrals.ink.toFixed(3)}`).join(", ")})`
					: "distinct"
				: kept.has(key(pair.themes))
					? "kept"
					: "**too close**";
			return `| ${pair.themes.join(" | ")} | ${describe(pair.light)} | ${describe(pair.dark)} | ${status} |`;
		});
	return [
		"| Theme | Theme | Light (hue / ab) | Dark (hue / ab) | Status |",
		"|---|---|---|---|---|",
		...rows,
	].join("\n");
}

/**
 * The whole-degree OKLCH hues at which a hued primary would be far enough from every hued
 * theme in one mode, as `[from, to]` ranges. The hue needed depends on the new theme's
 * neutrals (`null`: unlike every theme's). Chroma decides the a/b distance, so a quiet
 * colour inside a range can still fail.
 */
function freeHueList(primaries, mode, neutrals, thresholds) {
	const taken = Object.values(primaries)
		.map((theme) => ({ theme, color: paintedColor(theme[mode]) }))
		.filter(({ color }) => color.c >= thresholds.neutralChroma)
		.map(({ theme, color }) => {
			const theirs = theme.neutrals?.[mode];
			const differ =
				neutrals === null ||
				(theirs && neutralsDiffer(neutralDistance(neutrals[mode], theirs), thresholds));
			return { h: color.h, min: differ ? thresholds.hueWithNeutrals : thresholds.hue };
		});
	return Array.from({ length: 360 }, (_, hue) => hue).filter((hue) =>
		taken.every(({ h, min }) => {
			const turn = Math.abs(hue - h) % 360;
			return round(Math.min(turn, 360 - turn), 1) >= min;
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

/**
 * The free hues in light, in dark and in both, as `[from, to]` ranges.
 * @param {Record<string, any>} primaries
 * @param {Record<string, any> | null} [neutrals]
 */
export function freeHues(primaries, neutrals = null, thresholds = THRESHOLDS) {
	const [light, dark] = MODES.map(([mode]) =>
		freeHueList(primaries, mode, neutrals, thresholds),
	);
	const both = light.filter((hue) => dark.includes(hue));
	return { light: ranges(light), dark: ranges(dark), both: ranges(both) };
}

/** The neutrals the table is worked out for: a zinc theme's, a warm-paper theme's, none. */
const NEUTRAL_EXAMPLES = [
	["Zinc, as `modern-neutral`", "modern-neutral"],
	["Warm paper, as `paper`", "paper"],
	["Unlike every theme (best case)", null],
];

/** The free hues as a Markdown table. */
export function freeHueTable(primaries) {
	const text = (found) => found.map(([from, to]) => `${from}° to ${to}°`).join(", ") || "none";
	const rows = NEUTRAL_EXAMPLES.filter(([, name]) => name === null || primaries[name]).map(
		([label, name]) => {
			const free = freeHues(primaries, name === null ? null : primaries[name].neutrals);
			return `| ${label} | ${text(free.light)} | ${text(free.dark)} | ${text(free.both)} |`;
		},
	);
	return [
		"| New theme's neutrals | Free in light | Free in dark | Free in both |",
		"|---|---|---|---|",
		...rows,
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
