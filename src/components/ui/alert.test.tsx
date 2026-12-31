import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Alert, AlertDescription, AlertTitle } from "./alert";

describe("Alert", () => {
	it("renders its title and description", () => {
		render(
			<Alert>
				<AlertTitle>Heads up</AlertTitle>
				<AlertDescription>Something needs your attention.</AlertDescription>
			</Alert>,
		);
		expect(screen.getByText("Heads up")).toBeDefined();
		expect(screen.getByText("Something needs your attention.")).toBeDefined();
	});

	it.each([
		["default", "bg-card"],
		["destructive", "border-destructive/50"],
		["success", "border-success/50"],
		["warning", "border-warning/60"],
	] as const)("variant=%s emits its cva class", (variant, expectedClass) => {
		render(<Alert variant={variant}>Body</Alert>);
		expect(screen.getByText("Body").className).toContain(expectedClass);
	});

	it.each([
		["default", "text-card-foreground"],
		["destructive", "text-foreground"],
		["success", "text-foreground"],
		["warning", "text-foreground"],
	] as const)("variant=%s colors its text with %s", (variant, textClass) => {
		render(<Alert variant={variant}>Body</Alert>);
		const classes = screen.getByText("Body").className.split(" ");
		// Unprefixed color classes only: `[&>svg]:text-*` colors the icon.
		expect(classes.filter((c) => c.startsWith("text-") && c !== "text-sm")).toEqual([textClass]);
	});

	it.each([
		["default", "status"],
		["success", "status"],
		["warning", "status"],
		["destructive", "alert"],
	] as const)("variant=%s is role=%s", (variant, role) => {
		render(<Alert variant={variant}>Body</Alert>);
		expect(screen.getByRole(role).textContent).toBe("Body");
	});

	it.each(["default", "destructive"] as const)("a passed role wins over variant=%s", (variant) => {
		render(
			<Alert variant={variant} role="note">
				Body
			</Alert>,
		);
		expect(screen.getByRole("note").textContent).toBe("Body");
	});

	it("chooses the title's heading level, h5 by default", () => {
		render(
			<>
				<AlertTitle>Default</AlertTitle>
				<AlertTitle as="h2">Chosen</AlertTitle>
			</>,
		);
		expect(screen.getByRole("heading", { level: 5 }).textContent).toBe("Default");
		expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Chosen");
	});
});
