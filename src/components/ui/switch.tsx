"use client";

import { Switch as SwitchPrimitive } from "radix-ui";
import type * as React from "react";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
	return (
		<SwitchPrimitive.Root
			className={cn(
				"peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
				"disabled:cursor-not-allowed disabled:opacity-50",
				"data-[state=checked]:border-primary-text data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
				// The 2px border, not an outline: an outline would cover the focus ring.
				"aria-[invalid=true]:border-destructive",
				"aria-[invalid=true]:data-[state=checked]:border-destructive",
				// Checked, a gap sets the red border apart from the fill, as on `Checkbox`.
				"aria-[invalid=true]:data-[state=checked]:inset-ring-1 aria-[invalid=true]:data-[state=checked]:inset-ring-background",
				// The thumb shrinks so that its ring stays inside the red border.
				"aria-[invalid=true]:data-[state=checked]:*:scale-75",
				className,
			)}
			{...props}
		>
			<SwitchPrimitive.Thumb
				className={cn(
					"pointer-events-none block size-4 rounded-full bg-background shadow-sm motion-safe:transition-transform",
					"data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0",
					// A 1px `primary-text` ring: the thumb alone is under 3:1 on a bright fill. It is
					// listed after the shadow, so where it equals `primary` nothing looks different.
					"data-[state=checked]:[box-shadow:var(--shadow-sm,0_0_#0000),0_0_0_1px_var(--primary-text,var(--primary))]",
				)}
			/>
		</SwitchPrimitive.Root>
	);
}
