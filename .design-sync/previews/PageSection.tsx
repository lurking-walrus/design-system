import { Button, PageSection } from "@kornorg/design-system";

export const WithActions = () => (
	<PageSection
		title="Overdue"
		description="Past their due date."
		actions={<Button variant="outline">Remind all</Button>}
	>
		<p className="text-sm text-muted-foreground">Nothing is overdue.</p>
	</PageSection>
);
