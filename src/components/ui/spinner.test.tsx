import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Spinner } from "./spinner";

describe("Spinner", () => {
	it("is a status with a visually hidden label", () => {
		render(<Spinner />);
		const spinner = screen.getByRole("status");
		expect(spinner.textContent).toBe("Loading");
		expect(screen.getByText("Loading").className).toContain("sr-only");
	});

	it("takes a label", () => {
		render(<Spinner label="Loading report" />);
		expect(screen.getByRole("status").textContent).toBe("Loading report");
	});

	it("is hidden and silent when decorative", () => {
		const { container } = render(<Spinner decorative />);
		expect(screen.queryByRole("status")).toBeNull();
		expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
		expect(container.textContent).toBe("");
	});

	it("stops spinning under reduced motion", () => {
		const { container } = render(<Spinner />);
		const classes = container.querySelector("svg")?.getAttribute("class");
		expect(classes).toContain("animate-spin");
		expect(classes).toContain("motion-reduce:animate-none");
	});

	it.each([
		["sm", "size-4"],
		["md", "size-6"],
		["lg", "size-8"],
	] as const)("size=%s emits its cva class", (size, expectedClass) => {
		render(<Spinner size={size} />);
		expect(screen.getByRole("status").className).toContain(expectedClass);
	});
});
