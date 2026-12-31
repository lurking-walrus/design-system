/**
 * The script that applies the stored theme before first paint.
 *
 * Plain values with no React and no client boundary, so server code (a layout, the code that builds a
 * Content-Security-Policy) and build configs can import the values themselves.
 * Published as `@kornorg/design-system/theme-script`.
 */

/** localStorage key shared by the script, <ThemeToggle /> and useTheme() unless overridden. */
export const THEME_STORAGE_KEY = "theme";

/**
 * `JSON.stringify` for a value spliced into an inline <script>. It leaves `<`
 * alone, so a value containing `</script>` would end the element early and the
 * rest would be parsed as HTML. `\u003c` is the same character to JavaScript.
 */
function toScriptLiteral(value: unknown): string {
	return JSON.stringify(value).replace(/</g, "\\u003c");
}

/** The script for a storage key. Run it in <head>, before anything paints. */
export function getThemeInitScript(storageKey: string = THEME_STORAGE_KEY): string {
	const key = toScriptLiteral(storageKey);
	return `(function(){try{var s=localStorage.getItem(${key});var d=s==="dark"||((s===null||s==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
}

/** The script for the default storage key. `theme-init.js` holds the same text. */
export const THEME_INIT_SCRIPT = getThemeInitScript();

/**
 * CSP source for THEME_INIT_SCRIPT: put it, in single quotes, in `script-src`.
 * A test keeps it equal to the SHA-256 of the script. It does not cover a script
 * made for another storage key.
 */
export const THEME_INIT_SCRIPT_HASH = "sha256-l6MBEOvQgtCftvTNGkOyJ1X05viyfxb4CkD61Z7RCIQ=";
