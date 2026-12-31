import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "./app-shell";
import { NavItem, Sidebar, SidebarContent, SidebarHeader } from "./sidebar";

const sidebar = (
	<Sidebar>
		<SidebarHeader>
			<button type="button">Switch company</button>
		</SidebarHeader>
		<SidebarContent>
			<NavItem href="#overview" active>
				Overview
			</NavItem>
			<NavItem asChild>
				<a href="#reports">Reports</a>
			</NavItem>
		</SidebarContent>
	</Sidebar>
);

async function openMenu() {
	const trigger = screen.getByRole("button", { name: "Menu" });
	await userEvent.click(trigger);
	return { trigger, sheet: within(screen.getByRole("dialog", { name: "Menu" })) };
}

afterEach(() => {
	vi.restoreAllMocks();
	window.location.hash = "";
});

describe("AppShell", () => {
	it("has one of each landmark", () => {
		render(
			<AppShell sidebar={sidebar} header={<span>Acme</span>}>
				Page
			</AppShell>,
		);
		const main = screen.getByRole("main");
		expect(main.id).toBe("main");
		expect(main.tabIndex).toBe(-1);
		expect(main.textContent).toBe("Page");
		expect(screen.getByRole("banner").textContent).toContain("Acme");
		const column = within(screen.getByRole("complementary"));
		expect(column.getByRole("navigation", { name: "Main" })).toBeDefined();
		expect(column.getByRole("button", { name: "Switch company" })).toBeDefined();
		expect(screen.getAllByRole("navigation")).toHaveLength(1);
	});

	it("focuses Close and shows the current page's link when the sheet opens", async () => {
		const scrollIntoView = vi.fn();
		Element.prototype.scrollIntoView = scrollIntoView;
		try {
			render(<AppShell sidebar={sidebar}>Page</AppShell>);
			scrollIntoView.mockClear();
			const { sheet } = await openMenu();
			expect(document.activeElement).toBe(sheet.getByRole("button", { name: "Close" }));
			expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: "nearest" });
			expect(scrollIntoView.mock.contexts[0]).toBe(sheet.getByRole("link", { name: "Overview" }));
		} finally {
			Reflect.deleteProperty(Element.prototype, "scrollIntoView");
		}
	});

	it("starts with a skip link that moves the focus to main and keeps the URL", async () => {
		render(<AppShell sidebar={sidebar}>Page</AppShell>);
		await userEvent.tab();
		const skipLink = screen.getByRole("link", { name: "Skip to content" });
		expect(document.activeElement).toBe(skipLink);
		expect(skipLink.getAttribute("href")).toBe("#main");

		await userEvent.keyboard("{Enter}");
		expect(document.activeElement).toBe(screen.getByRole("main"));
		expect(window.location.hash).toBe("");
	});

	it("works with only a header", () => {
		render(
			<AppShell
				header={
					<nav aria-label="Main">
						<NavItem href="#overview">Overview</NavItem>
					</nav>
				}
			>
				Page
			</AppShell>,
		);
		expect(within(screen.getByRole("banner")).getByRole("navigation")).toBeDefined();
		expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
	});

	it("shows the bar only on small screens when there is only a sidebar", () => {
		render(<AppShell sidebar={sidebar}>Page</AppShell>);
		expect(screen.getByRole("banner").className).toContain("md:hidden");
	});

	it("has no header at all with neither", () => {
		render(<AppShell>Page</AppShell>);
		expect(screen.queryByRole("banner")).toBeNull();
	});

	it("passes className and style to the header and main", () => {
		render(
			<AppShell
				header="Acme"
				headerProps={{ className: "drag", style: { height: 40 } }}
				mainProps={{ className: "p-0" }}
			>
				Page
			</AppShell>,
		);
		const header = screen.getByRole("banner");
		expect(header.className).toContain("drag");
		expect(header.style.height).toBe("40px");
		expect(screen.getByRole("main").className.split(" ")).not.toContain("py-6");
	});

	it("opens the sidebar in a sheet, and Escape returns the focus to the menu button", async () => {
		render(<AppShell sidebar={sidebar}>Page</AppShell>);
		const { trigger, sheet } = await openMenu();
		expect(sheet.getByRole("navigation", { name: "Main" })).toBeDefined();
		await userEvent.keyboard("{Escape}");
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it.each(["Overview", "Reports"])("closes the sheet when %s is activated", async (name) => {
		render(<AppShell sidebar={sidebar}>Page</AppShell>);
		const { sheet } = await openMenu();
		await userEvent.click(sheet.getByRole("link", { name }));
		expect(screen.queryByRole("dialog")).toBeNull();
	});

	it("keeps the sheet open for other controls and for a link opened in a new tab", async () => {
		render(<AppShell sidebar={sidebar}>Page</AppShell>);
		const { sheet } = await openMenu();
		await userEvent.click(sheet.getByRole("button", { name: "Switch company" }));
		fireEvent.click(sheet.getByRole("link", { name: "Reports" }), { metaKey: true });
		expect(screen.getByRole("dialog")).toBeDefined();
	});

	it("closes the sheet when the window becomes wide enough for the column", async () => {
		const desktop = Object.assign(new EventTarget(), { matches: false });
		vi.spyOn(window, "matchMedia").mockReturnValue(desktop as unknown as MediaQueryList);
		render(<AppShell sidebar={sidebar}>Page</AppShell>);
		await openMenu();
		desktop.matches = true;
		fireEvent(desktop as unknown as Window, new Event("change"));
		expect(screen.queryByRole("dialog")).toBeNull();
	});
});
