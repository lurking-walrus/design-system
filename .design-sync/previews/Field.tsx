import { Checkbox, Field, Input } from "@kornorg/design-system";

export const WithHelpAndError = () => (
	<div style={{ display: "flex", flexDirection: "column", gap: 16, width: 280 }}>
		<Field label="Email" help="Use your work address." required>
			<Input type="email" placeholder="you@example.com" />
		</Field>
		<Field label="Project name" error="Enter a name.">
			<Input />
		</Field>
		<Field label="Send updates" orientation="horizontal">
			<Checkbox defaultChecked />
		</Field>
	</div>
);
