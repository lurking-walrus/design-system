import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "./skeleton";

describe("Skeleton", () => {
	it("is a hidden muted block sized by className", () => {
		const { container } = render(<Skeleton className="h-4 w-48" />);
		const block = container.firstElementChild;
		expect(block?.getAttribute("aria-hidden")).toBe("true");
		expect(block?.className).toContain("bg-muted");
		expect(block?.className).toContain("h-4 w-48");
	});

	it("stops pulsing under reduced motion", () => {
		const { container } = render(<Skeleton />);
		const classes = container.firstElementChild?.className;
		expect(classes).toContain("animate-pulse");
		expect(classes).toContain("motion-reduce:animate-none");
	});
});
