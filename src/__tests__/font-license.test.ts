// @vitest-environment node
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** What `npm publish` would upload, after the same `prepack` build it runs. */
function packedFiles(): string[] {
	const out = execFileSync("npm", ["pack", "--dry-run", "--json", "--foreground-scripts=false"], {
		encoding: "utf8",
		stdio: ["ignore", "pipe", "ignore"],
	});
	// Lifecycle output can precede the JSON report.
	const report = JSON.parse(out.slice(out.search(/^\[/m))) as [{ files: { path: string }[] }];
	return report[0].files.map((f) => f.path);
}

describe("published fonts", () => {
	it("ship with their licence in the same folder", () => {
		const files = packedFiles();
		expect(files.filter((f) => f.endsWith(".woff2"))).not.toHaveLength(0);
		for (const font of files.filter((f) => f.endsWith(".woff2"))) {
			expect(files).toContain(font.replace(/[^/]+$/, "OFL.txt"));
		}
		expect(readFileSync("src/styles/fonts/OFL.txt", "utf8")).toContain(
			"SIL OPEN FONT LICENSE Version 1.1",
		);
	}, 180_000);
});
