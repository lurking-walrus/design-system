import { Button, Toaster, toast } from "@kornorg/design-system";
import { useEffect } from "react";

export const SavedAndFailed = () => {
	useEffect(() => {
		toast.success("Changes saved", { duration: Infinity });
		toast.error("Could not send the invite", {
			description: "The invite is still in your drafts.",
			action: { label: "Retry", onClick: () => {} },
			duration: Infinity,
		});
		return () => toast.dismiss();
	}, []);
	return (
		<>
			<Button variant="outline" onClick={() => toast("Saved")}>
				Show a toast
			</Button>
			<Toaster />
		</>
	);
};
