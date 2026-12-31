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
	...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
	return (
		<DialogPrimitive.Portal>
			<DialogPrimitive.Overlay className={dialogOverlayClasses} />
			<DialogPrimitive.Content className={cn(dialogContentClasses, className)} {...props}>
				{children}
				<DialogPrimitive.Close
					className={cn(
						"absolute right-4 top-4 rounded-sm opacity-70 transition-opacity hover:opacity-100",
						"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
					)}
				>
					<X className="size-4" />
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
