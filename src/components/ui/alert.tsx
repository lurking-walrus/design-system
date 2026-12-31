import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const alertVariants = cva(
	"relative w-full rounded-lg border px-4 py-3 text-sm [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:size-4 [&>svg~*]:pl-7",
	{
		variants: {
			variant: {
				default: "bg-card text-card-foreground",
				destructive:
					"border-destructive/50 text-foreground [&>svg]:text-destructive bg-destructive/5",
				success: "border-success/50 text-foreground [&>svg]:text-success bg-success/5",
				warning: "border-warning/60 text-foreground [&>svg]:text-warning bg-warning/5",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	},
);

export interface AlertProps
	extends React.HTMLAttributes<HTMLDivElement>,
		VariantProps<typeof alertVariants> {}

/**
 * `destructive` is `role="alert"`, which interrupts a screen reader; the other variants are
 * `role="status"`, which waits. Pass `role` to choose another.
 */
export function Alert({ className, variant, ...props }: AlertProps) {
	return (
		<div
			role={variant === "destructive" ? "alert" : "status"}
			className={cn(alertVariants({ variant }), className)}
			{...props}
		/>
	);
}

export interface AlertTitleProps extends React.ComponentProps<"h5"> {
	/** The element, to keep the page outline correct. Default `h5`. */
	as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
}

export function AlertTitle({ className, as: Heading = "h5", ...props }: AlertTitleProps) {
	return (
		<Heading className={cn("mb-1 font-medium leading-none tracking-tight", className)} {...props} />
	);
}

export function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
	return <div className={cn("text-sm [&_p]:leading-relaxed opacity-90", className)} {...props} />;
}

export { alertVariants };
