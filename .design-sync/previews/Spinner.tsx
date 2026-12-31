import { Spinner } from "@kornorg/design-system";

const row: React.CSSProperties = { display: "flex", gap: 12, alignItems: "center" };

export const Sizes = () => (
	<div style={row}>
		<Spinner size="sm" />
		<Spinner size="md" />
		<Spinner size="lg" />
	</div>
);
