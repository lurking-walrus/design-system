// One theme's CSS → the files for products that are not React: W3C Design Tokens
// JSON, hex custom properties, Swift and terminal colours. Everything is read
// from the theme file (and the scales in src/tokens.ts), so nothing is kept by
// hand. Pure: scripts/build-css.mjs writes what this returns.
import { resolveThemeTokens } from "../generate-tokens.mjs";
import { parseOklch } from "./color-contrast.mjs";
import { oklchToHex } from "./gamut.mjs";

const VENDOR = "com.github.lurking-walrus.design-system";
const MODES = ["light", "dark"];
/** Terminal role → theme token. `muted` is muted *text*: the `muted` token is a surface. */
const TERMINAL_ROLES = {
	success: "success",
	warning: "warning",
	destructive: "destructive",
	muted: "muted-foreground",
	primary: "primary",
	primaryText: "primary-text",
};
const TERMINAL_README =
	"Colours for command-line tools, for light and for dark terminals. Never carry meaning by colour alone: add a word or a symbol. Print no colour when NO_COLOR is set and not empty, or when the output is not a terminal. Use hex when COLORTERM is truecolor or 24bit, otherwise ansi256. muted is for secondary text.";

const OKLCH = /oklch\([^()]*\)/g;
const toHex = (value) => oklchToHex(parseOklch(value));
const kebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const mapValues = (object, fn) =>
	Object.fromEntries(Object.entries(object).map(([key, value]) => [key, fn(value, key)]));

/** `0 1px 2px 0 oklch(…), …` → DTCG shadow layers. */
function shadowLayers(value) {
	return value.split(/,(?![^(]*\))/).map((layer) => {
		const color = layer.match(OKLCH)?.[0];
		const [offsetX, offsetY, blur, spread] = layer
			.replace(OKLCH, "")
			.trim()
			.split(/\s+/)
			.map((length) => (length === "0" ? "0px" : length));
		if (!color || spread === undefined) throw new Error(`Unreadable shadow layer: ${layer}`);
		return { color: toHex(color), offsetX, offsetY, blur, spread };
	});
}

const families = (stack) => stack.split(",").map((name) => name.trim().replaceAll('"', ""));

/** rem → number of CSS pixels at the default 16px root size. */
const px = (rem) => Number.parseFloat(rem) * 16;
/** A line height as a multiple of the font size; `"1"` already is one. */
const ratio = (size, lineHeight) =>
	lineHeight.endsWith("rem") ? Number((px(lineHeight) / px(size)).toFixed(4)) : Number(lineHeight);

function designTokens(theme, tokens, scales, version) {
	const group = ($type, object, $value = (v) => v) => ({
		$type,
		...mapValues(object, (value) => ({ $value: $value(value) })),
	});
	return {
		$description: `${theme} theme of @kornorg/design-system ${version}. Generated: do not edit.`,
		color: {
			$type: "color",
			...Object.fromEntries(
				MODES.map((mode) => [
					mode,
					Object.fromEntries(
						Object.entries(tokens[mode].colors).map(([name, oklch]) => [
							kebab(name),
							{ $value: toHex(oklch), $extensions: { [VENDOR]: { oklch } } },
						]),
					),
				]),
			),
		},
		shadow: {
			$type: "shadow",
			...Object.fromEntries(
				MODES.map((mode) => [
					mode,
					mapValues(tokens[mode].shadows, (value) => ({
						$value: shadowLayers(value),
						$extensions: { [VENDOR]: { css: value } },
					})),
				]),
			),
		},
		radius: group("dimension", tokens.radii),
		// A token name may not contain ".", so step 0.5 is "0-5".
		spacing: group(
			"dimension",
			Object.fromEntries(
				Object.entries(scales.spacing).map(([step, value]) => [step.replace(".", "-"), value]),
			),
		),
		fontSize: group("dimension", scales.fontSize, ([size]) => size),
		lineHeight: group("number", scales.fontSize, ([size, lineHeight]) => ratio(size, lineHeight)),
		fontWeight: group("fontWeight", scales.fontWeight, Number),
		fontFamily: group("fontFamily", tokens.fontFamily, families),
	};
}

/** The theme's variables-only CSS with every oklch() written as hex. */
function hexCss(theme, vars, version) {
	const css = vars
		.replace(OKLCH, toHex)
		.replace(/^:root\s*\{/m, ":root {\n\tcolor-scheme: light;")
		.replace(/^\.dark\s*\{/m, ".dark {\n\tcolor-scheme: dark;");
	return `/* ${theme} theme of @kornorg/design-system ${version}. Generated: do not edit. */\n${css}\n`;
}

const pascal = (name) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
/** `card-foreground` → `cardForeground`, `2xl` → `xl2`, `0.5` → `s0_5`. */
function swiftName(name) {
	if (/^[\d.]+$/.test(name)) return `s${name.replace(".", "_")}`;
	const sized = name.replace(/^(\d)([a-z]+)$/, "$2$1");
	return sized.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
}

const swiftHex = (hex) => `0x${hex.slice(1).padEnd(8, "f").toUpperCase()}`;

function swift(theme, tokens, scales, version) {
	const enumName = `${pascal(theme)}Tokens`;
	const lines = (object, line) =>
		Object.entries(object)
			.map(([name, value]) => `        public static let ${line(swiftName(name), value, name)}`)
			.join("\n");
	const colors = lines(
		tokens.light.colors,
		(id, value, name) =>
			`${id} = SwiftUI.Color(light: ${swiftHex(toHex(value))}, dark: ${swiftHex(toHex(tokens.dark.colors[name]))})`,
	);
	const number = (value) => `: CGFloat = ${value}`;
	return `// Generated from the ${theme} theme of @kornorg/design-system ${version}. Do not edit:
// copy the file again after upgrading the package.
// Colours are sRGB; on wide-gamut displays they match the web app's sRGB rendering.

import SwiftUI
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

public enum ${enumName} {
    /// Colours that follow the system's light or dark appearance.
    public enum Color {
${colors}
    }

    /// Corner radii, in points.
    public enum Radius {
${lines(tokens.radii, (id, value) => `${id}${number(Number.parseFloat(value))}`)}
    }

    /// The spacing scale, in points: \`s4\` is step 4 (16pt).
    public enum Spacing {
${lines(scales.spacing, (id, value) => `${id}${number(px(value))}`)}
    }

    /// The type scale, in points. Use \`relativeTo:\` so text follows Dynamic Type.
    public enum FontSize {
${lines(scales.fontSize, (id, [size]) => `${id}${number(px(size))}`)}
    }
}

fileprivate extension SwiftUI.Color {
    /// A colour from two 0xRRGGBBAA values, resolved by the current appearance.
    init(light: UInt32, dark: UInt32) {
#if os(watchOS)
        // watchOS is always dark and has no dynamic provider.
        let value = dark
        self.init(
            .sRGB,
            red: Double((value >> 24) & 0xFF) / 255,
            green: Double((value >> 16) & 0xFF) / 255,
            blue: Double((value >> 8) & 0xFF) / 255,
            opacity: Double(value & 0xFF) / 255
        )
#elseif canImport(UIKit)
        self.init(uiColor: UIColor { traits in
            UIColor(rgba: traits.userInterfaceStyle == .dark ? dark : light)
        })
#elseif canImport(AppKit)
        self.init(nsColor: NSColor(name: nil) { appearance in
            let isDark = appearance.bestMatch(from: [.aqua, .darkAqua]) == .darkAqua
            return NSColor(rgba: isDark ? dark : light)
        })
#endif
    }
}

#if canImport(UIKit) && !os(watchOS)
fileprivate extension UIColor {
    convenience init(rgba: UInt32) {
        self.init(
            red: CGFloat((rgba >> 24) & 0xFF) / 255,
            green: CGFloat((rgba >> 16) & 0xFF) / 255,
            blue: CGFloat((rgba >> 8) & 0xFF) / 255,
            alpha: CGFloat(rgba & 0xFF) / 255
        )
    }
}
#elseif canImport(AppKit)
fileprivate extension NSColor {
    convenience init(rgba: UInt32) {
        self.init(
            srgbRed: CGFloat((rgba >> 24) & 0xFF) / 255,
            green: CGFloat((rgba >> 16) & 0xFF) / 255,
            blue: CGFloat((rgba >> 8) & 0xFF) / 255,
            alpha: CGFloat(rgba & 0xFF) / 255
        )
    }
}
#endif
`;
}

// The 6×6×6 cube and grey ramp of the 256-colour palette. Indexes 0–15 are left
// out: every terminal theme redefines them.
const CUBE = [0, 95, 135, 175, 215, 255];
const PALETTE = [
	...CUBE.flatMap((r) => CUBE.flatMap((g) => CUBE.map((b) => [r, g, b]))),
	...Array.from({ length: 24 }, (_, i) => Array(3).fill(8 + i * 10)),
];

function oklab(rgb) {
	const [r, g, b] = rgb.map((v) => {
		const s = v / 255;
		return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	});
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
}

const PALETTE_LAB = PALETTE.map(oklab);

/** The 256-colour index that looks closest to `#rrggbb`. */
export function nearestAnsi256(hex) {
	const target = oklab([1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)));
	const distances = PALETTE_LAB.map((lab) => Math.hypot(...lab.map((v, i) => v - target[i])));
	return 16 + distances.indexOf(Math.min(...distances));
}

function terminal(theme, tokens, version) {
	return {
		theme,
		version,
		README: TERMINAL_README,
		...Object.fromEntries(
			MODES.map((mode) => [
				mode,
				mapValues(TERMINAL_ROLES, (token) => {
					const name = token.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
					const hex = toHex(tokens[mode].colors[name]);
					return { hex, ansi256: nearestAnsi256(hex) };
				}),
			]),
		),
	};
}

const json = (value) => `${JSON.stringify(value, null, "\t")}\n`;

/**
 * Every exported file for one theme, as `{ path under dist/: contents }`.
 * `css` is the theme source, `vars` its variables-only form, `scales` the
 * `spacing`, `fontSize` and `fontWeight` of src/tokens.ts.
 */
export function exportTheme({ theme, css, vars, scales, version }) {
	const tokens = resolveThemeTokens(css.replace(/\/\*[\s\S]*?\*\//g, ""));
	return {
		[`tokens/${theme}.json`]: json(designTokens(theme, tokens, scales, version)),
		[`tokens/${theme}.hex.css`]: hexCss(theme, vars, version),
		[`swift/${pascal(theme)}Tokens.swift`]: swift(theme, tokens, scales, version),
		[`terminal/${theme}.json`]: json(terminal(theme, tokens, version)),
	};
}

/** `tokens/tokens.json`: which themes there are and where their files are. */
export function exportIndex(themes, version, defaultTheme) {
	return json({
		version,
		default: defaultTheme,
		themes: themes.map((theme) => ({
			name: theme,
			tokens: `tokens/${theme}.json`,
			hexCss: `tokens/${theme}.hex.css`,
			swift: `swift/${pascal(theme)}Tokens.swift`,
			terminal: `terminal/${theme}.json`,
		})),
	});
}
