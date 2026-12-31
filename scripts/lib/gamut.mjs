// oklch() → sRGB hex with the CSS Color 4 gamut mapping algorithm: a colour
// outside sRGB keeps its lightness and hue and loses chroma, and channels are
// only clipped once that changes it by less than one just noticeable
// difference. Builds on the oklch → linear sRGB math the contrast check uses.
// https://www.w3.org/TR/css-color-4/#binsearch
import { oklchToLinearSrgb } from "./color-contrast.mjs";

const JND = 0.02;
const EPSILON = 0.0001;

const clip = (rgb) => ({
	r: Math.min(1, Math.max(0, rgb.r)),
	g: Math.min(1, Math.max(0, rgb.g)),
	b: Math.min(1, Math.max(0, rgb.b)),
});

const inGamut = ({ r, g, b }) =>
	[r, g, b].every((v) => v >= -EPSILON && v <= 1 + EPSILON);

function linearSrgbToOklab({ r, g, b }) {
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	return [
		0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
		0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
	];
}

/** Distance in OKLab between a clipped colour and the oklch() it stands for. */
function deltaE(rgb, { l, c, h }) {
	const [L, a, b] = linearSrgbToOklab(rgb);
	const hRad = (h * Math.PI) / 180;
	return Math.hypot(L - l, a - c * Math.cos(hRad), b - c * Math.sin(hRad));
}

/** `{ l, c, h }` mapped into sRGB, in linear light, every channel in [0, 1]. */
export function gamutMap(color) {
	if (color.l >= 1) return { r: 1, g: 1, b: 1 };
	if (color.l <= 0) return { r: 0, g: 0, b: 0 };
	const direct = oklchToLinearSrgb(color);
	if (inGamut(direct)) return clip(direct);

	let clipped = clip(direct);
	if (deltaE(clipped, color) < JND) return clipped;
	let min = 0;
	let max = color.c;
	let minInGamut = true;
	while (max - min > EPSILON) {
		const current = { ...color, c: (min + max) / 2 };
		const rgb = oklchToLinearSrgb(current);
		if (minInGamut && inGamut(rgb)) {
			min = current.c;
			continue;
		}
		clipped = clip(rgb);
		const e = deltaE(clipped, current);
		if (e >= JND) max = current.c;
		else if (JND - e < EPSILON) break;
		else {
			minInGamut = false;
			min = current.c;
		}
	}
	return clipped;
}

const encode = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const byte = (v) =>
	Math.round(v * 255)
		.toString(16)
		.padStart(2, "0");

/** `#rrggbb`, or `#rrggbbaa` when `alpha` is below 1. */
export function oklchToHex({ alpha = 1, ...color }) {
	const { r, g, b } = gamutMap(color);
	const hex = `#${[r, g, b].map((v) => byte(encode(v))).join("")}`;
	return alpha < 1 ? `${hex}${byte(alpha)}` : hex;
}
