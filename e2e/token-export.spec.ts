import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { type ConsumerApp, createConsumerApp } from "../src/__tests__/consumer-app";

// Every hex colour in the packed token files against what Chromium paints for the
// oklch() it was made from.
let app: ConsumerApp;

test.beforeAll(() => {
	test.setTimeout(180_000);
	app = createConsumerApp("");
});
test.afterAll(() => app?.remove());

const OKLCH = /oklch\([^()]*\)/g;
const HEX = /#[0-9a-f]{6}(?:[0-9a-f]{2})?\b/g;
type Pair = { name: string; oklch: string; hex: string };

/** Each `[oklch source, exported hex]` of every theme. */
function exportedColours() {
	const dist = join(app.dir, "node_modules/@kornorg/design-system/dist");
	const read = (path: string) => readFileSync(join(dist, path), "utf8");
	const pairs: Pair[] = [];
	const { themes } = JSON.parse(read("tokens/tokens.json"));
	for (const { name: theme, tokens, hexCss } of themes) {
		const { color, shadow } = JSON.parse(read(tokens));
		for (const mode of ["light", "dark"]) {
			for (const [token, value] of Object.entries<any>(color[mode])) {
				pairs.push({
					name: `${theme} ${mode} ${token}`,
					oklch: Object.values<any>(value.$extensions)[0].oklch,
					hex: value.$value,
				});
			}
			for (const [token, value] of Object.entries<any>(shadow[mode])) {
				const sources = Object.values<any>(value.$extensions)[0].css.match(OKLCH);
				value.$value.forEach((layer: { color: string }, i: number) => {
					pairs.push({
						name: `${theme} ${mode} shadow ${token}`,
						oklch: sources[i],
						hex: layer.color,
					});
				});
			}
		}
		// The hex CSS is the variables-only CSS with each colour replaced in place.
		const sources = read(`themes/${theme}.vars.css`).match(OKLCH) ?? [];
		const written = read(hexCss).match(HEX) ?? [];
		expect(written).toHaveLength(sources.length);
		sources.forEach((oklch, i) => {
			pairs.push({ name: `${theme} hex.css ${i}`, oklch, hex: written[i] as string });
		});
	}
	return pairs;
}

test("every exported hex colour is what Chromium paints", async ({ page }) => {
	const pairs = exportedColours();
	// Painted opaque: a canvas cannot read a translucent colour back exactly.
	const painted = await page.evaluate(
		(colours) => {
			const context = document.createElement("canvas").getContext("2d", {
				willReadFrequently: true,
			}) as CanvasRenderingContext2D;
			return colours.map((colour) => {
				context.fillStyle = "#010203";
				context.fillStyle = colour;
				if (context.fillStyle === "#010203") throw new Error(`Canvas rejected ${colour}`);
				context.fillRect(0, 0, 1, 1);
				return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
			});
		},
		pairs.map(({ oklch }) => oklch.replace(/\s*\/.*\)/, ")")),
	);

	let max = 0;
	const off: string[] = [];
	pairs.forEach(({ name, oklch, hex }, i) => {
		const exported = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
		const difference = Math.max(...exported.map((v, c) => Math.abs(v - (painted[i]?.[c] ?? -255))));
		max = Math.max(max, difference);
		if (difference > 1) off.push(`${name}: ${oklch} is ${hex}, painted ${painted[i]}`);
		const alpha = Number(oklch.match(/\/\s*([\d.]+)/)?.[1] ?? 1);
		const written = hex.length === 9 ? Number.parseInt(hex.slice(7), 16) : 255;
		expect(written, name).toBe(Math.round(alpha * 255));
	});
	console.log(`${pairs.length} colours, largest channel difference from Chromium: ${max}/255`);
	expect(off).toEqual([]);
});
