// @vitest-environment node
// biome-ignore-all lint/suspicious/noTemplateCurlyInString: fixtures are source text
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { checkSource } from "../../scripts/check/rules.mjs";
import { matcher } from "../../scripts/check/run.mjs";

const CLI = join(__dirname, "../../scripts/check/cli.mjs");
const temp = mkdtempSync(join(tmpdir(), "ds-check-"));
afterAll(() => rmSync(temp, { recursive: true, force: true }));

const rules = (source: string, path = "a.tsx", options = {}) =>
	checkSource(path, source, options).map((v) => v.rule);
const matches = (source: string, path = "a.tsx") => checkSource(path, source).map((v) => v.match);

describe("palette-class", () => {
	it.each([
		['<div className="bg-red-600" />', "bg-red-600"],
		['cn("p-2", open && "text-gray-500")', "text-gray-500"],
		["const c = `border-slate-200 ${x}`;", "border-slate-200"],
		['<div className="hover:bg-blue-500/50" />', "bg-blue-500/50"],
		['<div className="dark:[&>svg]:text-white" />', "text-white"],
		['<div className="border-t-zinc-100 !bg-black/[0.3]" />', "border-t-zinc-100"],
		["const c = `a ${open ? 'ring-offset-sky-400' : ''} b`;", "ring-offset-sky-400"],
	])("finds %s", (source, match) => {
		expect(matches(source)).toContain(match);
	});

	it("reads a JSX attribute that spans lines", () => {
		expect(rules('<div className="flex\n\tbg-red-600" />')).toEqual(["palette-class"]);
	});

	it("reads @apply in CSS", () => {
		expect(rules(".a { @apply text-gray-500 underline; }", "a.css")).toEqual(["palette-class"]);
	});

	it.each([
		"// text-gray-500",
		"/* bg-red-600 */",
		'<div>{/* className="bg-red-600" */}</div>',
		'const message = "Do not use text-gray-500 here.";',
		"<code>text-gray-500</code>",
		'<div className="border-input bg-background text-muted-foreground" />',
		'const url = "/icons/text-gray-500.svg";',
		'const id = "my-bg-red-600";',
	])("ignores %s", (source) => {
		expect(rules(source)).toEqual([]);
	});

	it("is not misled by an apostrophe in JSX text", () => {
		expect(rules(`<p>Don't</p><button className="x">Isn't</button>`)).toEqual(["raw-control"]);
	});

	it("is not misled by a regex that holds quotes or slashes", () => {
		expect(rules(`const re = /["'\`]\\/\\/x/; const c = "bg-red-600";`)).toEqual(["palette-class"]);
	});
});

describe("raw-colour", () => {
	it.each([
		'const c = "#fff";',
		'const c = "#1A2B3C";',
		'const color = "#333";',
		'<div style={{ color: "#111" }} />',
		'<div style={{ backgroundColor: open ? "#111" : "#222222" }} />',
		'<Icon color="#000" />',
		'<circle stroke={"#000"} />',
		'const theme = { colors: ["#000", "#111"] };',
		'const s = "color: #111";',
		'const s = "border-top: 1px solid #222";',
		'const s = "1px solid #333";',
		'const s = "linear-gradient(90deg, #000 0%, #fff 100%)";',
		"const s = `\n  .a { color: #333; }\n`;",
		'ctx.fillStyle = "#000000";',
		'<div style={{ border: "1px solid #333" }} />',
		'<div className="bg-[#123456]" />',
		'const c = "rgb(0 0 0 / 50%)";',
		'const c = "rgba(0,0,0,.5)";',
		'const c = "hsl(0 0% 0%)";',
		'const c = "oklch(0.5 0.1 200)";',
		'<path fill="#000" d="M0 0h1" />',
	])("finds %s", (source) => {
		expect(new Set(rules(source))).toEqual(new Set(["raw-colour"]));
	});

	it.each([
		'const title = "3 items waiting on you (#155)";',
		'const note = "see #307";',
		'const note = "PR #1234";',
		'const ref = "#266";',
		'const refs = ["#266", "#267"];',
		'const row = { issue: "#266", title: "Follow up (#267)" };',
		'const note = "Background: merged in #155";',
		'<Row label="#1234" />',
		'<div style={{ color: "red" }} title="#123456" />',
		"const s = `Closes #155, #266`;",
	])("reads an all-digit token as a reference: %s", (source) => {
		expect(rules(source)).toEqual([]);
	});

	it("counts each digit-only colour in a gradient", () => {
		expect(matches('const s = { background: "linear-gradient(#000, #111)" };')).toEqual([
			"#000",
			"#111",
		]);
	});

	it("finds CSS values", () => {
		expect(rules(".a {\n  color: #fff;\n  background: rgb(0 0 0)\n}", "a.css")).toHaveLength(2);
	});

	it.each([
		"// see #123 and #fff",
		'const note = "Fixes #123";',
		'const url = "https://example.com/page#add";',
		'const url = "/docs/#fade";',
		'<a href="#add">x</a>',
		'<svg><use href="#bad" /><path d="M0 0L1 1#abc" fill="none" /></svg>',
		'<div style={{ color: "currentColor", background: "transparent" }} />',
		'const c = "hsl(var(--primary))";',
		'const c = "oklch(from var(--primary) 0.5 c h)";',
		"const c = `rgb(${r} ${g} ${b})`;",
		'const f = "url(#abc)";',
		'const e = "&#169;";',
		"class A { #abc = 1; }",
	])("ignores %s", (source) => {
		expect(rules(source)).toEqual([]);
	});

	it.each([
		"#abc { display: none; }",
		"a:hover #fff { margin: 0 }",
		":root { --brand: #123456; }",
		'.a::after { content: "#fff"; }',
		"/* #fff */",
	])("ignores CSS %s", (source) => {
		expect(rules(source, "a.css")).toEqual([]);
	});

	it("allows theme files", () => {
		expect(rules(".a { color: #fff }", "a.css", { themeFile: true })).toEqual([]);
	});
});

describe("arbitrary-spacing", () => {
	it.each(["p-[13px]", "md:-mt-[3px]", "gap-x-[1.5rem]", "space-y-[7px]"])("finds %s", (c) => {
		expect(rules(`<div className="${c}" />`)).toEqual(["arbitrary-spacing"]);
	});

	it.each(["p-4", "w-[13px]", "p-[var(--pad)]", "pb-[calc(env(safe-area-inset-bottom)+4px)]"])(
		"ignores %s",
		(c) => {
			expect(rules(`<div className="${c}" />`)).toEqual([]);
		},
	);
});

describe("raw-control", () => {
	it.each(["button", "input", "textarea", "select"])("finds <%s> under rule 3.6", (tag) => {
		expect(rules(`<${tag}\n  id="a"\n/>`)).toEqual(["raw-control"]);
	});

	it("reports a label under rule 6.1", () => {
		expect(checkSource("a.tsx", "<label>Name</label>")[0]).toMatchObject({ uiRule: "6.1" });
	});

	it.each([
		"<Button /><Input /><Select />",
		'const html = "<button>";',
		"// <button>",
		'<input type="hidden" name="a" />',
		"<buttonish />",
	])("ignores %s", (source) => {
		expect(rules(source)).toEqual([]);
	});

	it("ignores plain TypeScript, which has no JSX", () => {
		expect(rules("type A = Array<select >;", "a.ts")).toEqual([]);
	});
});

describe("status-text", () => {
	it.each(["text-success", "text-warning", "hover:text-destructive/80"])("finds %s", (c) => {
		expect(rules(`<p className="${c}">Saved</p>`)).toEqual(["status-text"]);
	});

	it.each([
		'<p className="text-destructive-foreground bg-destructive" />',
		'<div className="[&>svg]:text-success" />',
		'<CheckIcon className="text-success" />',
		'import { Check as Tick } from "lucide-react";\n<Tick\n  onClick={() => go()}\n  className="text-success" />',
		'<State iconClassName="text-destructive" />',
		'const tone = { icon: Info, color: "text-success" };',
	])("allows colour on an icon: %s", (source) => {
		expect(rules(source)).toEqual([]);
	});
});

describe("window-confirm", () => {
	it.each([
		"window.confirm('a')",
		"if (confirm('Delete?')) go();",
		"alert('a');",
		"globalThis.alert(1)",
		"const ok = x ? confirm('a') : false;",
	])("finds %s", (source) => {
		expect(rules(source)).toEqual(["window-confirm"]);
	});

	it.each([
		"const confirm = useConfirm(); await confirm('a');",
		"const { confirm } = useDialog(); confirm();",
		"import { alert } from './toast'; alert('a');",
		"dialog.confirm(); showAlert('a');",
		"const api = { confirm() {} };",
		"interface A { alert(message: string): void }",
		"// confirm('a')\nconst s = 'alert(1)';",
	])("ignores %s", (source) => {
		expect(rules(source)).toEqual([]);
	});
});

describe("class-name-colour-test", () => {
	const source = 'expect(el).toHaveClass("flex", "bg-primary", cn("text-red-500"));';

	it("finds colour classes in test files only", () => {
		expect(matches(source, "a.test.tsx")).toEqual(["bg-primary", "text-red-500"]);
		expect(rules(source, "src/__tests__/a.ts")).toHaveLength(2);
		expect(rules(source, "a.tsx")).toEqual(["palette-class"]);
	});

	it("ignores other classes", () => {
		expect(rules('expect(el).toHaveClass("text-sm", "border-2");', "a.spec.ts")).toEqual([]);
	});
});

describe("disable comments", () => {
	const bad = '<div className="bg-red-600" />';

	it.each([
		`// design-system-check-disable-next-line palette-class -- brand asset\n${bad}`,
		`{/* design-system-check-disable-next-line palette-class -- brand asset */}\n${bad}`,
		`/* design-system-check-disable-next-line palette-class, raw-colour -- brand asset */\n${bad}`,
	])("suppresses the next line with a reason: %s", (source) => {
		expect(rules(source)).toEqual([]);
	});

	it.each(["palette-class", "palette-class --", "-- reason but no rule", "no-such-rule -- reason"])(
		"does not suppress with %j, and says so",
		(text) => {
			expect(rules(`// design-system-check-disable-next-line ${text}\n${bad}`)).toEqual([
				"palette-class",
				"disable-comment",
			]);
		},
	);

	it("covers only the named rule and only the next line", () => {
		const comment = "// design-system-check-disable-next-line raw-colour -- why";
		expect(rules(`${comment}\n${bad}`)).toEqual(["palette-class"]);
		expect(rules(`${comment}\n\nconst c = "#fff";`)).toEqual(["raw-colour"]);
	});
});

it("matches prefixes and globs", () => {
	expect(matcher("src/legacy").test("src/legacy/a.ts")).toBe(true);
	expect(matcher("src/legacy").test("src/legacy-two/a.ts")).toBe(false);
	expect(matcher("**/*.stories.tsx").test("a/b.stories.tsx")).toBe(true);
	expect(matcher("src/*.ts").test("src/a/b.ts")).toBe(false);
});

let projects = 0;
function project(files: Record<string, string>) {
	const root = join(temp, String(projects++));
	const write = (name: string, content: string) => {
		mkdirSync(dirname(join(root, name)), { recursive: true });
		writeFileSync(join(root, name), content);
	};
	for (const [name, content] of Object.entries(files)) write(name, content);
	const cli = (...args: string[]) =>
		spawnSync(process.execPath, [CLI, root, ...args], { encoding: "utf8" });
	const json = (...args: string[]) => {
		const result = cli("--json", ...args);
		return { status: result.status, ...JSON.parse(result.stdout) };
	};
	const baseline = () =>
		JSON.parse(readFileSync(join(root, "design-system-baseline.json"), "utf8")).files;
	return { root, write, cli, json, baseline };
}

const red = (n: number) => `export const a = [${'"bg-red-600",'.repeat(n)}];\n`;

describe("baseline", () => {
	it("passes at the recorded count, fails when it goes up, passes when it goes down", () => {
		const app = project({ "src/a.ts": red(2), "src/b.ts": "export {};\n" });
		expect(app.cli().status).toBe(1);
		expect(app.cli("--update-baseline").status).toBe(0);
		expect(app.baseline()).toEqual({ "src/a.ts": { "palette-class": 2 } });
		expect(app.json()).toMatchObject({ status: 0, ok: true, mode: "baseline" });
		expect(app.cli("--strict").status).toBe(1);

		app.write("src/a.ts", red(3));
		expect(app.json()).toMatchObject({ status: 1, totals: { errors: 3, failing: 3 } });

		const up = app.cli();
		expect(up.stdout).toContain(
			"src/a.ts  palette-class: 2 → 3 (+1), one or more of these are new",
		);
		expect(up.stdout).toContain("FAIL: 1 over the baseline.");
		expect(app.json().overBaseline).toEqual([
			{ file: "src/a.ts", rule: "palette-class", baseline: 2, current: 3, excess: 1 },
		]);

		app.write("src/a.ts", red(1));
		const down = app.cli();
		expect(down.status).toBe(0);
		expect(down.stdout).toContain("--update-baseline");
		app.cli("--update-baseline");
		expect(app.baseline()).toEqual({ "src/a.ts": { "palette-class": 1 } });
	});

	it("fails a new file and a new rule, and records them only with --allow-increase", () => {
		const app = project({ "a.ts": red(1) });
		app.cli("--update-baseline");
		app.write("b.ts", red(1));
		app.write("a.ts", `${red(1)}alert(1);\n`);
		expect(app.json().totals.failing).toBe(2);
		// Only the rules that went up are listed; a.ts's recorded class is not.
		const out = app.cli().stdout;
		expect(out).toContain("a.ts  window-confirm: 0 → 1 (+1)");
		expect(out).not.toContain("a.ts:1:");
		expect(app.cli("--update-baseline").status).toBe(1);
		expect(app.baseline()).toEqual({ "a.ts": { "palette-class": 1 } });
		expect(app.cli("--update-baseline", "--allow-increase").status).toBe(0);
		expect(app.cli().status).toBe(0);
	});
});

describe("the command", () => {
	it("prints file, line, column, rule and hint", () => {
		const out = project({ "src/a.tsx": '\n  <div className="bg-red-600" />;\n' }).cli().stdout;
		expect(out).toContain("src/a.tsx:2:19  palette-class (2.1)  bg-red-600");
		expect(out).toContain("Use a token class");
	});

	it("has a stable JSON shape", () => {
		const result = project({ "a.ts": red(1) }).json();
		expect(Object.keys(result)).toEqual([
			"status",
			"schemaVersion",
			"ok",
			"mode",
			"filesScanned",
			"totals",
			"violations",
			"overBaseline",
			"improved",
		]);
		expect(Object.keys(result.violations[0])).toEqual([
			"file",
			"line",
			"column",
			"rule",
			"uiRule",
			"severity",
			"match",
			"hint",
			"new",
		]);
	});

	it("passes with warnings only", () => {
		const app = project({ "a.test.ts": 'x.toHaveClass("bg-primary");' });
		expect(app.json()).toMatchObject({ status: 0, totals: { errors: 0, warnings: 1 } });
	});

	it("flags a complete stylesheet only beside the app's own Tailwind build", () => {
		const files = {
			"main.tsx": 'import "@kornorg/design-system/styles.css";\n',
			"a.css": '@import "@kornorg/design-system/themes/cobalt.css";\n',
			"b.css": '@import "@kornorg/design-system/themes/cobalt.vars.css";\n',
		};
		expect(project(files).json().totals.errors).toBe(0);
		const app = project({ ...files, "globals.css": '@import "tailwindcss";\n' });
		expect(app.json().totals.byRule).toEqual({ "double-tailwind": 2 });
	});

	it("reads rules, include and exclude from either config place", () => {
		const files = { "src/a.ts": red(1), "src/old/b.ts": red(1), "tools/c.ts": red(1) };
		const config = JSON.stringify({ include: ["src"], exclude: ["src/old"] });
		expect(
			project({ ...files, "design-system-check.config.json": config }).json().filesScanned,
		).toBe(1);
		const manifest = JSON.stringify({
			"design-system-check": { rules: { "palette-class": "warn" } },
		});
		expect(project({ ...files, "package.json": manifest }).json()).toMatchObject({
			status: 0,
			totals: { warnings: 3 },
		});
	});

	it("skips dependencies and build output", () => {
		const app = project({
			"a.ts": "export {};",
			"node_modules/x/a.ts": red(1),
			"dist/a.js": red(1),
		});
		expect(app.json()).toMatchObject({ status: 0, filesScanned: 1 });
	});

	it.each([
		[["--nope"], {}],
		[["--allow-increase"], {}],
		[["--strict", "--update-baseline"], {}],
		[["--config", "missing.json"], {}],
		[[], { "design-system-check.config.json": "{" }],
		[[], { "design-system-check.config.json": '{ "rules": { "nope": "off" } }' }],
		[[], { "design-system-check.config.json": '{ "include": ["nothing-here"] }' }],
		[[], { "design-system-baseline.json": "{}" }],
	])("exits 2 for %j %j", (args, files) => {
		const result = project({ "a.ts": "export {};", ...(files as object) }).cli(...args);
		expect(result.status).toBe(2);
		expect(result.stderr).toContain("design-system-check:");
	});

	it("shows help", () => {
		expect(project({}).cli("--help").status).toBe(0);
	});

	it.each([
		// The library is what renders the raw controls, so that rule cannot apply to it.
		["its components", { include: ["components/ui"], rules: { "raw-control": "off" } }],
		["everything else", { exclude: ["components/ui"] }],
	])("passes on this package's own source: %s", (_, settings) => {
		const config = join(temp, `dogfood-${projects++}.json`);
		writeFileSync(config, JSON.stringify(settings));
		const result = spawnSync(
			process.execPath,
			[CLI, join(__dirname, ".."), "--strict", "--config", config, "--json"],
			{ encoding: "utf8" },
		);
		expect(JSON.parse(result.stdout).violations).toEqual([]);
		expect(result.status).toBe(0);
	});
});
