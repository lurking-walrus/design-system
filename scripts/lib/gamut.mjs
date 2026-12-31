// oklch() → sRGB hex, as browsers paint it: a channel outside sRGB is clipped.
// Not the CSS Color 4 chroma reduction, so that a native app, an email or a
// terminal gets the colour the web app shows, and the one the contrast check
// scores. Builds on that check's oklch → linear sRGB math.
import { oklchToLinearSrgb } from "./color-contrast.mjs";

const encode = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const byte = (v) =>
	Math.round(v * 255)
		.toString(16)
		.padStart(2, "0");
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** `#rrggbb`, or `#rrggbbaa` when `alpha` is below 1. */
export function oklchToHex({ alpha = 1, ...color }) {
	const { r, g, b } = oklchToLinearSrgb(color);
	const hex = `#${[r, g, b].map((v) => byte(encode(clamp01(v)))).join("")}`;
	return alpha < 1 ? `${hex}${byte(alpha)}` : hex;
}
