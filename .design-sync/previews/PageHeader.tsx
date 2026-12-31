import { Button, PageHeader } from "@kornorg/design-system";

export const WithActions = () => (
	<PageHeader
		title="Invoices"
		description="Everything you have sent, newest first."
		actions={<Button>New invoice</Button>}
	/>
);
