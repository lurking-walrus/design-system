import { render, screen, within } from "@testing-library/react";
import type * as React from "react";
import { describe, expect, it } from "vitest";
import {
	NavGroup,
	NavItem,
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarStrip,
} from "./sidebar";

/** Stands in for a router's link, which takes `to` and renders the `<a>` itself. */
function RouterLink({ to, ...props }: { to: string } & React.ComponentProps<"a">) {
	return <a href={`/app${to}`} {...props} />;
}

describe("Sidebar", () => {
	it("holds one named nav, with the header and footer outside it", () => {
		render(
			<Sidebar>
				<SidebarStrip data-testid="strip" className="drag" style={{ height: 40 }} />
				<SidebarHeader>Acme</SidebarHeader>
				<SidebarContent>
					<NavItem href="/reports">Reports</NavItem>
				</SidebarContent>
				<SidebarFooter>Ada</SidebarFooter>
			</Sidebar>,
		);
		const nav = screen.getByRole("navigation", { name: "Main" });
		expect(within(nav).getByRole("link", { name: "Reports" })).toBeDefined();
		expect(nav.textContent).toBe("Reports");

		const strip = screen.getByTestId("strip");
		expect(strip.className).toContain("drag");
		expect(strip.style.height).toBe("40px");
	});

	it("takes another name for the nav", () => {
		render(<SidebarContent aria-label="Settings" />);
		expect(screen.getByRole("navigation", { name: "Settings" })).toBeDefined();
	});
});

describe("NavGroup", () => {
	it("is a group named by its visible label", () => {
		render(
			<NavGroup label="Billing">
				<NavItem href="/invoices">Invoices</NavItem>
			</NavGroup>,
		);
		const group = screen.getByRole("group", { name: "Billing" });
		expect(within(group).getByText("Billing")).toBeDefined();
		expect(within(group).getByRole("link", { name: "Invoices" })).toBeDefined();
	});
});

describe("NavItem", () => {
	it("marks only the active item as the current page", () => {
		render(
			<>
				<NavItem href="/a" active>
					Overview
				</NavItem>
				<NavItem href="/b">Reports</NavItem>
			</>,
		);
		const active = screen.getByRole("link", { name: "Overview" });
		const inactive = screen.getByRole("link", { name: "Reports" });
		expect(active.getAttribute("aria-current")).toBe("page");
		expect(active.className).toContain("bg-accent ");
		expect(inactive.hasAttribute("aria-current")).toBe(false);
		expect(inactive.className).toContain("text-muted-foreground");
	});

	it("renders a plain anchor or a router's link through asChild", () => {
		render(
			<>
				<NavItem asChild active icon={<svg data-testid="icon" />} badge={3} badgeLabel="3 pending">
					<RouterLink to="/approvals">Approvals</RouterLink>
				</NavItem>
				<NavItem asChild>
					<a href="/reports" className="mine">
						Reports
					</a>
				</NavItem>
			</>,
		);
		const approvals = screen.getByRole("link", { name: "Approvals 3 pending" });
		expect(approvals.tagName).toBe("A");
		expect(approvals.getAttribute("href")).toBe("/app/approvals");
		expect(approvals.getAttribute("aria-current")).toBe("page");
		expect(approvals.contains(screen.getByTestId("icon"))).toBe(true);
		expect(approvals.querySelector("a")).toBeNull();

		const reports = screen.getByRole("link", { name: "Reports" });
		expect(reports.getAttribute("href")).toBe("/reports");
		expect(reports.className).toContain("mine");
		expect(reports.className).toContain("min-h-11");
	});

	it("reads the badge's label instead of the badge", () => {
		render(
			<NavItem href="/a" badge={3} badgeLabel="3 pending">
				Approvals
			</NavItem>,
		);
		expect(screen.getByText("3 pending")).toBeDefined();
		expect(screen.getByText("3").closest("[aria-hidden]")).not.toBeNull();
	});

	it("reads the badge itself when it has no label", () => {
		render(
			<NavItem href="/a" badge={<em>New</em>}>
				Reports
			</NavItem>,
		);
		expect(screen.getByRole("link", { name: "Reports New" })).toBeDefined();
	});
});
