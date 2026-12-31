"use client";

import { CircleAlert } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { FieldContext, type FieldControlProps, fieldControlProps } from "./field-context";
import { Label } from "./label";

export interface FieldProps extends Omit<React.ComponentProps<"div">, "children"> {
	label: React.ReactNode;
	/** Text under the control, read as part of its description. */
	help?: React.ReactNode;
	/**
	 * The message to show. Only a node that renders something (not a boolean or `""`) is shown
	 * and marks the control invalid.
	 */
	error?: React.ReactNode;
	required?: boolean;
	/** `horizontal` puts the control before the label, for `Checkbox` and `Switch`. */
	orientation?: "vertical" | "horizontal";
	/** One control: `Input`, `Textarea`, `Select`, `Checkbox`, `Switch` or a native element. */
	children: React.ReactElement;
}

interface ControlElementProps {
	id?: string;
	disabled?: boolean;
	"aria-describedby"?: string;
}

// Bundlers replace `process.env.NODE_ENV`; nothing else here needs Node.
declare const process: { env: { NODE_ENV?: string } };

function isDevelopment() {
	try {
		return process.env.NODE_ENV !== "production";
	} catch {
		// No bundler and no `process`.
		return false;
	}
}

// What a label can name, or a custom control that says what it is.
const CONTROL =
	"input, select, textarea, button, meter, output, progress, [role], [contenteditable]";

// A label click reaches a button as a click, which opens a Select. A native select only takes focus.
function focusSelectTrigger(event: React.MouseEvent<HTMLLabelElement>) {
	const { control } = event.currentTarget;
	if (control?.getAttribute("role") === "combobox" && control instanceof HTMLButtonElement) {
		event.preventDefault();
		control.focus();
	}
}

// `toArray` drops null, undefined and booleans.
const isShown = (node: React.ReactNode) => React.Children.toArray(node).some((item) => item !== "");

/** A label, optional help and error text, and the ids and ARIA that tie them to one control. */
export function Field({
	label,
	help,
	error,
	required = false,
	orientation = "vertical",
	className,
	children,
	...props
}: FieldProps) {
	const generatedId = React.useId();
	// Throws a clear error for none or several children.
	const child = React.Children.only(children) as React.ReactElement<ControlElementProps>;
	const id = child.props.id ?? generatedId;
	const horizontal = orientation === "horizontal";
	const helpId = isShown(help) ? `${generatedId}-help` : undefined;
	const errorId = isShown(error) ? `${generatedId}-error` : undefined;
	const describedBy = [helpId, errorId].filter(Boolean).join(" ");

	// Development only: a wrapper takes the id and ARIA meant for the control inside it.
	React.useEffect(() => {
		if (!isDevelopment()) return;
		const control = document.getElementById(id);
		if (control?.matches(CONTROL) && control.getAttribute("role") !== "group") return;
		console.warn(
			"Field: its child is not a control, so the label, help and error are not tied to one. " +
				"Make the control the direct child, not a wrapper around it, and have a custom " +
				"control pass `id` and `aria-*` to its input.",
		);
	}, [id]);

	const wiring: FieldControlProps = {
		id,
		...(describedBy && { "aria-describedby": describedBy }),
		...(errorId && { "aria-invalid": true }),
		...(required && { "aria-required": true }),
	};
	// `required` also reaches the native form control, for `Select` too.
	const control = React.cloneElement(child, {
		...fieldControlProps(wiring, child.props),
		...(required && { required: true }),
	});

	const messages = (
		<>
			{helpId && (
				<div id={helpId} className="text-sm text-muted-foreground">
					{help}
				</div>
			)}
			{errorId && (
				// role="alert", not aria-live: it is announced even though it mounts with its text.
				<div id={errorId} role="alert" className="flex items-start gap-1.5 text-sm text-foreground">
					<CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
					<span>{error}</span>
				</div>
			)}
		</>
	);
	const labelElement = (
		<Label
			htmlFor={id}
			onClick={focusSelectTrigger}
			className={cn(child.props.disabled && "cursor-not-allowed opacity-70")}
		>
			{label}
			{required && (
				<span aria-hidden="true" className="ml-1">
					*
				</span>
			)}
		</Label>
	);

	return (
		<FieldContext.Provider value={wiring}>
			{horizontal ? (
				<div
					className={cn("grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1.5", className)}
					{...props}
				>
					<div className="flex items-center">{control}</div>
					{labelElement}
					{(helpId || errorId) && (
						<div className="col-start-2 flex flex-col gap-1.5">{messages}</div>
					)}
				</div>
			) : (
				<div className={cn("flex w-full flex-col gap-1.5", className)} {...props}>
					{labelElement}
					{control}
					{messages}
				</div>
			)}
		</FieldContext.Provider>
	);
}
