import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A placeholder block for content that is loading. Size it with `className`.
 *
 * Skeletons are hidden from assistive technology, so mark the region that is
 * loading with `aria-busy`, and remove it when the content arrives:
 *
 * ```tsx
 * <section aria-busy={isLoading}>
 *   {isLoading ? <Skeleton className="h-4 w-48" /> : <p>{name}</p>}
 * </section>
 * ```
 */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			{...props}
			aria-hidden="true"
			className={cn("animate-pulse rounded-md bg-muted motion-reduce:animate-none", className)}
		/>
	);
}
