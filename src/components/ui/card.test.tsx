import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

describe("Card", () => {
	it("renders every sub-part's content", () => {
		render(
			<Card>
				<CardHeader>
					<CardTitle>Plan</CardTitle>
					<CardDescription>Pro tier</CardDescription>
				</CardHeader>
				<CardContent>$20/month</CardContent>
				<CardFooter>Upgrade</CardFooter>
			</Card>,
		);
		expect(screen.getByText("Plan")).toBeDefined();
		expect(screen.getByText("Pro tier")).toBeDefined();
		expect(screen.getByText("$20/month")).toBeDefined();
		expect(screen.getByText("Upgrade")).toBeDefined();
	});

	it("chooses the title's heading level, h3 by default", () => {
		render(
			<>
				<CardTitle>Default</CardTitle>
				<CardTitle as="h2">Chosen</CardTitle>
			</>,
		);
		expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Default");
		expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Chosen");
	});
});
