import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorState } from "./error-state";

describe("ErrorState", () => {
	it("is an alert whose retry button calls onRetry", async () => {
		const onRetry = vi.fn();
		render(<ErrorState title="Could not load" description="Check it." onRetry={onRetry} />);
		expect(screen.getByRole("alert").textContent).toContain("Could not load");
		await userEvent.click(screen.getByRole("button", { name: "Try again" }));
		expect(onRetry).toHaveBeenCalledOnce();
	});

	it("takes a retry label and a secondary action", () => {
		render(
			<ErrorState title="Could not load" onRetry={() => {}} retryLabel="Reload">
				<a href="/">Back home</a>
			</ErrorState>,
		);
		expect(screen.getByRole("button", { name: "Reload" })).toBeDefined();
		expect(screen.getByRole("link", { name: "Back home" })).toBeDefined();
	});

	it("has no button without onRetry", () => {
		render(<ErrorState title="Could not load" />);
		expect(screen.queryByRole("button")).toBeNull();
	});
});
