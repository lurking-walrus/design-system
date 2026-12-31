"use client";

import { cva } from "class-variance-authority";
import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

/** The column that goes in AppShell's `sidebar` slot. It fills the space it is given. */
export function Sidebar({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			className={cn("flex min-h-0 w-full flex-1 flex-col bg-card text-card-foreground", className)}
			{...props}
		/>
	);
}

/**
 * An empty strip for the top of a Sidebar, where a desktop app's window controls
 * sit. The app makes it draggable, with `className` or `style`.
 */
export function SidebarStrip({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn("h-9 shrink-0", className)} {...props} />;
}

/** Stays at the top while the links scroll: a product name or an account switcher. */
export function SidebarHeader({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn("flex shrink-0 flex-col gap-2 p-3", className)} {...props} />;
}

/**
 * The `nav` landmark, named "Main" unless given an `aria-label`. Holds the links and scrolls.
 * On mount, which in AppShell's sheet is each time it opens, it scrolls to the current page.
 */
export function SidebarContent({ className, ref, ...props }: React.ComponentProps<"nav">) {
	const navRef = React.useRef<HTMLElement>(null);
	React.useImperativeHandle(ref, () => navRef.current as HTMLElement, []);

	React.useEffect(() => {
		const nav = navRef.current;
		if (!nav) return;
		// scrollIntoView also scrolls the page, unless all of the nav is in the window.
		const { top, bottom } = nav.getBoundingClientRect();
		if (top < 0 || bottom > window.innerHeight) return;
		nav.querySelector('[aria-current="page"]')?.scrollIntoView?.({ block: "nearest" });
	}, []);

	return (
		<nav
			ref={navRef}
			aria-label="Main"
			className={cn("flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3", className)}
			{...props}
		/>
	);
}

/** Stays at the bottom while the links scroll. */
export function SidebarFooter({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			className={cn("flex shrink-0 flex-col gap-2 border-t border-border p-3", className)}
			{...props}
		/>
	);
}

export interface NavGroupProps extends React.ComponentProps<"div"> {
	/** Visible heading, which also names the group for assistive technology. */
	label: React.ReactNode;
}

export function NavGroup({ label, className, children, ...props }: NavGroupProps) {
	const labelId = React.useId();
	return (
		// biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls, not links
		<div
			role="group"
			aria-labelledby={labelId}
			className={cn("flex flex-col gap-1 not-first:mt-4", className)}
			{...props}
		>
			<div id={labelId} className="px-3 py-1 text-xs font-medium text-muted-foreground">
				{label}
			</div>
			{children}
		</div>
	);
}

const navItemVariants = cva(
	cn(
		"flex min-h-11 shrink-0 items-center gap-3 rounded-md px-3 py-1.5 text-sm transition-colors md:pointer-fine:min-h-9",
		"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
	),
	{
		variants: {
			active: {
				true: "bg-accent font-medium text-accent-foreground",
				false: "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground",
			},
		},
	},
);

export interface NavItemProps extends React.ComponentProps<"a"> {
	/** Render as the child element (a router's link) instead of an `<a>`. */
	asChild?: boolean;
	/** This is the current page: sets `aria-current="page"` and the active style. */
	active?: boolean;
	/** Decorative icon before the label; hidden from assistive technology. */
	icon?: React.ReactNode;
	/** After the label. Text and numbers get a pill; an element is shown as it is. */
	badge?: React.ReactNode;
	/** What the badge means, read instead of it: "3 pending" for a badge of 3. */
	badgeLabel?: string;
}

/** A navigation link, for a Sidebar or for a `nav` in the header. */
export function NavItem({
	asChild = false,
	active = false,
	icon,
	badge,
	badgeLabel,
	className,
	children,
	...props
}: NavItemProps) {
	const content = (label: React.ReactNode) => (
		<>
			{icon != null && (
				<span aria-hidden="true" className="shrink-0 [&>svg]:size-4">
					{icon}
				</span>
			)}
			<span className="min-w-0 flex-1 truncate">{label}</span>
			{badge != null && (
				<>
					{/* Keeps the label and the badge apart in the link's accessible name. */}{" "}
					<span aria-hidden={badgeLabel != null || undefined} className="shrink-0">
						{React.isValidElement(badge) ? (
							badge
						) : (
							<span className="inline-flex min-w-5 items-center justify-center rounded-full border border-border bg-background px-1.5 text-xs font-medium tabular-nums text-foreground">
								{badge}
							</span>
						)}
					</span>
					{badgeLabel != null && <span className="sr-only">{badgeLabel}</span>}
				</>
			)}
		</>
	);
	const shared = {
		"data-slot": "nav-item",
		"aria-current": active ? ("page" as const) : undefined,
		className: cn(navItemVariants({ active }), className),
		...props,
	};

	if (!asChild) return <a {...shared}>{content(children)}</a>;
	return (
		<Slot.Root {...shared}>
			<Slot.Slottable child={children}>{content}</Slot.Slottable>
		</Slot.Root>
	);
}
