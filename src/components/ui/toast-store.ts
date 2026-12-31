import type * as React from "react";

/** The queue behind `toast()`. It lives outside React so any code can add to it. */

export type ToastVariant = "default" | "success" | "error" | "warning";

export interface ToastAction {
	label: string;
	onClick: () => void;
}

export interface ToastOptions {
	description?: React.ReactNode;
	/** One button, such as "Undo". The toast closes when it is used. */
	action?: ToastAction;
	/**
	 * Milliseconds on screen. Default 5000, warning 8000. An error, or a toast with an
	 * action, defaults to 10000 and never goes lower. `Infinity` keeps it until closed.
	 */
	duration?: number;
}

export interface ToastItem extends ToastOptions {
	id: string;
	title: React.ReactNode;
	variant: ToastVariant;
	duration: number;
}

/** How many show at once. More wait their turn. */
export const MAX_VISIBLE = 3;

/** How many may show when the extra ones are errors, which don't wait behind others. */
export const MAX_WITH_ERRORS = 5;

/** The shortest time for a toast that has to be read or acted on. */
const MIN_IMPORTANT_DURATION = 10_000;

const DURATIONS: Record<ToastVariant, number> = {
	default: 5000,
	success: 5000,
	warning: 8000,
	error: MIN_IMPORTANT_DURATION,
};

const empty: readonly ToastItem[] = [];
let items = empty;
let count = 0;
const listeners = new Set<() => void>();

function set(next: readonly ToastItem[]) {
	items = next;
	for (const listener of listeners) listener();
}

export function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export const getToasts = () => items;
export const getServerToasts = () => empty;

function add(variant: ToastVariant, title: React.ReactNode, options: ToastOptions = {}): string {
	count += 1;
	const id = `toast-${count}`;
	// Module state on a server would be shared between requests.
	if (typeof window === "undefined") return id;
	let duration = options.duration ?? DURATIONS[variant];
	if (variant === "error" || options.action) {
		duration = Math.max(duration, MIN_IMPORTANT_DURATION);
	}
	// An error goes ahead of what is waiting, behind earlier errors.
	let at = items.length;
	if (variant === "error") {
		at = Math.min(at, MAX_VISIBLE);
		while (items[at]?.variant === "error") at += 1;
	}
	const item = { ...options, id, title, variant, duration };
	set([...items.slice(0, at), item, ...items.slice(at)]);
	return id;
}

type Show = (title: React.ReactNode, options?: ToastOptions) => string;

const show =
	(variant: ToastVariant): Show =>
	(title, options) =>
		add(variant, title, options);

/**
 * Show a message in the `Toaster`. Returns an id for `toast.dismiss(id)`; without
 * an id, `dismiss` removes every toast. Call it in the browser only.
 */
export const toast = Object.assign(show("default"), {
	success: show("success"),
	error: show("error"),
	warning: show("warning"),
	dismiss(id?: string) {
		set(id === undefined ? empty : items.filter((item) => item.id !== id));
	},
});
