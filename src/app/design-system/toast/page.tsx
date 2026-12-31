"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, ThemeToggle, Toaster, toast } from "@/components/ui";

export default function ToastPage() {
	const [undone, setUndone] = useState(false);

	return (
		<main className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-12">
			<header className="flex items-center justify-between gap-4">
				<div>
					<h1 className="text-3xl font-semibold tracking-tight">Toast</h1>
					<p className="text-muted-foreground">
						<Link href="/design-system" className="underline">
							All components
						</Link>
					</p>
				</div>
				<ThemeToggle />
			</header>

			<section aria-label="Variants" className="flex flex-wrap gap-2">
				<Button variant="outline" onClick={() => toast("Saved")}>
					Default
				</Button>
				<Button
					variant="outline"
					onClick={() =>
						toast.success("Changes saved", { description: "Your profile is up to date." })
					}
				>
					Success
				</Button>
				<Button
					variant="outline"
					onClick={() =>
						toast.error("Could not save", { description: "Check your connection and try again." })
					}
				>
					Error
				</Button>
				<Button
					variant="outline"
					onClick={() =>
						toast.warning("Almost full", { description: "90% of your storage is used." })
					}
				>
					Warning
				</Button>
				<Button
					variant="outline"
					onClick={() => {
						setUndone(false);
						toast("Report archived", {
							action: { label: "Undo", onClick: () => setUndone(true) },
						});
					}}
				>
					With action
				</Button>
				<Button
					variant="outline"
					onClick={() =>
						toast.warning("The import finished with 14 rows skipped", {
							description:
								"Those rows had no email address, or one already in the list. Add the missing addresses to the file and import it again; rows that are already in the list are left as they are. Reference: /imports/2026/a-very-long-file-name-without-any-spaces-in-it.csv",
						})
					}
				>
					Long text
				</Button>
				<Button
					variant="outline"
					onClick={() =>
						toast("Export ready", {
							description: (
								<>
									Your file is in{" "}
									<a href="#downloads" className="underline">
										Downloads
									</a>
									.
								</>
							),
						})
					}
				>
					With link
				</Button>
				<Button
					variant="outline"
					onClick={() => {
						toast("First");
						toast.success("Second");
						toast.warning("Third");
						toast("Fourth");
					}}
				>
					Four at once
				</Button>
			</section>
			<p className="text-sm text-muted-foreground">
				{undone ? "Report restored." : "F8 moves to the toasts."}
			</p>

			<Toaster />
		</main>
	);
}
