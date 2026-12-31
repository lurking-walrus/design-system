import {
	AppShell,
	Button,
	NavItem,
	PageHeader,
	PageSection,
	Sidebar,
	SidebarContent,
} from "@kornorg/design-system";

export const WithSidebar = () => (
	<AppShell
		header="Acme"
		sidebar={
			<Sidebar>
				<SidebarContent>
					<NavItem href="#overview" active>
						Overview
					</NavItem>
					<NavItem href="#invoices">Invoices</NavItem>
				</SidebarContent>
			</Sidebar>
		}
	>
		<PageHeader title="Overview" actions={<Button>New invoice</Button>} />
		<PageSection title="Recent invoices">
			<p className="text-sm text-muted-foreground">No invoices yet.</p>
		</PageSection>
	</AppShell>
);
