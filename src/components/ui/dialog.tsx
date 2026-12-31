"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type * as React from "react";
import {
	dialogContentClasses,
	dialogDescriptionClasses,
	dialogFooterClasses,
	dialogHeaderClasses,
	dialogOverlayClasses,
	dialogTitleClasses,
} from "@/lib/dialog-classes";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
	className,
	children,
	onScroll,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
	return (
		<DialogPrimitive.Portal>
			<DialogPrimitive.Overlay className={dialogOverlayClasses} />
			<DialogPrimitive.Content
				className={cn(dialogContentClasses, className)}
				onScroll={(event) => {
					// The close button is absolute, so it would scroll away with the content.
					const panel = event.currentTarget;
					panel.style.setProperty("--dialog-scroll", `${panel.scrollTop}px`);
					panel.toggleAttribute("data-scrolled", panel.scrollTop > 0);
					onScroll?.(event);
				}}
				{...props}
			>
				{children}
				{/* The box is the hit area: 44px, or 24px with a fine pointer from 768px. The
				    icon sits in its middle, 24px from the panel's top and right edges. */}
				<DialogPrimitive.Close
					className={cn(
						"absolute right-0.5 top-0.5 inline-flex size-11 translate-y-(--dialog-scroll,0px) items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground",
						"md:pointer-fine:right-3 md:pointer-fine:top-3 md:pointer-fine:size-6",
						"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
					)}
				>
					{/* Backed once scrolled, so text passing under the icon does not run into it. */}
					<span className="rounded-sm in-data-scrolled:bg-card">
						<X className="size-4" />
					</span>
					<span className="sr-only">Close</span>
				</DialogPrimitive.Close>
			</DialogPrimitive.Content>
		</DialogPrimitive.Portal>
	);
}

export function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn(dialogHeaderClasses, className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn(dialogFooterClasses, className)} {...props} />;
}

export function DialogTitle({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
	return <DialogPrimitive.Title className={cn(dialogTitleClasses, className)} {...props} />;
}

export function DialogDescription({
	className,
	...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
	return (
		<DialogPrimitive.Description className={cn(dialogDescriptionClasses, className)} {...props} />
	);
}
