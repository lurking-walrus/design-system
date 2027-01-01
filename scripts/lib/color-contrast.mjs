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
 * which is not "large text", so status fills get 4.5 too. `primary` is the one
 * pair still held to 3.0: `--primary` is a brand colour, and changing it is a
 * decision of its own (several themes are below 4.5).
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
	{ fg: "primary-foreground", bg: "primary", minRatio: 3.0, exempt: true },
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
	for (const match of block.matchAll(/--([a-zA-Z0-9-]+)\s*:\s*(oklch\([^;]+\));/g)) {
		const [, name, value] = match;
		tokens.set(name, value.trim());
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
	for (const { fg, bg, minRatio, exempt = false } of TOKEN_PAIRS) {
		const fgValue = tokens.get(fg);
		const bgValue = tokens.get(bg);
		if (fgValue === undefined || bgValue === undefined) continue;
		const ratio = contrastRatio(parseOklch(fgValue), parseOklch(bgValue));
		results.push({ fg, bg, ratio, minRatio, exempt, pass: ratio >= minRatio });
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
export function scoreControls(tokens) {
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
	];
}
