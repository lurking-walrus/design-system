import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "./sheet";

async function openSheet(side?: "left" | "right" | "bottom") {
	render(
		<Sheet>
			<SheetTrigger>Filters</SheetTrigger>
			<SheetContent side={side}>
				<SheetHeader>
					<SheetTitle>Filter reports</SheetTitle>
					<SheetDescription>Choose what to show.</SheetDescription>
				</SheetHeader>
				<SheetClose>Done</SheetClose>
			</SheetContent>
		</Sheet>,
	);
	const trigger = screen.getByRole("button", { name: "Filters" });
	expect(screen.queryByRole("dialog")).toBeNull();
	await userEvent.click(trigger);
	return trigger;
}

describe("Sheet", () => {
	it("opens with the focus inside, named by its title", async () => {
		await openSheet();
		const sheet = screen.getByRole("dialog", {
			name: "Filter reports",
			description: "Choose what to show.",
		});
		expect(sheet.contains(document.activeElement)).toBe(true);
	});

	it("has Close first in the DOM, as it is on screen, and focuses it on open", async () => {
		await openSheet();
		const close = screen.getByRole("button", { name: "Close" });
		expect(screen.getByRole("dialog").firstElementChild).toBe(close);
		expect(document.activeElement).toBe(close);
	});

	it("closes on Escape and returns the focus to its trigger", async () => {
		const trigger = await openSheet();
		await userEvent.keyboard("{Escape}");
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it.each(["Close", "Done"])("closes with the %s button", async (name) => {
		await openSheet();
		await userEvent.click(screen.getByRole("button", { name }));
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it.each([
		["left", "left-0"],
		["right", "right-0"],
		["bottom", "bottom-0"],
	] as const)("sits on the %s side", async (side, className) => {
		await openSheet(side);
		expect(screen.getByRole("dialog").className.split(" ")).toContain(className);
	});
});
