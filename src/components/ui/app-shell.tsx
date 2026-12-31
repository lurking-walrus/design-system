"use client";

import { Menu } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "./sheet";

/** Tailwind's `md`, where the sidebar column replaces the menu button. */
const DESKTOP_QUERY = "(min-width: 48rem)";

export interface AppShellProps extends React.ComponentProps<"div"> {
	/** A `Sidebar`: a fixed column on wide screens, a sheet behind a menu button below 768px. */
	sidebar?: React.ReactNode;
	/** Contents of the top bar. Without it, the bar only shows below 768px, for the menu button. */
	header?: React.ReactNode;
	/** Props for the `<header>`, for example a `className` or `style`. */
	headerProps?: React.ComponentProps<"header">;
	/** Props for the `<main>`, for example a `className` that changes its padding. */
	mainProps?: Omit<React.ComponentProps<"main">, "id" | "tabIndex" | "children">;
	/** Names the menu button and the sheet it opens. Default "Menu". */
	menuLabel?: string;
	/** Default "Skip to content". */
	skipLinkLabel?: string;
}

// Moves the focus itself: following `#main` would change the route in an app
// that uses a hash router.
function skipToMain(event: React.MouseEvent) {
	const main = document.getElementById("main");
	if (!main) return;
	event.preventDefault();
	main.focus();
}

/** The page frame: skip link, optional sidebar, optional top bar, and `<main id="main">`. */
export function AppShell({
	sidebar,
	header,
	headerProps,
	mainProps,
	menuLabel = "Menu",
	skipLinkLabel = "Skip to content",
	className,
	children,
	...props
}: AppShellProps) {
	const [menuOpen, setMenuOpen] = React.useState(false);
	const hasSidebar = sidebar != null;

	// The menu button is gone at this width, and the column shows the same links.
	React.useEffect(() => {
		const desktop = window.matchMedia(DESKTOP_QUERY);
		const closeOnDesktop = () => {
			if (desktop.matches) setMenuOpen(false);
		};
		desktop.addEventListener("change", closeOnDesktop);
		return () => desktop.removeEventListener("change", closeOnDesktop);
	}, []);

	// Any link closes the sheet. Not conditional on `defaultPrevented`, which
	// routers set; a modified click opens a new tab and leaves this page as it is.
	function closeOnNavigate(event: React.MouseEvent) {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
		if ((event.target as Element).closest('a[href], [data-slot="nav-item"]')) setMenuOpen(false);
	}

	return (
		<div
			className={cn("flex min-h-dvh w-full bg-background text-foreground", className)}
			{...props}
		>
			{/* biome-ignore lint/a11y/useValidAnchor: a skip link is a real in-page link */}
			<a
				href="#main"
				onClick={skipToMain}
				className="fixed left-4 top-2 z-50 -translate-y-[200%] rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground shadow-md focus:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			>
				{skipLinkLabel}
			</a>
			{hasSidebar && (
				<aside className="sticky top-0 hidden h-dvh w-[var(--sidebar-width,16rem)] shrink-0 border-r border-border md:flex">
					{sidebar}
				</aside>
			)}
			<div className="flex min-w-0 flex-1 flex-col">
				{(hasSidebar || header != null) && (
					<header
						{...headerProps}
						className={cn(
							"sticky top-0 z-40 flex h-[var(--header-height,3.5rem)] shrink-0 items-center gap-2 border-b border-border bg-background px-4 md:px-8",
							header == null && "md:hidden",
							headerProps?.className,
						)}
					>
						{hasSidebar && (
							<Sheet open={menuOpen} onOpenChange={setMenuOpen}>
								<SheetTrigger asChild>
									<Button
										variant="ghost"
										size="icon"
										aria-label={menuLabel}
										className="-ml-3 size-11 shrink-0 md:hidden"
									>
										<Menu />
									</Button>
								</SheetTrigger>
								<SheetContent
									side="left"
									aria-describedby={undefined}
									onClick={closeOnNavigate}
									className="w-[var(--sidebar-width,16rem)] max-w-[85vw] gap-0 overflow-hidden p-0"
								>
									<SheetHeader className="h-[var(--header-height,3.5rem)] shrink-0 justify-center border-b border-border pl-6 pr-14">
										<SheetTitle className="text-base">{menuLabel}</SheetTitle>
									</SheetHeader>
									{sidebar}
								</SheetContent>
							</Sheet>
						)}
						{header != null && (
							<div className="flex min-w-0 flex-1 items-center gap-2">{header}</div>
						)}
					</header>
				)}
				<main
					{...mainProps}
					id="main"
					tabIndex={-1}
					className={cn(
						"flex-1 scroll-mt-[var(--header-height,3.5rem)] space-y-8 px-4 py-6 focus:outline-none md:px-8",
						mainProps?.className,
					)}
				>
					{children}
				</main>
			</div>
		</div>
	);
}
