"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { Toast as ToastPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import {
	getServerToasts,
	getToasts,
	MAX_VISIBLE,
	subscribe,
	type ToastItem,
	type ToastVariant,
	toast,
} from "./toast-store";

export { type ToastAction, type ToastOptions, type ToastVariant, toast } from "./toast-store";

// The colour is on the border and the icon. The icon's shape and the words carry
// the meaning, and the text stays `text-foreground`.
const variants: Record<ToastVariant, { icon: typeof Info; border: string; color: string }> = {
	default: { icon: Info, border: "border-border", color: "text-muted-foreground" },
	success: { icon: CircleCheck, border: "border-success", color: "text-success" },
	error: { icon: CircleAlert, border: "border-destructive", color: "text-destructive" },
	warning: { icon: TriangleAlert, border: "border-warning", color: "text-warning" },
};

/** True from mount until the window has focus, so nobody misses a toast while away. */
function useStartedInBackground() {
	const [away, setAway] = React.useState(() => !document.hasFocus());
	React.useEffect(() => {
		if (!away) return;
		const back = () => setAway(false);
		window.addEventListener("focus", back, { once: true });
		return () => window.removeEventListener("focus", back);
	}, [away]);
	return away;
}

interface ToastCardProps {
	item: ToastItem;
	closeLabel: string;
	onClosed: () => void;
}

function ToastCard({ item, closeLabel, onClosed }: ToastCardProps) {
	const { icon: Icon, border, color } = variants[item.variant];
	const away = useStartedInBackground();
	return (
		<ToastPrimitive.Root
			// `foreground` is announced assertively, `background` politely.
			type={item.variant === "error" ? "foreground" : "background"}
			duration={away ? Number.POSITIVE_INFINITY : item.duration}
			onOpenChange={(open) => {
				if (open) return;
				onClosed();
				toast.dismiss(item.id);
			}}
			data-variant={item.variant}
			// Keeps it clickable beside an open dialog or sheet. Inline, because Radix sets
			// `pointer-events` inline on a layer that opened before the dialog. `pan-y` lets a
			// finger scroll a tall stack; a swipe sideways still dismisses.
			style={{ pointerEvents: "auto", touchAction: "pan-y" }}
			className={cn(
				"relative flex shrink-0 items-start gap-3 rounded-lg border bg-card py-3 pl-4 pr-1.5 text-sm text-foreground shadow-lg",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
				"data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)",
				"motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:slide-in-from-bottom-4",
				border,
			)}
		>
			<Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", color)} />
			<div className="flex min-w-0 flex-1 flex-col items-start gap-1 break-words">
				<ToastPrimitive.Title className="font-medium">{item.title}</ToastPrimitive.Title>
				{/* The spaces keep the parts apart in the announcement. Flex layout hides them. */}{" "}
				{item.description != null && (
					<ToastPrimitive.Description className="opacity-90">
						{item.description}
					</ToastPrimitive.Description>
				)}{" "}
				{item.action && (
					<ToastPrimitive.Action asChild altText={item.action.label}>
						<Button
							variant="outline"
							size="sm"
							className="mt-1 h-11 md:pointer-fine:h-8"
							onClick={item.action.onClick}
						>
							{item.action.label}
						</Button>
					</ToastPrimitive.Action>
				)}
			</div>
			<ToastPrimitive.Close
				aria-label={closeLabel}
				className={cn(
					"-my-2.5 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground",
					"md:pointer-fine:-my-1.5 md:pointer-fine:size-8",
					"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
				)}
			>
				<X aria-hidden className="size-4" />
			</ToastPrimitive.Close>
		</ToastPrimitive.Root>
	);
}

export interface ToasterProps {
	/** Names the region that holds the toasts. The hotkey is added. Default "Notifications". */
	label?: string;
	/** Names each close button. Default "Close". */
	closeLabel?: string;
	/** Said by screen readers before each message. Not empty. Default "Notification". */
	announcementLabel?: string;
}

/**
 * Where `toast()` messages show. Mount it once, near the root of the app.
 *
 * Bottom right, or full width at the bottom below 768px, with at most three at a
 * time, plus any errors. F8 moves the focus to them and Escape closes one. Timers
 * stop while the pointer or the focus is on them, or the window is in the background.
 */
export function Toaster({
	label = "Notifications",
	closeLabel = "Close",
	announcementLabel = "Notification",
}: ToasterProps) {
	const items = React.useSyncExternalStore(subscribe, getToasts, getServerToasts);
	const viewport = React.useRef<HTMLOListElement>(null);
	const isEmpty = items.length === 0;

	// Where the focus was before it came to the toasts.
	const returnTo = React.useRef<HTMLElement | null>(null);

	// Radix orders Tab newest first. These keep it in the order on screen, oldest first,
	// and remember where the focus came from.
	React.useEffect(() => {
		const list = viewport.current;
		const region = list?.parentElement;
		if (!list || !region) return;
		const stops = () => [
			...list.querySelectorAll<HTMLElement>("li[data-variant], li[data-variant] button"),
		];
		const onFocusIn = (event: FocusEvent) => {
			const from = event.relatedTarget as HTMLElement | null;
			if (from && region.contains(from)) return;
			returnTo.current = from;
			// Tabbing in lands on a hidden Radix element at either end. Stop Radix there.
			const target = event.target as Node;
			if (target === region || list.contains(target)) return;
			event.stopPropagation();
			stops()
				.at(target === region.firstElementChild ? 0 : -1)
				?.focus();
		};
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
			const all = stops();
			const index = all.indexOf(document.activeElement as HTMLElement);
			const next = event.shiftKey ? all[index - 1] : all[index + 1];
			event.stopPropagation();
			if (next) {
				event.preventDefault();
				next.focus();
			} else {
				// Leave the region: the browser moves on from its hidden end.
				const end = event.shiftKey ? region.firstElementChild : region.lastElementChild;
				(end as HTMLElement | null)?.focus();
			}
		};
		region.addEventListener("focusin", onFocusIn);
		region.addEventListener("keydown", onKeyDown, true);
		return () => {
			region.removeEventListener("focusin", onFocusIn);
			region.removeEventListener("keydown", onKeyDown, true);
		};
	}, []);

	// Radix moves the focus to the list when the focused toast closes. Send it back.
	const restoreFocus = () => {
		if (document.activeElement !== viewport.current) return;
		if (returnTo.current?.isConnected) returnTo.current.focus({ preventScroll: true });
		else viewport.current?.blur();
	};

	// Radix stays paused if the last toast is closed under the pointer or the focus:
	// it drops the listeners that would resume it, and later toasts never time out.
	// This runs before it drops them, and the event reads as "focus left the region".
	// On a Radix upgrade, re-check that its resume still listens for `focusout` on the region.
	React.useLayoutEffect(() => {
		if (isEmpty) viewport.current?.parentElement?.dispatchEvent(new FocusEvent("focusout"));
	}, [isEmpty]);

	return (
		<ToastPrimitive.Provider label={announcementLabel}>
			{items
				.filter((item, index) => index < MAX_VISIBLE || item.variant === "error")
				.map((item) => (
					<ToastCard key={item.id} item={item} closeLabel={closeLabel} onClosed={restoreFocus} />
				))}
			<ToastPrimitive.Viewport
				ref={viewport}
				label={`${label} ({hotkey})`}
				className={cn(
					// Above sheets and dialogs, and never tall enough to reach the top bar.
					"fixed inset-x-0 bottom-0 z-[100] flex list-none flex-col gap-2 overflow-y-auto p-4",
					"max-h-[calc(100dvh-var(--header-height,3.5rem)-env(safe-area-inset-top))]",
					"pb-[calc(1rem+env(safe-area-inset-bottom))]",
					"md:left-auto md:w-[26rem]",
					"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
				)}
			/>
		</ToastPrimitive.Provider>
	);
}
