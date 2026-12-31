import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
	it("renders the title as an h2 by default, without an icon or action", () => {
		render(<EmptyState title="No projects" />);
		expect(screen.getByRole("heading", { level: 2, name: "No projects" })).toBeDefined();
		expect(screen.queryByRole("button")).toBeNull();
	});

	it("renders the chosen heading level, description, hidden icon and action", () => {
		render(
			<EmptyState
				headingLevel={3}
				title="No projects"
				description="Create one to begin."
				icon={<svg data-testid="icon" />}
			>
				<button type="button">New project</button>
			</EmptyState>,
		);
		expect(screen.getByRole("heading", { level: 3, name: "No projects" })).toBeDefined();
		expect(screen.getByText("Create one to begin.")).toBeDefined();
		expect(screen.getByTestId("icon").parentElement?.getAttribute("aria-hidden")).toBe("true");
		expect(screen.getByRole("button", { name: "New project" })).toBeDefined();
	});
});
