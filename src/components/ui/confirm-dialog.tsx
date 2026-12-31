"use client";

import type * as React from "react";
import { useRef, useState } from "react";
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "./alert-dialog";
import { Button } from "./button";

export interface ConfirmDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: React.ReactNode;
	description: React.ReactNode;
	/** Default "Confirm". */
	confirmLabel?: React.ReactNode;
	/** Default "Cancel". */
	cancelLabel?: React.ReactNode;
	/** Style the confirm button for an action that destroys something. */
	destructive?: boolean;
	/**
	 * Runs on confirm. While a returned promise is pending the dialog stays open and
	 * cannot be dismissed. It closes on resolve. On rejection it stays open and can
	 * be used again; show the error from inside `onConfirm`.
	 */
	onConfirm: () => unknown;
}

/** A controlled confirm dialog, to use instead of `window.confirm`. */
export function ConfirmDialog({
	open,
	onOpenChange,
	title,
	description,
	confirmLabel = "Confirm",
	cancelLabel = "Cancel",
	destructive = false,
	onConfirm,
}: ConfirmDialogProps) {
	const [pending, setPending] = useState(false);
	const running = useRef(false);
	const content = useRef<HTMLDivElement>(null);
	const opener = useRef<HTMLElement | null>(null);

	async function confirm() {
		if (running.current) return;
		running.current = true;
		// The button is about to be disabled, which would drop focus out of the dialog.
		content.current?.focus();
		setPending(true);
		try {
			await onConfirm();
			onOpenChange(false);
		} catch {
			// The caller reports the error; the dialog only becomes usable again.
		} finally {
			running.current = false;
			setPending(false);
		}
	}

	return (
		<AlertDialog
			open={open}
			onOpenChange={(next) => {
				if (!running.current) onOpenChange(next);
			}}
		>
			<AlertDialogContent
				ref={content}
				// There is no Trigger for Radix to return focus to, so remember the opener.
				onOpenAutoFocus={() => {
					opener.current = document.activeElement as HTMLElement | null;
				}}
				onCloseAutoFocus={(event) => {
					event.preventDefault();
					opener.current?.focus();
				}}
				onEscapeKeyDown={(event) => {
					if (running.current) event.preventDefault();
				}}
			>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
					<Button
						variant={destructive ? "destructive" : "primary"}
						loading={pending}
						onClick={confirm}
					>
						{confirmLabel}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
