"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import * as React from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { getThemeInitScript, THEME_STORAGE_KEY } from "@/lib/theme-script";
import { cn } from "@/lib/utils";

/**
 * Class-based light/dark switching for every feel in the system.
 *
 * Themes ship both a `:root` (light) and a `.dark` token set, so switching mode
 * is just toggling the `dark` class on <html> — no per-theme wiring. Render
 * <ThemeScript /> in the document head to apply the stored choice before first
 * paint (otherwise a light flash precedes a dark page), and <ThemeToggle />
 * wherever the control belongs. Dependency-free by design; if an app already
 * uses `next-themes`, prefer that and use only the token layer from here.
 */

export type ThemeMode = "light" | "dark" | "system";

export { THEME_STORAGE_KEY };

/** Tells the other useTheme() instances on the page about a choice made by one. */
const THEME_CHANGE_EVENT = "kornorg-theme-change";

interface ThemeChange {
	storageKey: string;
	mode: ThemeMode;
}

function prefersDark(): boolean {
	return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolveMode(mode: ThemeMode): "light" | "dark" {
	if (mode !== "system") return mode;
	return prefersDark() ? "dark" : "light";
}

function applyMode(mode: ThemeMode): void {
	document.documentElement.classList.toggle("dark", resolveMode(mode) === "dark");
}

function readMode(storageKey: string): ThemeMode {
	try {
		const stored = localStorage.getItem(storageKey);
		if (stored === "light" || stored === "dark" || stored === "system") return stored;
	} catch {
		// Storage can be unavailable (private mode, blocked cookies) — fall through.
	}
	return "system";
}

/**
 * Read and change the current mode. `resolvedTheme` is undefined until mounted,
 * because the concrete appearance is only knowable in the browser.
 */
export function useTheme(storageKey: string = THEME_STORAGE_KEY) {
	const [theme, setThemeState] = React.useState<ThemeMode>("system");
	const [mounted, setMounted] = React.useState(false);
	// resolvedTheme is read from matchMedia while rendering, so an OS change has to render again.
	const [, renderAgain] = React.useReducer((count: number) => count + 1, 0);

	React.useEffect(() => {
		setThemeState(readMode(storageKey));
		setMounted(true);
	}, [storageKey]);

	// While following the OS, keep up with it changing underneath us.
	React.useEffect(() => {
		if (theme !== "system") return;
		const mq = window.matchMedia("(prefers-color-scheme: dark)");
		const onChange = () => {
			applyMode("system");
			renderAgain();
		};
		mq.addEventListener("change", onChange);
		return () => mq.removeEventListener("change", onChange);
	}, [theme]);

	// Follow choices made elsewhere: by another instance here, or in another tab.
	React.useEffect(() => {
		const onLocalChange = (event: Event) => {
			const change = (event as CustomEvent<ThemeChange>).detail;
			if (change.storageKey === storageKey) setThemeState(change.mode);
		};
		const onStorage = (event: StorageEvent) => {
			// A null key means the other tab cleared all of storage.
			if (event.key !== storageKey && event.key !== null) return;
			const next = readMode(storageKey);
			setThemeState(next);
			applyMode(next);
		};
		window.addEventListener(THEME_CHANGE_EVENT, onLocalChange);
		window.addEventListener("storage", onStorage);
		return () => {
			window.removeEventListener(THEME_CHANGE_EVENT, onLocalChange);
			window.removeEventListener("storage", onStorage);
		};
	}, [storageKey]);

	const setTheme = React.useCallback(
		(next: ThemeMode) => {
			setThemeState(next);
			applyMode(next);
			try {
				localStorage.setItem(storageKey, next);
			} catch {
				// Non-persistent is still better than not switching at all.
			}
			window.dispatchEvent(
				new CustomEvent<ThemeChange>(THEME_CHANGE_EVENT, {
					detail: { storageKey, mode: next },
				}),
			);
		},
		[storageKey],
	);

	return {
		theme,
		resolvedTheme: mounted ? resolveMode(theme) : undefined,
		setTheme,
		mounted,
	};
}

export interface ThemeScriptProps {
	storageKey?: string;
	/** The request's CSP nonce, for a policy that allows inline scripts by nonce. */
	nonce?: string;
}

/**
 * Blocking inline script that sets the `dark` class before first paint. Render
 * it inside <head> (in Next's App Router: directly in the root layout's <head>),
 * and add `suppressHydrationWarning` to <html> since the class it writes is not
 * present in the server-rendered markup. React does not run it in an app that
 * renders only in the browser: use `@kornorg/design-system/theme-init.js` there.
 */
export function ThemeScript({ storageKey = THEME_STORAGE_KEY, nonce }: ThemeScriptProps) {
	return (
		<script
			nonce={nonce}
			suppressHydrationWarning
			// biome-ignore lint/security/noDangerouslySetInnerHtml: only interpolates an escaped literal
			dangerouslySetInnerHTML={{ __html: getThemeInitScript(storageKey) }}
		/>
	);
}

export interface ThemeToggleProps extends Omit<ButtonProps, "onClick" | "children"> {
	/** Cycle light → dark → system instead of a plain light/dark flip. */
	withSystem?: boolean;
	storageKey?: string;
}

/**
 * Icon button that switches mode. The sun/moon glyphs are chosen in CSS off the
 * `dark` class rather than from state, so the first paint is correct and there
 * is nothing for hydration to mismatch on.
 */
export function ThemeToggle({
	withSystem = false,
	storageKey,
	variant = "outline",
	size = "icon",
	className,
	...props
}: ThemeToggleProps) {
	const { theme, setTheme, mounted } = useTheme(storageKey);

	function handleClick() {
		if (!withSystem) {
			const isDark = document.documentElement.classList.contains("dark");
			setTheme(isDark ? "light" : "dark");
			return;
		}
		setTheme(theme === "light" ? "dark" : theme === "dark" ? "system" : "light");
	}

	const followingSystem = mounted && withSystem && theme === "system";

	return (
		<Button
			variant={variant}
			size={size}
			className={cn(className)}
			onClick={handleClick}
			aria-label="Toggle theme"
			title="Toggle theme"
			{...props}
		>
			{followingSystem ? (
				<Monitor aria-hidden="true" />
			) : (
				<>
					<Sun className="dark:hidden" aria-hidden="true" />
					<Moon className="hidden dark:block" aria-hidden="true" />
				</>
			)}
		</Button>
	);
}
