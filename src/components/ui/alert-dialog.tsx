"use client";

import { AlertDialog as AlertDialogPrimitive } from "radix-ui";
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
import { Button, type ButtonProps } from "./button";

export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

export function AlertDialogContent({
	className,
	...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content>) {
	return (
		<AlertDialogPrimitive.Portal>
			<AlertDialogPrimitive.Overlay className={dialogOverlayClasses} />
			<AlertDialogPrimitive.Content className={cn(dialogContentClasses, className)} {...props} />
		</AlertDialogPrimitive.Portal>
	);
}

export function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn(dialogHeaderClasses, className)} {...props} />;
}

export function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn(dialogFooterClasses, className)} {...props} />;
}

export function AlertDialogTitle({
	className,
	...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
	return <AlertDialogPrimitive.Title className={cn(dialogTitleClasses, className)} {...props} />;
}

export function AlertDialogDescription({
	className,
	...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
	return (
		<AlertDialogPrimitive.Description
			className={cn(dialogDescriptionClasses, className)}
			{...props}
		/>
	);
}

/**
 * A Button that runs the action and closes the dialog. Call `event.preventDefault()`
 * in `onClick` to keep it open.
 */
export function AlertDialogAction(props: ButtonProps) {
	return (
		<AlertDialogPrimitive.Action asChild>
			<Button {...props} />
		</AlertDialogPrimitive.Action>
	);
}

/** A Button that closes the dialog. It has the focus when the dialog opens. */
export function AlertDialogCancel({ variant = "outline", ...props }: ButtonProps) {
	return (
		<AlertDialogPrimitive.Cancel asChild>
			<Button variant={variant} {...props} />
		</AlertDialogPrimitive.Cancel>
	);
}
