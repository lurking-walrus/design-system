import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button, buttonVariants } from "./button";

describe("Button", () => {
	it("renders as a button with its children", () => {
		render(<Button>Save</Button>);
		expect(screen.getByRole("button", { name: "Save" })).toBeDefined();
	});

	it("renders as the child element when asChild is set", () => {
		render(
			<Button asChild>
				<a href="/docs">Docs</a>
			</Button>,
		);
		const link = screen.getByRole("link", { name: "Docs" });
		expect(link).toBeDefined();
		expect(link.tagName).toBe("A");
	});

	it.each([
		["primary", "bg-primary"],
		["secondary", "bg-secondary"],
		["destructive", "bg-destructive"],
		["outline", "border-input"],
		["ghost", "hover:bg-accent"],
		["link", "text-primary"],
	] as const)("variant=%s emits its cva class", (variant, expectedClass) => {
		render(<Button variant={variant}>Go</Button>);
		const button = screen.getByRole("button", { name: "Go" });
		expect(button.className).toContain(expectedClass);
	});

	it.each([
		["sm", "h-8"],
		["md", "h-9"],
		["lg", "h-10"],
		["icon", "size-9"],
	] as const)("size=%s emits its cva class", (size, expectedClass) => {
		render(<Button size={size}>Go</Button>);
		expect(screen.getByRole("button", { name: "Go" }).className).toContain(expectedClass);
	});

	it("merges a caller className without dropping variant classes", () => {
		render(<Button className="w-full">Go</Button>);
		const button = screen.getByRole("button", { name: "Go" });
		expect(button.className).toContain("w-full");
		expect(button.className).toContain("bg-primary");
	});

	it("renders only its variant classes and children when not loading", () => {
		const { container } = render(<Button loading={false}>Save</Button>);
		const expected = document.createElement("button");
		expected.className = buttonVariants();
		expected.textContent = "Save";
		expect(container.innerHTML).toBe(expected.outerHTML);
	});

	it("is busy and cannot be activated while loading, and keeps its label", async () => {
		const onClick = vi.fn();
		render(
			<Button loading onClick={onClick}>
				Save
			</Button>,
		);
		const button = screen.getByRole("button", { name: "Save" });
		await userEvent.click(button);
		expect(onClick).not.toHaveBeenCalled();
		expect(button.getAttribute("aria-busy")).toBe("true");
		expect((button as HTMLButtonElement).disabled).toBe(true);
		expect(screen.getByText("Save").className).toContain("opacity-0");
		expect(button.querySelector("svg")?.getAttribute("class")).toContain("motion-reduce:");
		expect(screen.queryByRole("status")).toBeNull();
	});

	it("stays disabled while loading even with disabled={false}", () => {
		render(
			<Button loading disabled={false}>
				Save
			</Button>,
		);
		expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(true);
	});

	it("shows loadingText in place of the label when given", () => {
		render(
			<Button loading loadingText="Saving">
				Save
			</Button>,
		);
		expect(screen.getByRole("button", { name: "Saving" })).toBeDefined();
		expect(screen.queryByText("Save")).toBeNull();
	});

	it("blocks a link child while loading", async () => {
		const onClick = vi.fn();
		const onChildClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
		render(
			<Button asChild loading onClick={onClick}>
				<a href="/docs" onClick={onChildClick}>
					Docs
				</a>
			</Button>,
		);
		const link = screen.getByRole("link", { name: "Docs" });
		// The link has pointer-events: none, so activate it as a keyboard does.
		link.focus();
		await userEvent.keyboard("{Enter}");
		expect(onClick).not.toHaveBeenCalled();
		expect(onChildClick).not.toHaveBeenCalled();
		expect(link.getAttribute("aria-busy")).toBe("true");
		expect(link.getAttribute("aria-disabled")).toBe("true");
		expect(link.querySelector("svg")).not.toBeNull();
	});
});
