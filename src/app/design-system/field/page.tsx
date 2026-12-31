"use client";

import Link from "next/link";
import {
	Checkbox,
	Field,
	Input,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Switch,
	Textarea,
	ThemeToggle,
} from "@/components/ui";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<section aria-label={title} className="flex flex-col gap-4">
			<h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
				{title}
			</h2>
			<div className="flex w-full max-w-sm flex-col gap-4">{children}</div>
		</section>
	);
}

function RoleSelect(props: { disabled?: boolean }) {
	return (
		<Select {...props}>
			<SelectTrigger>
				<SelectValue placeholder="Select a role" />
			</SelectTrigger>
			<SelectContent>
				<SelectItem value="admin">Admin</SelectItem>
				<SelectItem value="editor">Editor</SelectItem>
			</SelectContent>
		</Select>
	);
}

export default function FieldPage() {
	return (
		<main className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-12">
			<header className="flex items-center justify-between gap-4">
				<div>
					<h1 className="text-3xl font-semibold tracking-tight">Field</h1>
					<p className="text-muted-foreground">
						<Link href="/design-system" className="underline">
							All components
						</Link>
					</p>
				</div>
				<ThemeToggle />
			</header>

			<Section title="Normal">
				<Field label="Name">
					<Input />
				</Field>
				<Field label="Website">
					{/* design-system-check-disable-next-line raw-control -- shows Field with a native input */}
					<input className="h-9 rounded-md border border-input bg-background px-3 text-sm" />
				</Field>
			</Section>

			<Section title="With help">
				<Field label="Work email" help="We only use it to sign you in.">
					<Input type="email" />
				</Field>
				<Field orientation="horizontal" label="Weekly summary" help="Sent every Monday morning.">
					<Switch defaultChecked />
				</Field>
			</Section>

			<Section title="Required">
				<Field label="Project name" required>
					<Input />
				</Field>
				<Field label="Owner role" required>
					<RoleSelect />
				</Field>
				<Field orientation="horizontal" label="Accept the terms" required>
					<Checkbox />
				</Field>
			</Section>

			<Section title="Invalid">
				<Field
					label="Email"
					help="Use your work address."
					error="Enter an email address, such as ada@example.com."
					required
				>
					<Input type="email" defaultValue="ada@" />
				</Field>
				<Field label="Description" error="Write at least 20 characters.">
					<Textarea defaultValue="Too short" />
				</Field>
				<Field label="Role" error="Choose a role." required>
					<RoleSelect />
				</Field>
				<Field
					orientation="horizontal"
					label="I agree to the rules"
					error="Accept the rules to continue."
					required
				>
					<Checkbox />
				</Field>
				<Field
					orientation="horizontal"
					label="Share with everyone"
					error="Turn off sharing until the report is published."
				>
					<Checkbox defaultChecked />
				</Field>
				<Field
					orientation="horizontal"
					label="Notifications"
					error="Turn on notifications to continue."
				>
					<Switch />
				</Field>
				<Field
					orientation="horizontal"
					label="Public profile"
					error="Turn off the public profile to continue."
				>
					<Switch defaultChecked />
				</Field>
			</Section>

			<Section title="Disabled">
				<Field label="Account ID" help="Set when the account was created.">
					<Input disabled defaultValue="acct-1024" />
				</Field>
				<Field label="Notes">
					<Textarea disabled />
				</Field>
				<Field label="Plan">
					<RoleSelect disabled />
				</Field>
				<Field orientation="horizontal" label="Archived">
					<Checkbox disabled />
				</Field>
				<Field orientation="horizontal" label="Public link">
					<Switch disabled />
				</Field>
			</Section>
		</main>
	);
}
