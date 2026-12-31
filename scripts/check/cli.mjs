#!/usr/bin/env node
import { resolve } from "node:path";
import { BASELINE_FILE, run, UsageError } from "./run.mjs";

const HELP = `Usage: design-system-check [directory] [options]

Checks an app's source against the UI standard of @kornorg/design-system.

  --update-baseline  write ${BASELINE_FILE}; counts only go down
  --allow-increase   with --update-baseline, also record new violations
  --strict           ignore the baseline: any error fails
  --config <file>    config file (default: design-system-check.config.json,
                     or "design-system-check" in package.json)
  --json             machine readable output
  -h, --help         show this help

Exit codes: 0 pass, 1 violations, 2 usage or config error.`;

function parse(args) {
	const options = { root: undefined };
	let json = false;
	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		if (arg === "-h" || arg === "--help") return { help: true };
		if (arg === "--json") json = true;
		else if (arg === "--strict") options.strict = true;
		else if (arg === "--update-baseline") options.update = true;
		else if (arg === "--allow-increase") options.allowIncrease = true;
		else if (arg === "--config") {
			options.configPath = args[++i];
			if (!options.configPath) throw new UsageError("--config needs a file");
		} else if (arg.startsWith("-")) throw new UsageError(`unknown option ${arg}`);
		else if (options.root) throw new UsageError("only one directory can be checked");
		else options.root = arg;
	}
	options.root = resolve(options.root ?? ".");
	return { options, json };
}

function printViolation(v) {
	const level = v.severity === "warn" ? "warning " : "";
	console.log(`${v.file}:${v.line}:${v.column}  ${level}${v.rule} (${v.uiRule})  ${v.match}`);
	console.log(`    ${v.hint}`);
}

function print(result) {
	const comparing = result.mode === "baseline" || result.mode === "update-baseline";
	// Under a baseline, list what went up; warnings and strict runs list everything.
	for (const over of result.overBaseline) {
		const { file, rule, baseline, current, excess } = over;
		console.log(`${file}  ${rule}: ${baseline} → ${current} (+${excess}), one or more of these are new`);
		for (const v of result.violations)
			if (v.file === file && v.rule === rule) printViolation(v);
		console.log("");
	}
	const rest = result.violations.filter((v) => v.severity === "warn" || (!comparing && v.new));
	rest.forEach(printViolation);
	if (rest.length) console.log("");
	const { errors, warnings, failing, byRule } = result.totals;
	for (const [rule, n] of Object.entries(byRule).sort((a, b) => b[1] - a[1]))
		console.log(`  ${String(n).padStart(5)}  ${rule}`);
	console.log(`${errors} errors, ${warnings} warnings in ${result.filesScanned} files.`);
	if (result.improved.length)
		console.log(
			`Fewer violations than the baseline in ${result.improved.length} places. Run design-system-check --update-baseline and commit ${BASELINE_FILE}.`,
		);
	if (failing) {
		const excess = result.overBaseline.reduce((sum, over) => sum + over.excess, 0);
		console.log(
			comparing ? `FAIL: ${excess} over the baseline.` : `FAIL: ${failing} violations.`,
		);
		if (result.mode === "no-baseline")
			console.log("To adopt gradually, run design-system-check --update-baseline once.");
	} else console.log("PASS");
}

try {
	const { help, options, json } = parse(process.argv.slice(2));
	if (help) console.log(HELP);
	else {
		const result = run(options);
		if (json) console.log(JSON.stringify(result, null, 2));
		else print(result);
		process.exitCode = result.ok ? 0 : 1;
	}
} catch (error) {
	// Anything unexpected is also 2, so it cannot be mistaken for a violation count.
	console.error(`design-system-check: ${error instanceof UsageError ? error.message : error.stack}`);
	process.exitCode = 2;
}
