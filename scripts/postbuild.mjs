// Post-build fixups for the package dist:
//  1. Rename tsdown's .d.mts declarations to .d.ts so the `types` exports
//     condition (and the design-sync converter's .d.ts glob) resolve them.
//  2. Prepend "use client" to the component entry — bundling drops per-module
//     directives, so it must be added after the bundle is written.
//  3. Write the theme script to dist/theme-init.js, for pages that load it
//     with <script src>.
//  4. Copy the design-system-check command, plain Node, to dist/check/.
import {
	chmodSync,
	cpSync,
	existsSync,
	readFileSync,
	renameSync,
	writeFileSync,
} from "node:fs";
import { THEME_INIT_SCRIPT } from "../dist/theme-script.mjs";

for (const name of ["index", "tokens", "theme-script"]) {
	const mts = `dist/${name}.d.mts`;
	if (existsSync(mts)) renameSync(mts, `dist/${name}.d.ts`);
}

const entry = "dist/index.mjs";
const src = readFileSync(entry, "utf8");
if (!src.startsWith('"use client"')) {
	writeFileSync(entry, `"use client";\n${src}`);
}

writeFileSync("dist/theme-init.js", THEME_INIT_SCRIPT);

cpSync("scripts/check", "dist/check", { recursive: true });
chmodSync("dist/check/cli.mjs", 0o755);
