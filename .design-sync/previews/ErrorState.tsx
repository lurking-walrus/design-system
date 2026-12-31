import { ErrorState } from "@kornorg/design-system";

export const WithRetry = () => (
	<ErrorState
		title="Could not load projects"
		description="Check your connection and try again."
		onRetry={() => {}}
	/>
);
