import { NavGroup, NavItem, Sidebar, SidebarContent, SidebarHeader } from "@kornorg/design-system";

export const Grouped = () => (
	<div className="flex w-64">
		<Sidebar>
			<SidebarHeader>Acme</SidebarHeader>
			<SidebarContent>
				<NavItem href="#overview" active>
					Overview
				</NavItem>
				<NavGroup label="Work">
					<NavItem href="#approvals" badge={3} badgeLabel="3 pending">
						Approvals
					</NavItem>
					<NavItem href="#reports">Reports</NavItem>
				</NavGroup>
			</SidebarContent>
		</Sidebar>
	</div>
);
