/** Token names that legitimately differ — or are absent — between :root and .dark. */
const MODE_INDEPENDENT_PREFIXES = ["radius", "font-"];

export function isModeIndependent(token: string): boolean {
	return MODE_INDEPENDENT_PREFIXES.some((prefix) => token.startsWith(prefix));
}

/** Extract the `--token-name` declarations from a single `selector { ... }` block. */
export function tokensInBlock(css: string, selector: string): Set<string> {
	// Theme files never nest braces inside :root/.dark (no media queries, no
	// calc() with braces), so a non-greedy match up to the first `}` is safe.
	const blockMatch = css.match(new RegExp(`${selector}\\s*{([^}]*)}`));
	const block = blockMatch?.[1];
	if (block === undefined) {
		throw new Error(`No \`${selector} { ... }\` block found`);
	}
	const tokens = new Set<string>();
	for (const match of block.matchAll(/--([a-zA-Z0-9-]+)\s*:/g)) {
		const name = match[1];
		if (name !== undefined) tokens.add(name);
	}
	return tokens;
}
