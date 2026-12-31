// @vitest-environment node
//
// The package works with any router: an app passes its own link to `NavItem`.
// So nothing that ships may import Next.js or React Router.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC_DIR = join(__dirname, "..");
const ROUTER_IMPORT_RE =
	/(?:\bfrom|\bimport|\bimport\(|\brequire\()\s*["'](?:next|react-router(?:-dom)?)(?:\/[^"']*)?["']/g;

const routerImports = (source: string) => source.match(ROUTER_IMPORT_RE) ?? [];

const shippedFiles = ["components/ui", "lib"].flatMap((dir) =>
	readdirSync(join(SRC_DIR, dir), { recursive: true, encoding: "utf8" })
		.filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
		.map((file) => join(dir, file)),
);

describe("no router imports in what ships", () => {
	it("finds the imports it looks for", () => {
		for (const source of [
			'import Link from "next/link";',
			'import { Link } from "react-router";',
			'import { Link } from "react-router-dom";',
			'const link = await import("next/link");',
			'import "next";',
		]) {
			expect(routerImports(source), source).toHaveLength(1);
		}
		expect(routerImports('import { next } from "./next-step";')).toEqual([]);
	});

	it("found component files to check", () => {
		expect(shippedFiles).toContain(join("components/ui", "sidebar.tsx"));
	});

	it.each(shippedFiles)("%s", (file) => {
		expect(routerImports(readFileSync(join(SRC_DIR, file), "utf-8"))).toEqual([]);
	});
});
