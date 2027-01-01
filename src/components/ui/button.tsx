"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";

const buttonVariants = cva(
	"inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
	{
		variants: {
			variant: {
				primary: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
				secondary: "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
				destructive: "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90",
				outline:
					"border border-input bg-background shadow-xs hover:bg-accent hover:text-accent-foreground",
				ghost: "hover:bg-accent hover:text-accent-foreground",
				link: "text-primary-text underline-offset-4 hover:underline",
			},
			size: {
				sm: "h-8 px-3 text-xs",
				md: "h-9 px-4",
				lg: "h-10 px-6 text-base",
				icon: "size-9",
			},
		},
		defaultVariants: {
			variant: "primary",
			size: "md",
		},
	},
);

export interface ButtonProps
	extends React.ButtonHTMLAttributes<HTMLButtonElement>,
		VariantProps<typeof buttonVariants> {
	/** Render as the child element (e.g. an `<a>`) instead of a `<button>`. */
	asChild?: boolean;
	/**
	 * Show a spinner, set `aria-busy` and block activation. The label stays in
	 * place, hidden under the spinner, so the button keeps its width and name.
	 */
	loading?: boolean;
	/** Text to show beside the spinner instead of the label while loading. */
	loadingText?: React.ReactNode;
}

function loadingContent(label: React.ReactNode, loadingText: React.ReactNode) {
	const spinner = <Spinner decorative size="sm" />;
	if (loadingText != null) {
		return (
			<>
				{spinner}
				{loadingText}
			</>
		);
	}
	return (
		<>
			{/* Transparent, not `invisible`: the label must stay the accessible name. */}
			<span className="inline-flex items-center justify-center [gap:inherit] opacity-0">
				{label}
			</span>
			<span className="absolute inset-0 flex items-center justify-center">{spinner}</span>
		</>
	);
}

function blockActivation(event: React.MouseEvent) {
	event.preventDefault();
	event.stopPropagation();
}

export function Button({
	className,
	variant,
	size,
	asChild = false,
	loading = false,
	loadingText,
	disabled,
	children,
	...props
}: ButtonProps) {
	const Comp = asChild ? Slot.Root : "button";
	const classes = buttonVariants({ variant, size, className });

	if (!loading) {
		return (
			<Comp className={cn(classes)} disabled={disabled} {...props}>
				{children}
			</Comp>
		);
	}

	if (!asChild) {
		return (
			<button className={cn("relative", classes)} {...props} disabled aria-busy="true">
				{loadingContent(children, loadingText)}
			</button>
		);
	}

	// A link cannot be `disabled`, so mark it and swallow its clicks instead.
	const child = React.Children.only(children) as React.ReactElement<React.PropsWithChildren>;
	return (
		<Slot.Root
			className={cn("relative", classes, "pointer-events-none opacity-50")}
			{...props}
			aria-busy="true"
			aria-disabled="true"
			onClickCapture={blockActivation}
		>
			{React.cloneElement(child, undefined, loadingContent(child.props.children, loadingText))}
		</Slot.Root>
	);
}

export { buttonVariants };
