import { execFileSync } from "node:child_process";
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	realpathSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const REPO = resolve(__dirname, "../..");
const NOT_COPIED = new Set(["node_modules", "dist", ".git", ".next", "out"]);

export interface ConsumerApp {
	/** The app's folder; its node_modules holds the unpacked tarball. */
	dir: string;
	/** Paths inside the tarball, relative to the package root. */
	packedFiles: string[];
	/** Compile a stylesheet with the app's own Tailwind and return the CSS. */
	compile: (css: string) => string;
	remove: () => void;
}

/**
 * Pack this package and unpack it into a throwaway app, so tests see what an
 * installed copy sees. It packs a copy of the repository because packing
 * rebuilds dist/, which would race with other tests that pack.
 */
export function createConsumerApp(html: string): ConsumerApp {
	const root = realpathSync(mkdtempSync(join(tmpdir(), "ds-consumer-")));
	const source = join(root, "source");
	const app = join(root, "app");
	const pkg = join(app, "node_modules/@kornorg/design-system");
	const nodeModules = join(REPO, "node_modules");

	mkdirSync(source);
	for (const entry of readdirSync(REPO)) {
		if (!NOT_COPIED.has(entry)) cpSync(join(REPO, entry), join(source, entry), { recursive: true });
	}
	symlinkSync(nodeModules, join(source, "node_modules"));
	execFileSync("npm", ["pack", "--pack-destination", root], {
		cwd: source,
		stdio: "pipe",
		// The copy has no install of its own for pnpm to verify.
		env: { ...process.env, pnpm_config_verify_deps_before_run: "false" },
	});
	const tarball = readdirSync(root).find((file) => file.endsWith(".tgz"));
	if (!tarball) throw new Error("npm pack wrote no tarball");

	mkdirSync(pkg, { recursive: true });
	execFileSync("tar", ["-xzf", join(root, tarball), "-C", pkg, "--strip-components=1"]);
	for (const entry of readdirSync(nodeModules)) {
		if (entry.startsWith(".")) continue;
		symlinkSync(join(nodeModules, entry), join(app, "node_modules", entry));
	}
	writeFileSync(join(app, "package.json"), '{ "type": "module" }');
	writeFileSync(join(app, "index.html"), html);

	return {
		dir: app,
		packedFiles: readdirSync(pkg, { recursive: true, encoding: "utf8" }),
		compile(css) {
			writeFileSync(join(app, "app.css"), css);
			// Not minified: minifying merges duplicate rules and would hide a second build.
			execFileSync(join(nodeModules, ".bin/tailwindcss"), ["-i", "app.css", "-o", "app.out.css"], {
				cwd: app,
				stdio: "pipe",
			});
			return readFileSync(join(app, "app.out.css"), "utf8");
		},
		remove: () => rmSync(root, { recursive: true, force: true }),
	};
}

/** What the README tells an app with its own Tailwind build to write. */
export const ONE_BUILD_CSS = `@import "tailwindcss";
@import "@kornorg/design-system/tailwind.css";
@import "@kornorg/design-system/themes/cobalt.vars.css";
`;
