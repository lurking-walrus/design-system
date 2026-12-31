"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "./button";
import { StateLayout, type StateProps } from "./state-layout";

export interface ErrorStateProps extends StateProps {
	/** Renders a retry button that calls this. */
	onRetry?: () => void;
	/** Default "Try again". */
	retryLabel?: string;
}

/**
 * For content that failed to load, so it is not mistaken for an empty result.
 * Announced as an alert. Children are secondary actions, such as a link back.
 */
export function ErrorState({
	onRetry,
	retryLabel = "Try again",
	icon = <CircleAlert />,
	children,
	...props
}: ErrorStateProps) {
	return (
		<StateLayout role="alert" icon={icon} iconClassName="text-destructive" {...props}>
			{onRetry || children ? (
				<>
					{onRetry && (
						<Button variant="outline" onClick={onRetry}>
							{retryLabel}
						</Button>
					)}
					{children}
				</>
			) : null}
		</StateLayout>
	);
}
