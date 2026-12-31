"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { Toast as ToastPrimitive } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import {
	getServerToasts,
	getToasts,
	subscribe,
	type ToastItem,
	type ToastVariant,
	toast,
} from "./toast-store";

export { type ToastAction, type ToastOptions, type ToastVariant, toast } from "./toast-store";

/** More than this wait their turn, oldest first. */
const MAX_VISIBLE = 3;

// The colour is on the border and the icon. The icon's shape and the words carry
// the meaning, and the text stays `text-foreground`.
const variants: Record<ToastVariant, { icon: typeof Info; border: string; color: string }> = {
	default: { icon: Info, border: "border-border", color: "text-muted-foreground" },
	success: { icon: CircleCheck, border: "border-success", color: "text-success" },
	error: { icon: CircleAlert, border: "border-destructive", color: "text-destructive" },
	warning: { icon: TriangleAlert, border: "border-warning", color: "text-warning" },
};

function ToastCard({ item, closeLabel }: { item: ToastItem; closeLabel: string }) {
	const { icon: Icon, border, color } = variants[item.variant];
	return (
		<ToastPrimitive.Root
			// `foreground` is announced assertively, `background` politely.
			type={item.variant === "error" ? "foreground" : "background"}
			duration={item.duration}
			onOpenChange={(open) => {
				if (!open) toast.dismiss(item.id);
			}}
			data-variant={item.variant}
			// Keeps it clickable beside an open dialog or sheet. Inline, because Radix sets
			// `pointer-events` inline on a layer that opened before the dialog.
			style={{ pointerEvents: "auto" }}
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
				{item.description != null && (
					<ToastPrimitive.Description className="opacity-90">
						{item.description}
					</ToastPrimitive.Description>
				)}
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
}

/**
 * Where `toast()` messages show. Mount it once, near the root of the app.
 *
 * Bottom right, or full width at the bottom below 768px, with at most three at a
 * time. F8 moves the focus to them and Escape closes one. Timers stop while the
 * pointer or the focus is on them, or the window is in the background.
 */
export function Toaster({ label = "Notifications", closeLabel = "Close" }: ToasterProps) {
	const items = React.useSyncExternalStore(subscribe, getToasts, getServerToasts);
	const viewport = React.useRef<HTMLOListElement>(null);
	const isEmpty = items.length === 0;

	// Radix stays paused if the last toast is closed under the pointer or the focus:
	// it drops the listeners that would resume it, and later toasts never time out.
	// This runs before it drops them, and the event reads as "focus left the region".
	React.useLayoutEffect(() => {
		if (isEmpty) viewport.current?.parentElement?.dispatchEvent(new FocusEvent("focusout"));
	}, [isEmpty]);

	return (
		<ToastPrimitive.Provider>
			{items.slice(0, MAX_VISIBLE).map((item) => (
				<ToastCard key={item.id} item={item} closeLabel={closeLabel} />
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
