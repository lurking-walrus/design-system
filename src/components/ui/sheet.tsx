"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { Dialog as SheetPrimitive } from "radix-ui";
import type * as React from "react";
import {
	dialogDescriptionClasses,
	dialogOverlayClasses,
	dialogTitleClasses,
} from "@/lib/dialog-classes";
import { cn } from "@/lib/utils";

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;

// The slide is `motion-safe`: with reduced motion the panel appears in place.
const sheetVariants = cva(
	cn(
		"fixed z-50 flex flex-col gap-4 overflow-y-auto border-border bg-card p-6 text-card-foreground shadow-lg",
		"motion-safe:duration-200 motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out",
	),
	{
		variants: {
			side: {
				left: "inset-y-0 left-0 w-3/4 max-w-sm border-r data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left",
				right:
					"inset-y-0 right-0 w-3/4 max-w-sm border-l data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right",
				bottom:
					"inset-x-0 bottom-0 max-h-[85dvh] rounded-t-xl border-t data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom",
			},
		},
		defaultVariants: {
			side: "right",
		},
	},
);

export interface SheetContentProps
	extends React.ComponentProps<typeof SheetPrimitive.Content>,
		VariantProps<typeof sheetVariants> {}

/** The panel. Give it a `SheetTitle`: that is its accessible name. */
export function SheetContent({ side, className, children, ...props }: SheetContentProps) {
	return (
		<SheetPrimitive.Portal>
			<SheetPrimitive.Overlay className={dialogOverlayClasses} />
			<SheetPrimitive.Content className={cn(sheetVariants({ side }), className)} {...props}>
				{/* Before the children, so tab and reading order match what is seen. It is
				    also the first control, so it takes the focus on open. */}
				<SheetPrimitive.Close
					className={cn(
						"absolute right-1.5 top-1.5 z-10 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground",
						"md:pointer-fine:right-4 md:pointer-fine:top-3.5 md:pointer-fine:size-9",
						"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
					)}
				>
					<X className="size-4" />
					<span className="sr-only">Close</span>
				</SheetPrimitive.Close>
				{children}
			</SheetPrimitive.Content>
		</SheetPrimitive.Portal>
	);
}

export function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn("flex flex-col gap-1.5 pr-8", className)} {...props} />;
}

export function SheetTitle({
	className,
	...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
	return <SheetPrimitive.Title className={cn(dialogTitleClasses, className)} {...props} />;
}

export function SheetDescription({
	className,
	...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
	return (
		<SheetPrimitive.Description className={cn(dialogDescriptionClasses, className)} {...props} />
	);
}
