// A tiny scanner, not a parser. It splits JavaScript, TypeScript, JSX and CSS
// into code, comments and strings, which is all the rules need. Offsets and
// line breaks are preserved.

const KEYWORD_BEFORE_QUOTE = /(?:^|[^\w$.])(?:from|import|return|case|typeof|in|of|else|yield|await)$/;
const REGEX_AFTER = /(?:^|[(,=:[!&|?{;+*%~^-]|(?:^|[^\w$.])(?:return|typeof|case))\s*$/;

/**
 * @returns {{ code: string, strings: {start: number, value: string}[],
 *   comments: {start: number, value: string}[] }}
 * `code` is the source with comments and string contents replaced by spaces.
 */
export function scan(source, language) {
	const css = language === "css";
	const out = source.split("");
	const strings = [];
	const comments = [];
	const templates = []; // brace depth of each open `${`
	let depth = 0;
	let i = 0;

	const blank = (from, to) => {
		for (let k = from; k < to; k++) if (out[k] !== "\n") out[k] = " ";
	};
	const comment = (from, to) => {
		comments.push({ start: from, value: source.slice(from, to) });
		blank(from, to);
	};
	const string = (from, to) => {
		strings.push({ start: from, value: source.slice(from, to) });
		blank(from, to);
	};
	/** Reads template text from `from`; returns where code resumes. */
	const template = (from) => {
		let k = from;
		while (k < source.length && source[k] !== "`") {
			if (source[k] === "\\") k += 2;
			else if (source[k] === "$" && source[k + 1] === "{") {
				string(from, k);
				templates.push(depth);
				return k + 2;
			} else k++;
		}
		string(from, k);
		return k + 1;
	};
	/** The closing quote, or -1. Only a JSX attribute's value can span lines. */
	const closing = (quote, from) => {
		const multiline = source[from - 2] === "=";
		for (let k = from; k < source.length && (multiline || source[k] !== "\n"); k++) {
			if (source[k] === "\\") k++;
			else if (source[k] === quote) return k;
		}
		return -1;
	};

	while (i < source.length) {
		const c = source[i];
		const next = source[i + 1];
		if (c === "/" && next === "*") {
			const end = source.indexOf("*/", i + 2);
			const to = end === -1 ? source.length : end + 2;
			comment(i, to);
			i = to;
		} else if (!css && c === "/" && next === "/" && source[i - 1] !== ":") {
			const end = source.indexOf("\n", i);
			const to = end === -1 ? source.length : end;
			comment(i, to);
			i = to;
		} else if (c === '"' || c === "'") {
			// `Don't` in JSX text is not the start of a string.
			const before = source.slice(Math.max(0, i - 8), i);
			const apostrophe = !css && /[\w$]$/.test(before) && !KEYWORD_BEFORE_QUOTE.test(before);
			const end = apostrophe ? -1 : closing(c, i + 1);
			if (end === -1) i++;
			else {
				string(i + 1, end);
				i = end + 1;
			}
		} else if (!css && c === "`") {
			i = template(i + 1);
		} else if (!css && c === "/" && next !== ">" && REGEX_AFTER.test(out.slice(Math.max(0, i - 12), i).join(""))) {
			let k = i + 1;
			let inClass = false;
			while (k < source.length && source[k] !== "\n" && (inClass || source[k] !== "/")) {
				if (source[k] === "\\") k++;
				else if (source[k] === "[") inClass = true;
				else if (source[k] === "]") inClass = false;
				k++;
			}
			if (source[k] === "/") {
				blank(i + 1, k);
				i = k + 1;
			} else i++;
		} else if (c === "{") {
			depth++;
			i++;
		} else if (c === "}") {
			if (templates.length && templates[templates.length - 1] === depth) {
				templates.pop();
				i = template(i + 1);
			} else {
				depth--;
				i++;
			}
		} else i++;
	}
	return { code: out.join(""), strings, comments };
}

export function positionOf(source, index) {
	const before = source.slice(0, index);
	const line = before.split("\n").length;
	return { line, column: index - before.lastIndexOf("\n") };
}
