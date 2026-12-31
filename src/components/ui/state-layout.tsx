// Internal: the centred layout shared by EmptyState and ErrorState. Not exported from the barrel.
import type * as React from "react";
import { cn } from "@/lib/utils";

export interface StateProps extends Omit<React.ComponentProps<"div">, "title"> {
	title: React.ReactNode;
	description?: React.ReactNode;
	/** Decorative icon above the title; hidden from assistive technology. */
	icon?: React.ReactNode;
	/** The title's heading level, to keep the page outline correct. Default 2. */
	headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
}

export function StateLayout({
	title,
	description,
	icon,
	headingLevel = 2,
	iconClassName,
	className,
	children,
	...props
}: StateProps & { iconClassName: string }) {
	const Heading = `h${headingLevel}` as const;
	return (
		<div
			className={cn("flex w-full flex-col items-center gap-2 px-6 py-10 text-center", className)}
			{...props}
		>
			{icon != null && (
				<div aria-hidden="true" className={cn("mb-2 [&>svg]:size-8", iconClassName)}>
					{icon}
				</div>
			)}
			<Heading className="text-base font-semibold text-foreground">{title}</Heading>
			{description != null && (
				<p className="max-w-sm text-sm text-muted-foreground">{description}</p>
			)}
			{children != null && (
				<div className="mt-2 flex flex-wrap items-center justify-center gap-2">{children}</div>
			)}
		</div>
	);
}
