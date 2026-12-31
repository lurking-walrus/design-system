import { cn } from "./utils";

/** The overlay and panel look shared by Dialog and AlertDialog. */
export const dialogOverlayClasses = cn(
	"fixed inset-0 z-50 bg-overlay",
	"data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
);

export const dialogContentClasses = cn(
	"fixed left-1/2 top-1/2 z-50 grid w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border border-border bg-card p-6 shadow-lg",
	"data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
	"data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
);

export const dialogHeaderClasses = "flex flex-col gap-1.5 text-center sm:text-left";
export const dialogFooterClasses = "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end";
export const dialogTitleClasses = "text-lg font-semibold leading-none tracking-tight";
export const dialogDescriptionClasses = "text-sm text-muted-foreground";
