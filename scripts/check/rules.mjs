import { scan } from "./scan.mjs";

export const RULES = {
	"palette-class": {
		uiRule: "2.1",
		level: "error",
		hint: "Use a token class such as bg-primary, text-muted-foreground or border-border.",
	},
	"raw-colour": {
		uiRule: "2.1",
		level: "error",
		hint: "Use a theme token (var(--primary), bg-primary) or move the value to a theme file.",
	},
	"arbitrary-spacing": {
		uiRule: "1.14",
		level: "error",
		hint: "Use a step of the spacing scale, such as p-3 or gap-4.",
	},
	"raw-control": {
		uiRule: "3.6",
		level: "error",
		hint: "Use Button, Input, Textarea or Select from @kornorg/design-system.",
	},
	"status-text": {
		uiRule: "2.8",
		level: "error",
		hint: "Write the words in text-foreground; put the status colour on an icon or border.",
	},
	"window-confirm": {
		uiRule: "5.10",
		level: "error",
		hint: "Use ConfirmDialog, Alert or toast() from @kornorg/design-system.",
	},
	"double-tailwind": {
		uiRule: "ADOPTION 1",
		level: "error",
		hint: "Import tailwind.css and themes/<name>.vars.css instead: docs/ADOPTION.md section 1.",
	},
	"class-name-colour-test": {
		uiRule: "9.1",
		level: "warn",
		hint: "Assert the computed style or a screenshot, not the class name.",
	},
	"disable-comment": {
		uiRule: "-",
		level: "error",
		hint: "Write: design-system-check-disable-next-line <rule> -- reason",
	},
};

/** Tailwind's built-in palette families. */
const PALETTE =
	"black|white|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const COLOUR_PREFIX =
	"bg|text|text-shadow|border(?:-[trblxyse])?|ring|ring-offset|inset-ring|fill|stroke|outline|decoration|caret|accent|divide|placeholder|from|via|to|shadow|inset-shadow|drop-shadow";
export const PALETTE_CLASS = `(?:${COLOUR_PREFIX})-(?:${PALETTE})(?:-\\d{2,3})?(?:/(?:\\d{1,3}|\\[[^\\]\\s]*\\]|\\([^)\\s]*\\)))?`;

/** A class starts a string, follows a space, or follows a variant's colon. */
const asClass = (body) => new RegExp(`(?<=^|[\\s:!"'\`])-?(?:${body})(?=$|[\\s!"'\`;])`, "g");

const PALETTE_RE = asClass(PALETTE_CLASS);
const SPACING_RE = asClass("(?:[pm][trblxyse]?|gap(?:-[xy])?|space-[xy])-\\[[^\\]\\s]+\\]");
const STATUS_RE = asClass("text-(?:success|warning|destructive)(?:/\\d{1,3})?");
const TOKEN_COLOUR =
	"(?:bg|text|border|ring|fill|stroke|outline)-(?:background|foreground|card|popover|primary|secondary|muted|accent|destructive|success|warning|border|input|ring|overlay)(?:-foreground|-text)?(?:/\\d{1,3})?";
const COLOUR_CLASS_RE = asClass(`${TOKEN_COLOUR}|${PALETTE_CLASS}`);

const HEX_RE = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/g;
// Not `rgb(var(--x))`, `oklch(from var(--x) …)` or a computed `rgb(${r} …)`.
const COLOUR_FN_RE = /(?<![\w-])(?:rgba?|hsla?|oklch)\((?!\s*(?:var\(|from\s|\$|\)|$))/g;
/** Attributes whose values are never colours, though they may look like one. */
const NOT_COLOUR_ATTRIBUTE = /(?:^|[\s<{])(?:href|to|id|htmlFor|xlinkHref|d|data-testid|aria-controls)\s*(?:=\s*\{?|:)\s*["'`]$/;

/**
 * `#155` in a string is usually an issue or PR number. An all-digit token is a
 * colour only where the code around it says so.
 */
const COLOUR_KEY =
	"(?:[\\w-]*colou?rs?|fill(?:Style)?|stroke(?:Style)?|background(?:-?image)?|bg|border(?:-?(?:top|right|bottom|left))?|outline|(?:box|text)-?shadow|accent|caret)";
/** The string is that key's value: `color: "`, `fill={"`, `colors: ["#a11", "`. */
const COLOUR_VALUE_OF = new RegExp(
	`(?<![\\w-])${COLOUR_KEY}["']?\\s*(?:=(?!=)|:)\\s*[{[]?\\s*(?:(?:["'\`][^"'\`\\n]*["'\`]|[\\w.!]+)\\s*(?:,|\\?\\??|:|\\|\\||&&)\\s*)*["'\`]$`,
	"i",
);
/** Inside the string: `color: #111`, `border: 1px solid #333`, `bg-[#123456]`. */
const COLOUR_DECLARATION = new RegExp(
	`(?<![\\w-])${COLOUR_KEY}\\s*[:=]\\s*["']?(?:(?:-?[\\d.]+(?:px|r?em|%|deg)?|solid|dashed|dotted|inset|to (?:top|right|bottom|left)|#[0-9a-fA-F]+|[a-z-]+\\()[\\s,]*)*$`,
	"i",
);
const DIGIT_COLOUR_BEFORE = new RegExp(`(?:${COLOUR_PREFIX})-\\[[^\\]\\s]*$|(?:solid|dashed|dotted|\\dpx)\\s+$`);
/** Anything else in the string that can only be CSS. */
const SURELY_CSS =
	/#(?=\d*[a-fA-F])(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])|(?<![\w-])(?:rgba?|hsla?|oklch)\(|(?<![\w-])(?:color|background-color|border-color|margin|padding|font-size|display)\s*:[^;{}\n]*;/;

const digitsAreColour = (value, before, outside) =>
	COLOUR_VALUE_OF.test(outside) ||
	COLOUR_DECLARATION.test(before) ||
	DIGIT_COLOUR_BEFORE.test(before) ||
	SURELY_CSS.test(value);

/** A sentence, not a class list: class names are lower case and unpunctuated. */
const isProse = (value) => /(?:^|\s)[A-Z][a-z]|[a-zA-Z][.,?](?:\s|$)|[a-z]'[a-z]/.test(value);

export const isTestFile = (path) => /(?:^|\/)__tests__\/|\.(?:test|spec)\.[cm]?[jt]sx?$/.test(path);

const DISABLE_RE = /design-system-check-disable-next-line(?![\w-])[ \t]*([^\n]*)/;

/** `line -> Set of rule ids` from the escape comments, plus the malformed ones. */
function disabled(source, comments) {
	const lines = new Map();
	const bad = [];
	for (const { start, value } of comments) {
		const found = DISABLE_RE.exec(value);
		if (!found) continue;
		const text = found[1].replace(/\*\/\s*\}?\s*$/, "");
		const [, ids = "", reason = ""] = /^(.*?)(?:\s--\s+(.*))?$/.exec(text.trim()) ?? [];
		const rules = ids.split(/[\s,]+/).filter(Boolean);
		if (!reason.trim() || !rules.length || rules.some((id) => !Object.hasOwn(RULES, id))) {
			bad.push({ index: start + found.index, match: found[0].trim() });
			continue;
		}
		const next = source.slice(0, start + value.length).split("\n").length + 1;
		lines.set(next, new Set(rules));
	}
	return { lines, bad };
}

/** The name of the JSX element whose attributes contain `index`, if any. */
function elementAt(code, index) {
	const before = code.slice(Math.max(0, index - 600), index).replaceAll("=>", "  ");
	const open = [...before.matchAll(/<([A-Za-z][\w.]*)/g)].pop();
	if (!open || before.slice(open.index).includes(">")) return undefined;
	return open[1];
}

function iconNames(source) {
	const names = new Set(["svg"]);
	for (const [, list] of source.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*["']lucide-react["']/g))
		for (const part of list.split(",")) names.add(part.trim().split(/\s+as\s+/).pop());
	return names;
}

/**
 * Rule 2.8 allows status colour on an icon: on an icon element, in an
 * `iconClassName`-like name, or beside an `icon:` key in the same object line.
 */
function coloursAnIcon(source, code, index, icons) {
	const element = elementAt(code, index);
	if (element && (icons.has(element) || element.endsWith("Icon"))) return true;
	const line = source.slice(source.lastIndexOf("\n", index) + 1, index);
	return /icon\w*\s*=\s*\{?\s*["'`]$|\bicon\s*:/i.test(line);
}

/** `confirm` or `alert` that the file declares itself is not the browser's. */
function declares(code, name) {
	return new RegExp(
		`(?:const|let|var|function)\\s+${name}\\b|(?:const|let|var|import)\\s*[{[][^}\\]=;]*\\b${name}\\b|import\\s+${name}\\b|[({,]\\s*${name}\\s*(?:\\?\\s*)?:`,
	).test(code);
}

/**
 * Every rule that needs one file only. `double-tailwind` needs the project, so
 * this reports each complete-stylesheet import and the caller decides.
 * @returns {{rule: string, index: number, match: string, uiRule?: string, hint?: string}[]}
 */
export function checkSource(path, source, { themeFile = false } = {}) {
	const css = path.endsWith(".css");
	const test = !css && isTestFile(path);
	const { code, strings, comments } = scan(source, css ? "css" : "js");
	const found = [];
	const add = (rule, index, match, extra) => found.push({ rule, index, match, ...extra });
	const inString = (re, string, rule) => {
		for (const m of string.value.matchAll(re)) add(rule, string.start + m.index, m[0]);
	};

	/** Text that holds class names: strings, or `@apply` lines in CSS. */
	const classLists = css
		? [...code.matchAll(/@apply\s+([^;}]+)/g)].map((m) => ({
				start: m.index + m[0].length - m[1].length,
				value: m[1],
			}))
		: strings.filter((s) => !isProse(s.value));

	if (!test) {
		const icons = css ? new Set() : iconNames(source);
		for (const list of classLists) {
			inString(PALETTE_RE, list, "palette-class");
			for (const m of list.value.matchAll(SPACING_RE))
				if (!/var\(|env\(|%|\[--/.test(m[0])) add("arbitrary-spacing", list.start + m.index, m[0]);
			if (!css && coloursAnIcon(source, code, list.start, icons)) continue;
			for (const m of list.value.matchAll(STATUS_RE)) {
				// `[&>svg]:text-success` colours the icon, not the words.
				const variants = /\S*$/.exec(list.value.slice(0, m.index))[0];
				if (!variants.includes("svg")) add("status-text", list.start + m.index, m[0]);
			}
		}

		if (!themeFile) {
			for (const re of [HEX_RE, COLOUR_FN_RE]) {
				if (css) {
					for (const m of code.matchAll(re)) {
						const head = code.slice(0, m.index);
						const declaration = head.slice(Math.max(...["{", ";", "}"].map((c) => head.lastIndexOf(c))) + 1);
						// A selector (`#abc {`) is not a value, and a custom property defines a token.
						const rest = code.slice(m.index).split(/[;{}]/)[0];
						if (code[m.index + rest.length] === "{" || !declaration.includes(":")) continue;
						if (/^\s*--[\w-]+\s*:/.test(declaration)) continue;
						add("raw-colour", m.index, m[0]);
					}
					continue;
				}
				for (const string of strings) {
					for (const m of string.value.matchAll(re)) {
						const index = string.start + m.index;
						if (NOT_COLOUR_ATTRIBUTE.test(source.slice(Math.max(0, string.start - 40), string.start))) continue;
						if (m[0][0] === "#") {
							const before = string.value.slice(0, m.index);
							// URL fragments, HTML entities and `url(#id)`.
							if (/[\w/&.?=-]$|url\($/.test(before) && !/=$/.test(before)) continue;
							const outside = source.slice(Math.max(0, string.start - 200), string.start);
							if (/^#\d+$/.test(m[0]) && !digitsAreColour(string.value, before, outside)) continue;
						}
						add("raw-colour", index, m[0]);
					}
				}
			}
		}
	}

	if (!css && !test) {
		if (!/\.[cm]?ts$/.test(path)) {
			for (const m of code.matchAll(/<(button|input|textarea|select|label)(?=[\s/>])/g)) {
				const tag = source.slice(m.index, m.index + 400).split(/(?<!=)>/)[0];
				if (m[1] === "input" && /\stype=["']hidden["']/.test(tag)) continue;
				const label = m[1] === "label";
				add("raw-control", m.index, m[0], label
					? { uiRule: "6.1", hint: "Use Field (or Label) from @kornorg/design-system." }
					: undefined);
			}
		}
		for (const m of code.matchAll(/(?<![\w$.])((?:window\.|globalThis\.)?)(confirm|alert)\s*\(/g)) {
			if (!m[1]) {
				if (declares(code, m[2])) continue;
				// A method definition: `{ confirm() {` or `alert(message: string): void`.
				const head = code.slice(0, m.index).trimEnd();
				if (/(?:[{};,]|\basync|\bpublic|\bprivate)$/.test(head) && /^[^()]*\)\s*[{:]/.test(code.slice(m.index + m[0].length)))
					continue;
			}
			add("window-confirm", m.index, `${m[1]}${m[2]}(`);
		}
	}

	if (test) {
		for (const call of code.matchAll(/\btoHaveClass\s*\(/g)) {
			let end = call.index + call[0].length;
			for (let open = 1; end < code.length && open; end++)
				open += code[end] === "(" ? 1 : code[end] === ")" ? -1 : 0;
			for (const string of strings)
				if (string.start > call.index && string.start < end)
					inString(COLOUR_CLASS_RE, string, "class-name-colour-test");
		}
	}

	for (const string of strings) {
		if (!/^@kornorg\/design-system\/(?:styles|themes\/[\w-]+)\.css$/.test(string.value.replace(/^~/, "")))
			continue;
		const before = source.slice(Math.max(0, string.start - 40), string.start);
		if (/(?:@import\s+(?:url\(\s*)?|\bimport\s*\(?\s*|\bfrom\s+|\brequire\s*\(\s*)["'`]$/.test(before))
			add("double-tailwind", string.start, string.value);
	}

	const escapes = disabled(source, comments);
	const kept = found.filter(({ rule, index }) => {
		const line = source.slice(0, index).split("\n").length;
		return !escapes.lines.get(line)?.has(rule);
	});
	for (const { index, match } of escapes.bad) kept.push({ rule: "disable-comment", index, match });
	return kept;
}

/** Whether a stylesheet runs the app's own Tailwind build. */
export function importsTailwind(source) {
	const { strings } = scan(source, "css");
	return strings.some(
		(s) => s.value === "tailwindcss" && /@import\s+$/.test(source.slice(0, s.start - 1)),
	);
}
