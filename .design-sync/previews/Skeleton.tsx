import { Skeleton } from "@kornorg/design-system";

const column: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 8 };

export const TextLines = () => (
	<div style={column} aria-busy="true">
		<Skeleton className="h-4 w-64" />
		<Skeleton className="h-4 w-48" />
	</div>
);
