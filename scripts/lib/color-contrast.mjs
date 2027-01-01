// Pure color math for WCAG contrast checking of the design tokens, which are
// authored in oklch() (see src/styles/themes/*.css). No CSS engine is
// available outside a browser, so this reimplements just enough of the
// CSS Color 4 oklch → sRGB pipeline to score contrast — not a general
// color-conversion library.
//
// Shared by scripts/check-contrast.mjs (regenerates the recorded report) and
// src/__tests__/theme-contrast.test.ts (asserts the same numbers in CI), so
// the two can never drift against each other.

/** Parse `oklch(L C H)` or `oklch(L C H / A)` into { l, c, h, alpha }. Alpha defaults to 1. */
export function parseOklch(value) {
	const match = value
		.trim()
		.match(
			/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+))?\s*\)$/,
		);
	if (!match) {
		throw new Error(`Not a plain oklch() value: "${value}"`);
	}
	const [, l, c, h, a] = match;
	return {
		l: Number(l),
		c: Number(c),
		h: Number(h),
		alpha: a === undefined ? 1 : Number(a),
	};
}

/**
 * oklch → linear sRGB, via OKLab. Returns { r, g, b } in linear light,
 * *not* clamped to [0, 1] — a token can be slightly out of gamut, and
 * clamping belongs to the caller (relativeLuminance clamps before use).
 * https://www.w3.org/TR/css-color-4/#color-conversion-code
 */
export function oklchToLinearSrgb({ l, c, h }) {
	const hRad = (h * Math.PI) / 180;
	const a = c * Math.cos(hRad);
	const b = c * Math.sin(hRad);

	const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
	const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
	const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

	const l3 = l_ ** 3;
	const m3 = m_ ** 3;
	const s3 = s_ ** 3;

	return {
		r: +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
		g: -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
		b: -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3,
	};
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/**
 * WCAG 2.x relative luminance (uses *linear* RGB directly — oklch → linear
 * sRGB already is the linearized value the WCAG formula asks for, so no
 * separate gamma step is needed here).
 * https://www.w3.org/TR/WCAG21/#dfn-relative-luminance
 */
export function relativeLuminance(oklchValue) {
	return srgbLuminance(toSrgb(oklchValue));
}

const luminanceRatio = (lA, lB) => {
	const lighter = Math.max(lA, lB);
	const darker = Math.min(lA, lB);
	return (lighter + 0.05) / (darker + 0.05);
};

/** WCAG contrast ratio between two oklch() values, in the range [1, 21]. */
export function contrastRatio(oklchA, oklchB) {
	return luminanceRatio(relativeLuminance(oklchA), relativeLuminance(oklchB));
}

// Browsers blend translucent colors on the gamma-encoded sRGB values, so the
// compositing below happens there and luminance is linearized again after.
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

const encodeSrgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const decodeSrgb = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

// Screens paint 8 bits per channel, and rounding to them can take a ratio that is
// just over a threshold to just under it, so every colour is scored as painted.
const to8Bit = (v) => Math.round(v * 255) / 255;

function toSrgb(oklchValue) {
	const { r, g, b } = oklchToLinearSrgb(oklchValue);
	return [r, g, b].map((v) => to8Bit(encodeSrgb(clamp01(v))));
}

/** `top` at `alpha` over the opaque sRGB color `bottom`. */
const composite = (top, alpha, bottom) =>
	top.map((v, i) => to8Bit(v * alpha + bottom[i] * (1 - alpha)));

function srgbLuminance(rgb) {
	const [r, g, b] = rgb.map(decodeSrgb);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * The foreground/background token pairs worth measuring: every place a
 * component renders text (or an icon carrying meaning) directly on a
 * token-colored surface. `minRatio` is the WCAG 2.1 threshold that applies —
 * 4.5 (AA, normal text). Button labels and badges are 12-16px `font-medium`,
 * which is not "large text", so status fills and `primary` get 4.5 too.
 */
export const TOKEN_PAIRS = [
	{ fg: "foreground", bg: "background", minRatio: 4.5 },
	{ fg: "card-foreground", bg: "card", minRatio: 4.5 },
	{ fg: "popover-foreground", bg: "popover", minRatio: 4.5 },
	{ fg: "muted-foreground", bg: "muted", minRatio: 4.5 },
	{ fg: "muted-foreground", bg: "background", minRatio: 4.5 },
	// EmptyState and ErrorState text inside a Card.
	{ fg: "foreground", bg: "card", minRatio: 4.5 },
	{ fg: "muted-foreground", bg: "card", minRatio: 4.5 },
	{ fg: "primary-foreground", bg: "primary", minRatio: 4.5 },
	{ fg: "secondary-foreground", bg: "secondary", minRatio: 4.5 },
	{ fg: "accent-foreground", bg: "accent", minRatio: 4.5 },
	{ fg: "destructive-foreground", bg: "destructive", minRatio: 4.5 },
	{ fg: "success-foreground", bg: "success", minRatio: 4.5 },
	{ fg: "warning-foreground", bg: "warning", minRatio: 4.5 },
];

/**
 * Extract the `--token-name: oklch(...)` declarations from one `selector { ... }` block.
 * Commented-out CSS does not count, and a second block for the same selector is an
 * error: the browser would apply it, and the checks would not see it.
 */
export function tokensInBlock(css, selector) {
	const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
	const blocks = [...code.matchAll(new RegExp(`${selector}\\s*{([^}]*)}`, "g"))];
	if (blocks.length > 1) {
		throw new Error(`More than one \`${selector} { ... }\` block`);
	}
	const block = blocks[0]?.[1];
	if (block === undefined) {
		throw new Error(`No \`${selector} { ... }\` block found`);
	}
	const tokens = new Map();
	for (const match of block.matchAll(/--([a-zA-Z0-9-]+)\s*:\s*(oklch\([^;]+\)|var\(--[a-z0-9-]+\));/g)) {
		const [, name, value] = match;
		tokens.set(name, value.trim());
	}
	// An alias, such as `--primary-text: var(--primary)`, is the token it names.
	for (const [name, value] of tokens) {
		const alias = value.match(/^var\(--([a-z0-9-]+)\)$/)?.[1];
		if (!alias) continue;
		const target = tokens.get(alias);
		if (target?.startsWith("oklch(")) tokens.set(name, target);
		else tokens.delete(name);
	}
	return tokens;
}

/**
 * Score every pair in TOKEN_PAIRS for one mode's token map (as returned by
 * tokensInBlock). Pairs whose tokens are absent from this theme are skipped
 * rather than thrown — theme-parity.test.ts already guards token presence.
 */
export function scoreThemeMode(tokens) {
	const results = [];
	for (const { fg, bg, minRatio } of TOKEN_PAIRS) {
		const fgValue = tokens.get(fg);
		const bgValue = tokens.get(bg);
		if (fgValue === undefined || bgValue === undefined) continue;
		const ratio = contrastRatio(parseOklch(fgValue), parseOklch(bgValue));
		results.push({ fg, bg, ratio, minRatio, pass: ratio >= minRatio });
	}
	return results;
}

// The classes on one side of a `text-` / `bg-` utility that names a color token,
// with its optional `/NN` opacity. Prefixed utilities (`[&>svg]:text-x`) don't
// match: they don't color the Alert's own text or surface.
function colorClass(classes, prefix, tokens) {
	let found;
	for (const cls of classes.split(/\s+/)) {
		const match = cls.match(new RegExp(`^${prefix}-([a-z-]+?)(?:/(\\d+))?$`));
		if (match && (tokens === undefined || tokens.has(match[1]))) {
			found = { token: match[1], alpha: match[2] === undefined ? 1 : Number(match[2]) / 100 };
		}
	}
	return found;
}

/**
 * Read what the Alert renders out of alert.tsx's source (node can't import a
 * .tsx file, and a hand-kept list of pairs would not notice a class change):
 * each variant's classes, plus those of AlertTitle and AlertDescription.
 */
export function alertClasses(source) {
	const block = source.match(/variants:\s*{\s*variant:\s*{([\s\S]*?)\n\t\t\t},/)?.[1];
	const partClasses = (name) =>
		source.match(new RegExp(`function ${name}\\([\\s\\S]*?cn\\("([^"]*)"`))?.[1];
	const title = partClasses("AlertTitle");
	const description = partClasses("AlertDescription");
	const variants = [...(block ?? "").matchAll(/(\w+):\s*"([^"]*)"/g)].map(([, name, classes]) => ({
		name,
		classes,
	}));
	if (variants.length === 0 || title === undefined || description === undefined) {
		throw new Error("Could not read the Alert's classes from alert.tsx");
	}
	return { variants, parts: { title, description } };
}

/**
 * Score the text of every Alert variant for one mode's token map: title and
 * description, each on the variant's (possibly translucent) surface blended
 * over the page background, including any opacity on the part itself.
 */
export function scoreAlerts(tokens, { variants, parts }) {
	const token = (name) => {
		const value = tokens.get(name);
		if (value === undefined) throw new Error(`Alert uses a missing token: --${name}`);
		return parseOklch(value);
	};
	const page = toSrgb(token("background"));
	const results = [];
	for (const { name, classes } of variants) {
		const surface = colorClass(classes, "bg", tokens);
		const text = colorClass(classes, "text", tokens);
		if (!surface || !text) throw new Error(`Alert variant "${name}" has no bg- or text- color`);
		const bg = composite(toSrgb(token(surface.token)), surface.alpha, page);
		for (const [part, partClassNames] of Object.entries(parts)) {
			const color = colorClass(partClassNames, "text", tokens) ?? text;
			const opacity = Number(partClassNames.match(/(?:^|\s)opacity-(\d+)(?:\s|$)/)?.[1] ?? 100) / 100;
			const alpha = color.alpha * opacity;
			const fg = composite(toSrgb(token(color.token)), alpha, bg);
			const ratio = luminanceRatio(srgbLuminance(fg), srgbLuminance(bg));
			const suffix = (a) => (a === 1 ? "" : `/${Math.round(a * 100)}`);
			results.push({
				variant: name,
				part,
				fg: `${color.token}${suffix(alpha)}`,
				bg: `${surface.token}${suffix(surface.alpha)}`,
				ratio,
				minRatio: 4.5,
				pass: ratio >= 4.5,
			});
		}
	}
	return results;
}

/**
 * Read what NavItem renders out of sidebar.tsx's source, like alertClasses: the
 * classes of each state, and the Sidebar's own surface.
 */
export function navClasses(source) {
	const block = source.match(/active:\s*{\s*true:\s*"([^"]*)",\s*false:\s*"([^"]*)"/);
	const sidebar = source.match(/function Sidebar\([\s\S]*?cn\("([^"]*)"/)?.[1];
	if (!block || sidebar === undefined) {
		throw new Error("Could not read the navigation classes from sidebar.tsx");
	}
	const [, active, inactive] = block;
	const hover = [...inactive.matchAll(/hover:(\S+)/g)].map((match) => match[1]).join(" ");
	return { sidebar, states: { active, inactive, hover } };
}

/**
 * Score NavItem's text in every state for one mode's token map, on the Sidebar
 * and on the page background (a `nav` in AppShell's header).
 */
export function scoreNav(tokens, { sidebar, states }) {
	const srgb = (name) => {
		const value = tokens.get(name);
		if (value === undefined) throw new Error(`Navigation uses a missing token: --${name}`);
		return toSrgb(parseOklch(value));
	};
	const sidebarColor = colorClass(sidebar, "bg", tokens);
	if (!sidebarColor) throw new Error("Sidebar has no bg- color");
	const results = [];
	for (const [place, base] of [
		["sidebar", sidebarColor.token],
		["header", "background"],
	]) {
		for (const [state, classes] of Object.entries(states)) {
			const text = colorClass(classes, "text", tokens);
			if (!text) throw new Error(`NavItem state "${state}" has no text- color`);
			const surface = colorClass(classes, "bg", tokens);
			const under = srgb(base);
			const bg = surface ? composite(srgb(surface.token), surface.alpha, under) : under;
			const fg = composite(srgb(text.token), text.alpha, bg);
			const ratio = luminanceRatio(srgbLuminance(fg), srgbLuminance(bg));
			const tint = surface && surface.alpha < 1 ? `/${Math.round(surface.alpha * 100)}` : "";
			results.push({
				place,
				state,
				fg: text.token,
				bg: surface ? `${surface.token}${tint}` : base,
				ratio,
				minRatio: 4.5,
				pass: ratio >= 4.5,
			});
		}
	}
	return results;
}

/** Read the outline AvatarFallback draws out of avatar.tsx's source, like alertClasses. */
export function avatarClasses(source) {
	const fallback = source.match(/function AvatarFallback\([\s\S]*?cn\(\s*"([^"]*)"/)?.[1];
	if (fallback === undefined) {
		throw new Error("Could not read the AvatarFallback's classes from avatar.tsx");
	}
	return fallback;
}

/**
 * Score that outline for one mode's token map against the surfaces an Avatar
 * sits on. The fill alone can be the same color as the surface.
 */
export function scoreAvatar(tokens, fallback) {
	const srgb = (name) => {
		const value = tokens.get(name);
		if (value === undefined) throw new Error(`Avatar uses a missing token: --${name}`);
		return parseOklch(value);
	};
	const border = colorClass(fallback, "border", tokens);
	if (!border) throw new Error("AvatarFallback has no border color");
	return ["card", "background"].map((place) => {
		const bg = toSrgb(srgb(place));
		const color = srgb(border.token);
		const fg = composite(toSrgb(color), color.alpha * border.alpha, bg);
		const ratio = luminanceRatio(srgbLuminance(fg), srgbLuminance(bg));
		return { place, fg: border.token, bg: place, ratio, minRatio: 3, pass: ratio >= 3 };
	});
}

/**
 * Score the status colours as graphics: they draw icons and borders on these
 * surfaces, so WCAG 1.4.11 holds each to 3:1. Alert's tint and its translucent
 * border are not scored here.
 */
export function scoreStatus(tokens) {
	const color = (name) => {
		const value = tokens.get(name);
		if (value === undefined) throw new Error(`Status check needs a missing token: --${name}`);
		return parseOklch(value);
	};
	return ["warning", "success", "destructive"].flatMap((fg) =>
		["background", "card", "popover"].map((bg) => {
			const ratio = contrastRatio(color(fg), color(bg));
			return { fg, bg, ratio, minRatio: 3, pass: ratio >= 3 };
		}),
	);
}

/**
 * Score `--input`, the boundary of a form control (and the unchecked Switch
 * track), against the surfaces controls sit on: WCAG 1.4.11 asks 3:1.
 *
 * `Input`, `Textarea`, `Select` and the outline `Button` paint `bg-background`
 * under their own border, so a translucent value is blended over `background`
 * whatever the control sits on. That colour is scored against each surface; the
 * `background` row is also the inner edge, against the control's own fill.
 * `Checkbox` and the `Switch` track have no such fill, so they are blended over
 * the surface itself.
 */
export function scoreControls(tokens, gaps = {}) {
	const color = (name) => {
		const value = tokens.get(name);
		if (value === undefined) throw new Error(`Control check needs a missing token: --${name}`);
		return parseOklch(value);
	};
	const input = color("input");
	const paintedOver = (bottom) => composite(toSrgb(input), input.alpha, bottom);
	const own = toSrgb(color("background"));
	const score = (control, place, border) => {
		const ratio = luminanceRatio(srgbLuminance(border), srgbLuminance(toSrgb(color(place))));
		return { control, fg: "input", bg: place, ratio, minRatio: 3, pass: ratio >= 3 };
	};
	return [
		...["background", "card", "popover"].map((place) => score("filled", place, paintedOver(own))),
		...["card", "popover"].map((place) =>
			score("unfilled", place, paintedOver(toSrgb(color(place)))),
		),
		// Controls on a `muted` or `secondary` panel, which earlier themes were not measured on.
		...["muted", "secondary"].flatMap((place) =>
			[
				["filled", own],
				["unfilled", toSrgb(color(place))],
			].map(([control, under]) => {
				const row = score(control, place, paintedOver(under));
				const name = `${control} input on ${place}`;
				return { control, ...gapRow(gaps, name, row.fg, row.bg, row.ratio, 3) };
			}),
		),
	];
}

/**
 * Pairs that were under their threshold when they were first measured. They are kept: the
 * check fails if one gets worse, or if it now passes and is still listed. Never add a new
 * theme here, except when a new check finds a gap in a theme that already exists: change a
 * new theme instead. "ring apart from destructive" records a ΔE-OK, not a contrast ratio.
 */
export const KNOWN_GAPS = {
	"cobalt light": {
		"primary-text on muted": 4.2,
		"primary-text on accent": 4.08,
		"hovered primary on background": 4.01,
		"hovered primary on card": 3.97,
		"hovered destructive on background": 4.17,
		"hovered destructive on card": 4.16,
		"filled input on muted": 2.74,
		"unfilled input on muted": 2.74,
		"filled input on secondary": 2.66,
		"unfilled input on secondary": 2.66,
		"destructive on accent": 3.89,
		"warning on accent": 2.66,
	},
	"jade light": {
		"hovered primary on card": 4.46,
		"hovered destructive on background": 4.35,
		"hovered destructive on card": 4.34,
		"filled input on muted": 2.79,
		"unfilled input on muted": 2.79,
		"filled input on secondary": 2.79,
		"unfilled input on secondary": 2.79,
		"destructive on accent": 4.01,
		"warning on accent": 2.64,
	},
	"modern-neutral light": {
		"hovered destructive on background": 4.34,
		"hovered destructive on card": 4.34,
		"filled input on muted": 2.75,
		"unfilled input on muted": 2.75,
		"filled input on secondary": 2.75,
		"unfilled input on secondary": 2.75,
		"destructive on accent": 4.34,
		"warning on accent": 2.75,
	},
	"modern-neutral dark": {
		"primary-text on accent": 3.34,
		"destructive on accent": 3.29,
	},
	"spartan light": {
		"hovered destructive on background": 4.34,
		"hovered destructive on card": 4.34,
		"filled input on muted": 2.75,
		"unfilled input on muted": 2.75,
		"filled input on secondary": 2.75,
		"unfilled input on secondary": 2.75,
		"destructive on accent": 4.34,
		"warning on accent": 2.75,
	},
	"spartan dark": {
		"primary-text on background": 3.72,
		"primary-text on card": 3.16,
		"primary-text on muted": 3.16,
		"primary-text on accent": 2.19,
		"destructive on accent": 3.29,
	},
	"sprout light": {
		"primary-text on accent": 3.93,
		"hovered primary on background": 4.2,
		"hovered primary on card": 4.19,
		"hovered destructive on background": 3.95,
		"hovered destructive on card": 3.95,
		"filled input on muted": 2.78,
		"unfilled input on muted": 2.78,
		"filled input on secondary": 2.61,
		"unfilled input on secondary": 2.61,
		"destructive on accent": 3.49,
		"warning on accent": 2.36,
	},
	"sprout dark": {
		"primary-text on accent": 3.62,
		"hovered destructive on background": 4.46,
		"filled input on muted": 2.84,
		"filled input on secondary": 2.84,
		"destructive on accent": 2.72,
	},
	"walrus light": {
		"hovered destructive on background": 4.43,
		"hovered destructive on card": 4.4,
		"filled input on muted": 2.76,
		"unfilled input on muted": 2.76,
		"filled input on secondary": 2.65,
		"unfilled input on secondary": 2.65,
		"destructive on accent": 4.34,
		"warning on accent": 2.67,
	},
	"warm light": {
		"ring apart from destructive": 0.11,
		"primary-text on accent": 4.46,
		"hovered primary on card": 4.46,
		"filled input on muted": 2.76,
		"unfilled input on muted": 2.76,
		"filled input on secondary": 2.62,
		"unfilled input on secondary": 2.62,
		"destructive on accent": 4.15,
		"warning on accent": 2.51,
	},
	"warm dark": {
		"primary-text on accent": 4.09,
		"filled input on muted": 2.73,
		"filled input on secondary": 2.69,
		"destructive on accent": 2.22,
	},
	"cobalt dark": {
		"filled input on muted": 2.65,
		"filled input on secondary": 2.49,
		"destructive on accent": 3.79,
	},
	"jade dark": {
		"filled input on muted": 2.88,
		"filled input on secondary": 2.88,
		"destructive on accent": 3.96,
	},
	"walrus dark": {
		"filled input on muted": 2.67,
		"filled input on secondary": 2.51,
		"destructive on accent": 3.81,
	},
	"coral dark": {
		"filled input on secondary": 2.79,
		"destructive on accent": 2.51,
	},
	"lime dark": {
		"filled input on secondary": 2.78,
		"destructive on accent": 2.31,
		"warning on accent": 4.3,
	},
	"magenta dark": {
		"filled input on secondary": 2.8,
	},
	"plum light": {
		"filled input on secondary": 2.97,
		"unfilled input on secondary": 2.97,
		"warning on accent": 2.7,
	},
	"plum dark": {
		"filled input on secondary": 2.8,
		"destructive on accent": 4.15,
	},
	"paper dark": {
		"ring apart from destructive": 0.14,
	},
	"coral light": {
		"warning on accent": 2.78,
	},
	"lime light": {
		"warning on accent": 2.77,
	},
	"magenta light": {
		"warning on accent": 2.91,
	},
};

const required = (tokens, name) => {
	const value = tokens.get(name);
	if (value === undefined) throw new Error(`Contrast check needs a missing token: --${name}`);
	return toSrgb(parseOklch(value));
};

/**
 * One row of the checks that can have known gaps. `gaps` is that theme and mode's entry in
 * KNOWN_GAPS: a recorded pair passes while it is no worse than recorded and still under.
 */
function gapRow(gaps, name, fg, bg, ratio, minRatio) {
	const recorded = gaps[name];
	const painted = Number(ratio.toFixed(2));
	const pass =
		recorded === undefined ? ratio >= minRatio : ratio < minRatio && painted >= recorded;
	return { name, fg, bg, ratio, minRatio, known: recorded !== undefined, pass };
}

/** `--primary-text`, links and thin strokes, on every surface they sit on. */
export function scorePrimaryText(tokens, gaps = {}) {
	return ["background", "card", "muted", "accent"].map((bg) => {
		const ratio = luminanceRatio(
			srgbLuminance(required(tokens, "primary-text")),
			srgbLuminance(required(tokens, bg)),
		);
		return gapRow(gaps, `primary-text on ${bg}`, "primary-text", bg, ratio, 4.5);
	});
}

/** `destructive` and `warning` as words on an `accent` surface, such as a hovered row: 4.5:1. */
export function scoreStatusText(tokens, gaps = {}) {
	return ["destructive", "warning"].map((fg) => {
		const ratio = luminanceRatio(
			srgbLuminance(required(tokens, fg)),
			srgbLuminance(required(tokens, "accent")),
		);
		return gapRow(gaps, `${fg} on accent`, fg, "accent", ratio, 4.5);
	});
}

/** The focus ring against the surfaces it is drawn on: 3:1. */
export function scoreRing(tokens, gaps = {}) {
	return ["background", "card"].map((bg) => {
		const ratio = luminanceRatio(
			srgbLuminance(required(tokens, "ring")),
			srgbLuminance(required(tokens, bg)),
		);
		return gapRow(gaps, `ring on ${bg}`, "ring", bg, ratio, 3);
	});
}

/** Read the ring of the checked Switch's thumb out of switch.tsx's source, like alertClasses. */
export function switchClasses(source) {
	const ring = source.match(
		/data-\[state=checked\]:\[box-shadow:[^"]*0_0_0_1px_var\(--([a-z-]+),/,
	)?.[1];
	if (!ring) throw new Error("Switch has no ring on its checked thumb");
	return ring;
}

/** The checked Switch's thumb (`background`) against the ring that surrounds it: 3:1. */
export function scoreSwitch(tokens, ring) {
	const ratio = luminanceRatio(
		srgbLuminance(required(tokens, "background")),
		srgbLuminance(required(tokens, ring)),
	);
	return { fg: "background", bg: ring, ratio, minRatio: 3, pass: ratio >= 3 };
}

/** Read the hovered fills' opacity out of button.tsx's source, like alertClasses. */
export function hoverClasses(source) {
	return ["primary", "destructive"].map((fill) => {
		const opacity = source.match(new RegExp(`hover:bg-${fill}/(\\d+)`))?.[1];
		if (opacity === undefined) throw new Error(`Button has no hover:bg-${fill}/NN class`);
		return { fill, alpha: Number(opacity) / 100 };
	});
}

/** The label of a hovered `primary` or `destructive` button, over the page and a card. */
export function scoreHover(tokens, fills, gaps = {}) {
	return fills.flatMap(({ fill, alpha }) =>
		["background", "card"].map((under) => {
			const bg = composite(required(tokens, fill), alpha, required(tokens, under));
			const ratio = luminanceRatio(
				srgbLuminance(required(tokens, `${fill}-foreground`)),
				srgbLuminance(bg),
			);
			return gapRow(
				gaps,
				`hovered ${fill} on ${under}`,
				`${fill}-foreground`,
				`${fill}/${Math.round(alpha * 100)} over ${under}`,
				ratio,
				4.5,
			);
		}),
	);
}

/** The smallest ΔE-OK between `--ring` and `--destructive`: closer, and focus reads as an error. */
export const RING_APART = 0.15;

/** How far the focus ring is from the error colour. `ratio` is the ΔE-OK, not a contrast. */
export function scoreRingApart(tokens, gaps = {}) {
	const painted = (name) => {
		const value = tokens.get(name);
		if (value === undefined) throw new Error(`Ring check needs a missing token: --${name}`);
		return paintedColor(value);
	};
	const p = painted("ring");
	const q = painted("destructive");
	const delta = Math.hypot(p.l - q.l, p.a - q.a, p.b - q.b);
	return gapRow(gaps, "ring apart from destructive", "ring", "destructive", delta, RING_APART);
}
