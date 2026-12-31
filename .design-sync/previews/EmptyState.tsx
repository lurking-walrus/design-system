import { Button, EmptyState } from "@kornorg/design-system";

export const WithAction = () => (
	<EmptyState title="No projects yet" description="Create a project to get started.">
		<Button>New project</Button>
	</EmptyState>
);
