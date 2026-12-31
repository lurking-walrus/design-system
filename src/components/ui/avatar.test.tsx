import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar, AvatarFallback } from "./avatar";

describe("Avatar", () => {
	it("renders its fallback content", () => {
		// AvatarImage is omitted: jsdom never resolves image loads, so Radix
		// would leave it stuck in the "loading" state forever — untestable
		// without faking image decode, and out of scope for a smoke test.
		render(
			<Avatar>
				<AvatarFallback>AK</AvatarFallback>
			</Avatar>,
		);
		expect(screen.getByText("AK")).toBeDefined();
	});

	// The fill is `muted`, which equals `card` in some themes' dark mode.
	it("outlines its fallback so it shows on any surface", () => {
		render(
			<Avatar>
				<AvatarFallback>AK</AvatarFallback>
			</Avatar>,
		);
		const classes = screen.getByText("AK").className.split(" ");
		expect(classes).toContain("border");
		expect(classes).toContain("border-muted-foreground");
	});
});
