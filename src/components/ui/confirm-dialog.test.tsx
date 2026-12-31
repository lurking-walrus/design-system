import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "./confirm-dialog";

function Example({ onConfirm }: { onConfirm: () => unknown }) {
	const [open, setOpen] = useState(false);
	return (
		<>
			<button type="button" onClick={() => setOpen(true)}>
				Remove
			</button>
			<ConfirmDialog
				open={open}
				onOpenChange={setOpen}
				title="Remove item?"
				description="It will be gone."
				confirmLabel="Remove it"
				destructive
				onConfirm={onConfirm}
			/>
		</>
	);
}

async function open(onConfirm: () => unknown) {
	render(<Example onConfirm={onConfirm} />);
	const opener = screen.getByRole("button", { name: "Remove" });
	await userEvent.click(opener);
	return opener;
}

const confirmButton = () => screen.getByRole("button", { name: "Remove it" });
const cancelButton = () => screen.getByRole("button", { name: "Cancel" }) as HTMLButtonElement;

describe("ConfirmDialog", () => {
	it("stays open and busy while the promise is pending, then closes", async () => {
		let resolve = () => {};
		const onConfirm = vi.fn(() => new Promise<void>((done) => (resolve = done)));
		const opener = await open(onConfirm);

		await userEvent.click(confirmButton());
		expect(confirmButton().getAttribute("aria-busy")).toBe("true");
		expect(cancelButton().disabled).toBe(true);
		await userEvent.keyboard("{Escape}");
		expect(screen.getByRole("alertdialog")).toBeDefined();
		expect(onConfirm).toHaveBeenCalledOnce();

		await act(async () => resolve());
		expect(screen.queryByRole("alertdialog")).toBeNull();
		await waitFor(() => expect(document.activeElement).toBe(opener));
	});

	it("stays open and usable after a rejection", async () => {
		const onConfirm = vi.fn(() => Promise.reject(new Error("no")));
		await open(onConfirm);

		await userEvent.click(confirmButton());
		expect(screen.getByRole("alertdialog")).toBeDefined();
		expect(confirmButton().getAttribute("aria-busy")).toBeNull();
		expect(cancelButton().disabled).toBe(false);
		await userEvent.click(confirmButton());
		expect(onConfirm).toHaveBeenCalledTimes(2);
	});

	it("closes at once for a synchronous action, and on Cancel without calling it", async () => {
		const onConfirm = vi.fn();
		const opener = await open(onConfirm);
		await userEvent.click(cancelButton());
		expect(onConfirm).not.toHaveBeenCalled();
		await waitFor(() => expect(document.activeElement).toBe(opener));

		await userEvent.click(opener);
		await userEvent.click(confirmButton());
		expect(screen.queryByRole("alertdialog")).toBeNull();
	});
});
