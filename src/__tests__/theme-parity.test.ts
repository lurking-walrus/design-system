// @vitest-environment node
//
// Pure text parsing — no DOM needed, so this opts out of the jsdom default
// (see vitest.config.ts) and stays cheap even as the DOM suite grows.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isModeIndependent, tokensInBlock } from "./theme-tokens";

const THEMES_DIR = join(__dirname, "../styles/themes");

const themeFiles = readdirSync(THEMES_DIR).filter((file) => file.endsWith(".css"));

describe("theme light/dark parity", () => {
	// Guards against a typo'd glob or an empty/moved themes directory silently
	// passing with zero assertions.
	it("found theme files to check", () => {
		expect(themeFiles.length).toBeGreaterThan(0);
	});

	for (const file of themeFiles) {
		describe(file, () => {
			const css = readFileSync(join(THEMES_DIR, file), "utf-8");
			const rootTokens = tokensInBlock(css, ":root");
			const darkTokens = tokensInBlock(css, "\\.dark");

			it("defines at least one color token in :root", () => {
				const colorTokens = [...rootTokens].filter((t) => !isModeIndependent(t));
				expect(colorTokens.length).toBeGreaterThan(0);
			});

			const colorTokens = [...rootTokens].filter((t) => !isModeIndependent(t));
			it.each(colorTokens)("--%s is also set in .dark", (token) => {
				expect(darkTokens.has(token)).toBe(true);
			});
		});
	}
});
