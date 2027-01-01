// `pnpm themes:distance` prints how far apart every pair of themes is (see
// scripts/lib/theme-distance.mjs) and exits 1 if a pair is too close. With
// `--write` it also updates the table in docs/THEMES.md.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
	checkDistances,
	distanceTable,
	freeHueTable,
	themePrimaries,
	withFreeHues,
	withTable,
} from "./lib/theme-distance.mjs";

const THEMES_DIR = "src/styles/themes";
const DOC = "docs/THEMES.md";

const primaries = themePrimaries(
	Object.fromEntries(
		readdirSync(THEMES_DIR)
			.filter((file) => file.endsWith(".css"))
			.map((file) => [file.slice(0, -4), readFileSync(join(THEMES_DIR, file), "utf-8")]),
	),
);

console.log(distanceTable(primaries));
console.log(`\n${freeHueTable(primaries)}`);
if (process.argv.includes("--write")) {
	const doc = withTable(readFileSync(DOC, "utf-8"), distanceTable(primaries));
	writeFileSync(DOC, withFreeHues(doc, freeHueTable(primaries)));
	console.log(`\nwrote the tables to ${DOC}`);
}
const problems = checkDistances(primaries);
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exitCode = 1;
