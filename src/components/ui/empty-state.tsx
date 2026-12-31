import { StateLayout, type StateProps } from "./state-layout";

export type EmptyStateProps = StateProps;

/** For a list or page that loaded and has nothing in it. Children are the action. */
export function EmptyState(props: EmptyStateProps) {
	return <StateLayout iconClassName="text-muted-foreground" {...props} />;
}
