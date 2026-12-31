import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHeader, PageSection } from "./page-header";

describe("PageHeader", () => {
	it("renders one h1 with its description, actions and breadcrumb", () => {
		render(
			<PageHeader
				title="Invoices"
				description="Everything you have sent."
				breadcrumb={<a href="/billing">Billing</a>}
				actions={<button type="button">New invoice</button>}
			/>,
		);
		expect(screen.getAllByRole("heading")).toHaveLength(1);
		const title = screen.getByRole("heading", { level: 1, name: "Invoices" });
		expect(screen.getByText("Everything you have sent.")).toBeDefined();
		expect(screen.getByRole("button", { name: "New invoice" })).toBeDefined();
		const breadcrumb = screen.getByRole("link", { name: "Billing" });
		expect(breadcrumb.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	});

	it("takes another heading level", () => {
		render(<PageHeader title="Invoices" headingLevel={2} />);
		expect(screen.getByRole("heading", { level: 2, name: "Invoices" })).toBeDefined();
	});
});

describe("PageSection", () => {
	it("is a region named by its h2, with its actions and content", () => {
		render(
			<PageSection
				title="Overdue"
				description="Past their due date."
				actions={<button type="button">Remind all</button>}
			>
				<p>Two invoices</p>
			</PageSection>,
		);
		const section = within(screen.getByRole("region", { name: "Overdue" }));
		expect(section.getByRole("heading", { level: 2, name: "Overdue" })).toBeDefined();
		expect(section.getByText("Past their due date.")).toBeDefined();
		expect(section.getByRole("button", { name: "Remind all" })).toBeDefined();
		expect(section.getByText("Two invoices")).toBeDefined();
	});
});
