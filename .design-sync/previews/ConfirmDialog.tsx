import { ConfirmDialog } from "@kornorg/design-system";

export const Open = () => (
	<ConfirmDialog
		open
		onOpenChange={() => {}}
		title="Archive this report?"
		description="You can restore it later."
		confirmLabel="Archive"
		onConfirm={() => {}}
	/>
);
