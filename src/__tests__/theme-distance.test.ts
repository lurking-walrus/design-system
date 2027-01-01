// @vitest-environment node
//
// One product, one theme (docs/THEMES.md): a new theme must be visibly unlike
// every theme already here. The real themes are checked first, then the rules
// on made-up colours.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { tokensInBlock } from "../../scripts/lib/color-contrast.mjs";
import {
	CLOSE_PAIRS,
	checkDistances,
	comparePrimaries,
	distanceTable,
	freeHues,
	freeHueTable,
	themePairs,
	themePrimaries,
	withFreeHues,
	withTable,
} from "../../scripts/lib/theme-distance.mjs";

const THEMES_DIR = join(__dirname, "../styles/themes");
const primaries = themePrimaries(
	Object.fromEntries(
		readdirSync(THEMES_DIR)
			.filter((file) => file.endsWith(".css"))
			.map((file) => [file.slice(0, -4), readFileSync(join(THEMES_DIR, file), "utf-8")]),
	),
);

/** A theme whose primary is the same in light and dark unless `dark` is given. */
const theme = (light: string, dark = light) => ({ light, dark });
const blue = theme("oklch(0.55 0.15 250)");

describe("the package's themes", () => {
	it("are distinct, or a recorded close pair that has not got closer", () => {
		expect(checkDistances(primaries)).toEqual([]);
	});

	// `paper`'s light ink is what keeps it from `coral`: a green-black one would not.
	it.each(["light", "dark"] as const)("keep coral and paper apart by the rule in %s", (mode) => {
		const pair = themePairs(primaries).find(({ themes }) => themes.join() === "coral,paper");
		expect(pair?.[mode]).toMatchObject({ distinct: true });
	});

	it("would fail without the recorded close pairs", () => {
		expect(checkDistances(primaries, []).length).toBeGreaterThan(0);
	});

	it("allow existing pairs only: a new theme must meet the threshold", () => {
		expect(CLOSE_PAIRS.map((pair) => pair.themes.join(" + "))).toEqual([
			"cobalt + modern-neutral",
			"jade + spartan",
			"jade + walrus",
			"spartan + sprout",
		]);
	});

	it("have their current table in docs/THEMES.md", () => {
		const doc = readFileSync(join(__dirname, "../../docs/THEMES.md"), "utf-8");
		expect(doc, "run `pnpm themes:distance --write`").toBe(
			withTable(doc, distanceTable(primaries, CLOSE_PAIRS)),
		);
		expect(doc, "run `pnpm themes:distance --write`").toBe(
			withFreeHues(doc, freeHueTable(primaries)),
		);
	});
});

describe("a new theme", () => {
	const check = (added: { light: string; dark: string }) => checkDistances({ blue, added }, []);

	it("fails when its primary is close to an existing one", () => {
		expect(check(theme("oklch(0.55 0.15 262)"))).toHaveLength(2);
	});

	it("fails when only the lightness differs", () => {
		expect(check(theme("oklch(0.75 0.13 250)"))).not.toEqual([]);
	});

	it("passes when its primary is far from every existing one", () => {
		expect(check(theme("oklch(0.55 0.15 330)"))).toEqual([]);
	});

	it("fails when it is close in one mode only", () => {
		const problems = check(theme("oklch(0.55 0.15 330)", "oklch(0.7 0.15 255)"));
		expect(problems).toEqual([expect.stringContaining("(dark)")]);
	});

	it("fails when both are too quiet for their hues to look different", () => {
		const first = "oklch(0.5 0.05 200)";
		const second = "oklch(0.5 0.05 235)";
		expect(comparePrimaries(first, second)).toMatchObject({ distinct: false });
	});

	it("measures hue the short way round the circle", () => {
		const result = comparePrimaries("oklch(0.55 0.1 350)", "oklch(0.55 0.1 10)");
		expect(result.hue).toBeCloseTo(20, 0);
	});
});

describe("hues 20 to 30 degrees apart", () => {
	const with_ = (hue: number, background: string) => ({
		...theme(`oklch(0.55 0.1 ${hue})`),
		neutrals: {
			light: { background, foreground: "oklch(0.21 0.006 286)" },
			dark: { background, foreground: "oklch(0.21 0.006 286)" },
		},
	});
	const white = "oklch(1 0 0)";
	const paperish = "oklch(0.96 0.02 85)";
	const check = (hue: number, background: string) =>
		checkDistances({ first: with_(200, white), second: with_(hue, background) }, []);

	it("pass when the neutrals differ", () => {
		expect(check(225, paperish)).toEqual([]);
	});

	// `#18181b` to `#202023`, and a larger step: a grey ink change nobody sees.
	it.each(["oklch(0.245 0.006 286)", "oklch(0.32 0.006 286)"])(
		"fail when the ink is only lightened to %s",
		(foreground) => {
			const second = with_(221, white);
			for (const mode of [second.neutrals.light, second.neutrals.dark]) {
				mode.foreground = foreground;
			}
			expect(checkDistances({ first: with_(200, white), second }, [])).toHaveLength(2);
		},
	);

	// Two inks of one lightness, `tint` apart in the a/b plane.
	const inked = (tint: number) => {
		const pair = { first: with_(200, white), second: with_(225, white) };
		for (const [added, chroma] of [
			[pair.first, 0],
			[pair.second, tint],
		] as const) {
			for (const mode of [added.neutrals.light, added.neutrals.dark]) {
				mode.foreground = `oklch(0.3 ${chroma} 170)`;
			}
		}
		return checkDistances(pair, []);
	};

	it("fail when the ink tints differ by just under the threshold", () => {
		expect(inked(0.039)).toHaveLength(2);
	});

	it("pass when the ink tints differ by just over it, on the same ground", () => {
		expect(inked(0.041)).toEqual([]);
	});

	it("fail for a copy of `warm` 21.6° away with an ink 0.021 more tinted", () => {
		const warm = themePrimaries({ warm: readFileSync(join(THEMES_DIR, "warm.css"), "utf-8") })
			.warm as ReturnType<typeof with_> | undefined;
		if (!warm) throw new Error("no warm theme");
		const turn = (value: string) =>
			value.replace(/ ([\d.]+)\)$/, (_, hue) => ` ${(Number(hue) + 21.6).toFixed(2)})`);
		const tint = (value: string) =>
			value.replace(
				/ ([\d.]+) ([\d.]+)\)$/,
				(_, c, h) => ` ${(Number(c) + 0.021).toFixed(3)} ${h})`,
			);
		const copy = {
			...warm,
			light: turn(warm.light),
			dark: turn(warm.dark),
			neutrals: { ...warm.neutrals },
		};
		for (const mode of ["light", "dark"] as const) {
			const neutrals = warm.neutrals[mode];
			copy.neutrals[mode] = { ...neutrals, foreground: tint(neutrals.foreground) };
		}
		expect(checkDistances({ warm, copy }, [])).toHaveLength(2);
	});

	it("fail when the neutrals are the same", () => {
		expect(check(225, white)).toHaveLength(2);
	});

	it("fail under 20 degrees even with different neutrals", () => {
		expect(check(219, paperish)).toHaveLength(2);
	});

	it("need the neutrals to differ in the mode where the hues are close", () => {
		const second = with_(225, paperish);
		second.neutrals.dark = with_(225, white).neutrals.dark;
		const problems = checkDistances({ first: with_(200, white), second }, []);
		expect(problems).toEqual([expect.stringContaining("(dark)")]);
	});

	it("do not relax the rule for a near-grey copy", () => {
		const copy = { ...with_(200, paperish), ...theme("oklch(0.55 0.03 200)") };
		expect(checkDistances({ first: with_(200, white), copy }, [])).toHaveLength(2);
	});
});

describe("free hues", () => {
	it("leaves out everything within 30 degrees of a theme in that mode", () => {
		const blue = {
			...theme("oklch(0.55 0.1 200)"),
			neutrals: {
				light: { background: "oklch(1 0 0)", foreground: "oklch(0.2 0 0)" },
				dark: { background: "oklch(0.2 0 0)", foreground: "oklch(1 0 0)" },
			},
		};
		const free = freeHues({ blue }, blue.neutrals);
		expect(free.both).toHaveLength(2);
		const [below, above] = free.both;
		expect(below?.[1]).toBeLessThanOrEqual(171);
		expect(above?.[0]).toBeGreaterThanOrEqual(229);
	});
});

describe("neutral primaries", () => {
	const ink = theme("oklch(0.25 0.01 280)", "oklch(0.92 0.005 280)");

	it("are distinct from a hued one", () => {
		expect(checkDistances({ blue, ink }, [])).toEqual([]);
	});

	const quiet = theme("oklch(0.5 0.073 170)");

	it("fail as a near-neutral copy of a quiet hued one", () => {
		const copy = theme("oklch(0.5 0.039 170)");
		expect(checkDistances({ quiet, copy }, [])).toHaveLength(2);
	});

	it("fail as a greyed copy of a saturated one that still shows its hue", () => {
		const copy = theme("oklch(0.55 0.03 250)");
		expect(checkDistances({ blue, copy }, [])).toHaveLength(2);
	});

	it("cannot get past the check by crossing the neutral chroma limit", () => {
		expect(comparePrimaries("oklch(0.5 0.039 170)", "oklch(0.5 0.041 170)")).toMatchObject({
			distinct: false,
		});
	});

	it("allow no second neutral of similar lightness, whatever its tint", () => {
		const other = theme("oklch(0.3 0.02 60)", "oklch(0.9 0.01 60)");
		expect(checkDistances({ ink, other }, [])).toHaveLength(2);
	});

	it("allow a second neutral that is clearly lighter or darker", () => {
		const other = theme("oklch(0.6 0.01 60)", "oklch(0.6 0.01 60)");
		expect(checkDistances({ ink, other }, [])).toEqual([]);
	});
});

describe("the close-pair allowlist", () => {
	const pairOf = (hue: number) => ({ blue, near: theme(`oklch(0.55 0.15 ${hue})`) });
	const { hue = 0, ab = 0 } = comparePrimaries(blue.light, pairOf(270).near.light);
	const record = [{ themes: ["near", "blue"], light: { hue, ab }, dark: { hue, ab } }];

	it("keeps a pair as close as recorded, or further apart", () => {
		expect(checkDistances(pairOf(270), record)).toEqual([]);
		expect(checkDistances(pairOf(275), record)).toEqual([]);
	});

	it("fails when the pair gets closer", () => {
		expect(checkDistances(pairOf(265), record)).toContainEqual(expect.stringContaining("fell"));
	});

	it("fails on an entry that is no longer needed", () => {
		expect(checkDistances(pairOf(330), record)).toEqual([expect.stringContaining("remove it")]);
	});

	it("fails on an entry for a theme that is not there", () => {
		expect(checkDistances({ blue }, record)).toEqual([expect.stringContaining("not a pair")]);
	});
});

describe("reading a theme's tokens", () => {
	const real = ":root { --primary: oklch(0.5 0.1 200); }";

	it("ignores commented-out declarations and blocks", () => {
		const css = `/* :root { --primary: oklch(0.5 0.1 10); } */
:root { --primary: oklch(0.5 0.1 200); /* --primary: oklch(0.5 0.1 90); */ }`;
		expect(tokensInBlock(css, ":root").get("primary")).toBe("oklch(0.5 0.1 200)");
	});

	it("refuses a second block for the same selector", () => {
		expect(() => tokensInBlock(`${real}\n${real}`, ":root")).toThrow("More than one");
	});
});
