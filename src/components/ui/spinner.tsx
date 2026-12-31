import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const spinnerVariants = cva("inline-flex shrink-0", {
	variants: {
		size: {
			sm: "size-4",
			md: "size-6",
			lg: "size-8",
		},
	},
	defaultVariants: {
		size: "md",
	},
});

export interface SpinnerProps
	extends React.HTMLAttributes<HTMLSpanElement>,
		VariantProps<typeof spinnerVariants> {
	/** Visually hidden text that names the loading state. Default "Loading". */
	label?: string;
	/** Hide from assistive technology, for use where the state is already announced. */
	decorative?: boolean;
}

/** A loading indicator in the current text colour. It holds still under reduced motion. */
export function Spinner({
	className,
	size,
	label = "Loading",
	decorative = false,
	...props
}: SpinnerProps) {
	return (
		<span
			{...(decorative ? { "aria-hidden": true } : { role: "status" })}
			className={cn(spinnerVariants({ size }), className)}
			{...props}
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 24 24"
				fill="none"
				className="size-full animate-spin motion-reduce:animate-none"
			>
				<circle
					cx="12"
					cy="12"
					r="9"
					stroke="currentColor"
					strokeWidth="3"
					className="opacity-25"
				/>
				<path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
			</svg>
			{!decorative && <span className="sr-only">{label}</span>}
		</span>
	);
}

export { spinnerVariants };
