import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { positionOf } from "./scan.mjs";
import { checkSource, importsTailwind, RULES } from "./rules.mjs";

export const CONFIG_FILE = "design-system-check.config.json";
export const BASELINE_FILE = "design-system-baseline.json";

/** A mistake in the command line, the config or the baseline: exit code 2. */
export class UsageError extends Error {}

const EXTENSIONS = /\.(?:[cm]?[jt]s|[jt]sx|css)$/;
const SKIP_DIRECTORIES = new Set(["node_modules", "dist", "build", "out", "coverage", "public", "vendor"]);
const SKIP_FILES = /\.d\.[cm]?ts$|\.min\.(?:js|css)$|\.config\.[cm]?[jt]s$/;
const THEME_FILES = ["**/themes/**", "**/theme.css", "**/*.theme.css", "**/tokens.css"];

/** `**` any depth, `*` within a segment. A pattern without `*` is a path or a directory. */
export function matcher(pattern) {
	const clean = pattern.replace(/^\.\//, "").replace(/\/$/, "");
	const escaped = clean.replace(/[.+^${}()|[\]\\?]/g, "\\$&");
	if (!clean.includes("*")) return new RegExp(`^${escaped}(?:/|$)`);
	const body = escaped.replace(/\*\*\/|\*\*|\*/g, (m) =>
		m === "**/" ? "(?:.*/)?" : m === "**" ? ".*" : "[^/]*",
	);
	return new RegExp(`^${body}$`);
}

const readJson = (file) => {
	try {
		return JSON.parse(readFileSync(file, "utf8"));
	} catch (error) {
		throw new UsageError(`cannot read ${file}: ${error.message}`);
	}
};

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function loadConfig(root, configPath) {
	let raw = {};
	const file = configPath ? resolve(configPath) : join(root, CONFIG_FILE);
	if (configPath || existsSync(file)) raw = readJson(file);
	else {
		const manifest = join(root, "package.json");
		if (existsSync(manifest)) raw = readJson(manifest)["design-system-check"] ?? {};
	}
	if (!isObject(raw)) throw new UsageError("the config must be a JSON object");
	for (const key of Object.keys(raw)) {
		if (!["$schema", "include", "exclude", "themeFiles", "rules"].includes(key))
			throw new UsageError(`unknown config key "${key}"`);
	}
	for (const key of ["include", "exclude", "themeFiles"]) {
		if (raw[key] !== undefined && !(Array.isArray(raw[key]) && raw[key].every((v) => typeof v === "string")))
			throw new UsageError(`"${key}" must be an array of strings`);
	}
	const levels = Object.fromEntries(Object.entries(RULES).map(([id, rule]) => [id, rule.level]));
	for (const [id, level] of Object.entries(raw.rules ?? {})) {
		if (!Object.hasOwn(RULES, id)) throw new UsageError(`unknown rule "${id}"`);
		if (!["off", "warn", "error"].includes(level))
			throw new UsageError(`rule "${id}" must be "off", "warn" or "error"`);
		levels[id] = level;
	}
	return {
		include: (raw.include ?? []).map(matcher),
		exclude: (raw.exclude ?? []).map(matcher),
		themeFiles: [...THEME_FILES, ...(raw.themeFiles ?? [])].map(matcher),
		levels,
	};
}

function listFiles(root, config, directory = "") {
	const files = [];
	const entries = readdirSync(join(root, directory), { withFileTypes: true });
	for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
		const path = directory ? `${directory}/${entry.name}` : entry.name;
		if (entry.isDirectory()) {
			if (entry.name.startsWith(".") || SKIP_DIRECTORIES.has(entry.name)) continue;
			files.push(...listFiles(root, config, path));
		} else if (entry.isFile() && EXTENSIONS.test(path) && !SKIP_FILES.test(path)) {
			if (config.include.length && !config.include.some((re) => re.test(path))) continue;
			if (!config.exclude.some((re) => re.test(path))) files.push(path);
		}
	}
	return files;
}

/** Every violation in the project, in file then position order. */
export function collect(root, config) {
	if (!existsSync(root) || !statSync(root).isDirectory())
		throw new UsageError(`${root} is not a directory`);
	const files = listFiles(root, config);
	if (!files.length) throw new UsageError(`no source files to check under ${root}`);
	const sources = files.map((file) => [file, readFileSync(join(root, file), "utf8").replaceAll("\r\n", "\n")]);
	const tailwind = sources.some(([file, source]) => file.endsWith(".css") && importsTailwind(source));
	const violations = [];
	for (const [file, source] of sources) {
		const themeFile = config.themeFiles.some((re) => re.test(file));
		for (const found of checkSource(file, source, { themeFile }).sort((a, b) => a.index - b.index)) {
			const severity = config.levels[found.rule];
			if (severity === "off" || (found.rule === "double-tailwind" && !tailwind)) continue;
			violations.push({
				file,
				...positionOf(source, found.index),
				rule: found.rule,
				uiRule: found.uiRule ?? RULES[found.rule].uiRule,
				severity,
				match: found.match,
				hint: found.hint ?? RULES[found.rule].hint,
			});
		}
	}
	return { files, violations };
}

/** `{ file: { rule: count } }` over the errors. Warnings never fail, so are not recorded. */
export function count(violations) {
	const counts = {};
	for (const { file, rule, severity } of violations) {
		if (severity !== "error") continue;
		counts[file] ??= {};
		counts[file][rule] = (counts[file][rule] ?? 0) + 1;
	}
	return counts;
}

function readBaseline(file) {
	if (!existsSync(file)) return undefined;
	const data = readJson(file);
	const valid =
		isObject(data) &&
		data.version === 1 &&
		isObject(data.files) &&
		Object.values(data.files).every(
			(rules) => isObject(rules) && Object.values(rules).every((n) => Number.isInteger(n) && n >= 0),
		);
	if (!valid) throw new UsageError(`${file} is not a version 1 baseline`);
	return data.files;
}

export function run({ root, configPath, strict = false, update = false, allowIncrease = false }) {
	if (strict && update) throw new UsageError("--strict cannot be used with --update-baseline");
	if (allowIncrease && !update) throw new UsageError("--allow-increase needs --update-baseline");
	const config = loadConfig(root, configPath);
	const { files, violations } = collect(root, config);
	const baselineFile = join(root, BASELINE_FILE);
	let baseline = strict ? undefined : readBaseline(baselineFile);
	const current = count(violations);
	let written = false;

	if (update) {
		const next = {};
		for (const [file, rules] of Object.entries(current)) {
			for (const [rule, n] of Object.entries(rules)) {
				const keep = !baseline || allowIncrease ? n : Math.min(n, baseline[file]?.[rule] ?? 0);
				if (keep) (next[file] ??= {})[rule] = keep;
			}
		}
		writeFileSync(baselineFile, `${JSON.stringify({ version: 1, files: next }, null, "\t")}\n`);
		baseline = next;
		written = true;
	}

	const allowed = (file, rule) => baseline?.[file]?.[rule] ?? 0;
	const reported = violations.map((v) => ({
		...v,
		new: v.severity === "error" && current[v.file][v.rule] > allowed(v.file, v.rule),
	}));
	// Only a baseline can be exceeded; without one every error simply fails.
	const overBaseline = [];
	for (const [file, rules] of Object.entries(baseline ? current : {})) {
		for (const [rule, n] of Object.entries(rules)) {
			const before = allowed(file, rule);
			if (n > before) overBaseline.push({ file, rule, baseline: before, current: n, excess: n - before });
		}
	}
	const improved = [];
	for (const [file, rules] of Object.entries(baseline ?? {})) {
		for (const [rule, n] of Object.entries(rules)) {
			const now = current[file]?.[rule] ?? 0;
			if (now < n) improved.push({ file, rule, baseline: n, current: now });
		}
	}
	const byRule = {};
	for (const { rule } of violations) byRule[rule] = (byRule[rule] ?? 0) + 1;
	const failing = reported.filter((v) => v.new).length;

	return {
		schemaVersion: 1,
		ok: failing === 0,
		mode: written ? "update-baseline" : strict ? "strict" : baseline ? "baseline" : "no-baseline",
		filesScanned: files.length,
		totals: {
			errors: violations.filter((v) => v.severity === "error").length,
			warnings: violations.filter((v) => v.severity === "warn").length,
			failing,
			byRule,
		},
		violations: reported,
		overBaseline,
		improved,
	};
}
