"use client";

import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

export function Checkbox({
	className,
	...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
	return (
		<CheckboxPrimitive.Root
			className={cn(
				"peer size-4 shrink-0 rounded-sm border border-input shadow-xs transition-colors",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
				"disabled:cursor-not-allowed disabled:opacity-50",
				"data-[state=checked]:border-primary-text data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
				"aria-[invalid=true]:border-destructive",
				// Checked, the primary fill would swallow a 1px border: 2px, and a gap inside it.
				"aria-[invalid=true]:data-[state=checked]:border-2 aria-[invalid=true]:data-[state=checked]:border-destructive",
				"aria-[invalid=true]:data-[state=checked]:inset-ring-1 aria-[invalid=true]:data-[state=checked]:inset-ring-background",
				className,
			)}
			{...props}
		>
			<CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
				<Check className="size-3.5" strokeWidth={3} />
			</CheckboxPrimitive.Indicator>
		</CheckboxPrimitive.Root>
	);
}
