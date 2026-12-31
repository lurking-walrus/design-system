import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "./alert-dialog";

function Example({ onAction }: { onAction: () => void }) {
	return (
		<AlertDialog>
			<AlertDialogTrigger>Delete</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogTitle>Delete project?</AlertDialogTitle>
				<AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
				<AlertDialogFooter>
					<AlertDialogCancel>Keep</AlertDialogCancel>
					<AlertDialogAction variant="destructive" onClick={onAction}>
						Delete project
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

async function open(onAction = vi.fn()) {
	render(<Example onAction={onAction} />);
	const trigger = screen.getByRole("button", { name: "Delete" });
	await userEvent.click(trigger);
	return { trigger, onAction };
}

describe("AlertDialog", () => {
	it("is an alertdialog named and described by its parts, with focus on Cancel", async () => {
		await open();
		const dialog = screen.getByRole("alertdialog", {
			name: "Delete project?",
			description: "This cannot be undone.",
		});
		expect(dialog).toBeDefined();
		expect(document.activeElement).toBe(screen.getByRole("button", { name: "Keep" }));
		expect(screen.getByRole("button", { name: "Delete project" }).className).toContain(
			"bg-destructive",
		);
	});

	it.each([
		["Cancel", () => userEvent.click(screen.getByRole("button", { name: "Keep" }))],
		["Escape", () => userEvent.keyboard("{Escape}")],
	])("closes on %s without the action and returns focus", async (_name, close) => {
		const { trigger, onAction } = await open();
		await close();
		expect(screen.queryByRole("alertdialog")).toBeNull();
		expect(onAction).not.toHaveBeenCalled();
		await waitFor(() => expect(document.activeElement).toBe(trigger));
	});

	it("runs the action and closes", async () => {
		const { onAction } = await open();
		await userEvent.click(screen.getByRole("button", { name: "Delete project" }));
		expect(onAction).toHaveBeenCalledOnce();
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});

	it("stays open when the action prevents the default, and can show loading", async () => {
		render(
			<AlertDialog defaultOpen>
				<AlertDialogContent>
					<AlertDialogTitle>Title</AlertDialogTitle>
					<AlertDialogDescription>Description</AlertDialogDescription>
					<AlertDialogAction onClick={(event) => event.preventDefault()}>Go</AlertDialogAction>
					<AlertDialogAction loading>Saving</AlertDialogAction>
				</AlertDialogContent>
			</AlertDialog>,
		);
		await userEvent.click(screen.getByRole("button", { name: "Go" }));
		expect(screen.getByRole("alertdialog")).toBeDefined();
		expect(screen.getByRole("button", { name: "Saving" }).getAttribute("aria-busy")).toBe("true");
	});
});
