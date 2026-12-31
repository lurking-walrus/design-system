"use client";

import { Bell, ChartColumn, ClipboardCheck, House, Inbox, Mail, Settings } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FeelPicker, FeelScript } from "./feel-picker";
import "./feel-tokens.css";
import {
	Alert,
	AlertDescription,
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
	AlertTitle,
	Avatar,
	AvatarFallback,
	Badge,
	Button,
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
	Checkbox,
	ConfirmDialog,
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	EmptyState,
	ErrorState,
	Input,
	Label,
	NavGroup,
	NavItem,
	PageHeader,
	PageSection,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
	Sidebar,
	SidebarContent,
	SidebarHeader,
	Skeleton,
	Spinner,
	Switch,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
	Textarea,
	ThemeToggle,
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<section className="flex flex-col gap-4">
			<h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
				{title}
			</h2>
			<div className="flex flex-wrap items-start gap-4">{children}</div>
		</section>
	);
}

const TERMS = Array.from({ length: 24 }, (_, index) => `Term ${index + 1}`);

function TermsList() {
	return (
		<ul className="flex flex-col gap-3 text-sm">
			{TERMS.map((term) => (
				<li key={term}>{term}: reports are kept for one year and can be exported at any time.</li>
			))}
		</ul>
	);
}

function ConfirmExample() {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button variant="outline" onClick={() => setOpen(true)}>
				Open confirm dialog
			</Button>
			<ConfirmDialog
				open={open}
				onOpenChange={setOpen}
				title="Archive this report?"
				description="You can restore it later."
				confirmLabel="Archive"
				onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1000))}
			/>
		</>
	);
}

export default function DesignSystemPage() {
	return (
		<TooltipProvider>
			<FeelScript />
			<div className="mx-auto flex max-w-4xl flex-col gap-12 px-6 py-12">
				<header className="flex items-center justify-between">
					<div>
						<h1 className="text-3xl font-semibold tracking-tight">Design System</h1>
						<p className="text-muted-foreground">Tokens & components, in every feel</p>
					</div>
					<div className="flex items-center gap-2">
						<FeelPicker />
						<ThemeToggle />
					</div>
				</header>

				<Section title="Buttons">
					<Button>Primary</Button>
					<Button variant="secondary">Secondary</Button>
					<Button variant="destructive">Destructive</Button>
					<Button variant="outline">Outline</Button>
					<Button variant="ghost">Ghost</Button>
					<Button variant="link">Link</Button>
					<Button size="sm">Small</Button>
					<Button size="lg">Large</Button>
					<Button size="icon" aria-label="Settings">
						<Settings />
					</Button>
					<Button disabled>Disabled</Button>
				</Section>

				<Section title="Loading">
					<Spinner size="sm" />
					<Spinner />
					<Spinner size="lg" label="Loading report" />
					<Button loading>Save changes</Button>
					<Button variant="outline" loading loadingText="Saving">
						Save
					</Button>
					<div aria-busy="true" className="flex w-full max-w-sm items-center gap-3">
						<Skeleton className="size-9 rounded-full" />
						<div className="flex flex-1 flex-col gap-2">
							<Skeleton className="h-4 w-3/4" />
							<Skeleton className="h-4 w-1/2" />
						</div>
					</div>
				</Section>

				<Section title="Badges">
					<Badge>Default</Badge>
					<Badge variant="secondary">Secondary</Badge>
					<Badge variant="success">Success</Badge>
					<Badge variant="warning">Warning</Badge>
					<Badge variant="destructive">Destructive</Badge>
					<Badge variant="outline">Outline</Badge>
				</Section>

				<Section title="Form controls">
					<div className="flex w-full max-w-sm flex-col gap-4">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="email">Email</Label>
							<Input id="email" type="email" placeholder="you@example.com" />
						</div>
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="bio">Bio</Label>
							<Textarea id="bio" placeholder="Tell us about yourself" />
						</div>
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="role">Role</Label>
							<Select>
								<SelectTrigger id="role">
									<SelectValue placeholder="Select a role" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="admin">Admin</SelectItem>
									<SelectItem value="editor">Editor</SelectItem>
									<SelectItem value="viewer">Viewer</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div className="flex items-center gap-2">
							<Checkbox id="terms" defaultChecked />
							<Label htmlFor="terms">Accept terms and conditions</Label>
						</div>
						<div className="flex items-center gap-2">
							<Switch id="notifications" defaultChecked />
							<Label htmlFor="notifications">Enable notifications</Label>
						</div>
						<Button asChild variant="outline">
							<Link href="/design-system/field">See Field: help, errors and required</Link>
						</Button>
						<Button asChild variant="outline">
							<Link href="/design-system/toast">See Toast: saved, failed and undo</Link>
						</Button>
					</div>
				</Section>

				<Section title="Card">
					<Card className="w-full max-w-sm">
						<CardHeader>
							<CardTitle>Upgrade your plan</CardTitle>
							<CardDescription>Unlock advanced features and higher limits.</CardDescription>
						</CardHeader>
						<CardContent className="text-sm text-muted-foreground">
							You are currently on the free plan. Upgrade any time.
						</CardContent>
						<CardFooter className="gap-2">
							<Button>Upgrade</Button>
							<Button variant="outline">Learn more</Button>
						</CardFooter>
					</Card>
				</Section>

				<Section title="Alerts">
					<div className="flex w-full flex-col gap-3">
						<Alert>
							<Bell />
							<AlertTitle>Heads up</AlertTitle>
							<AlertDescription>This is a default informational alert.</AlertDescription>
						</Alert>
						<Alert variant="success">
							<Bell />
							<AlertTitle>Saved</AlertTitle>
							<AlertDescription>Your changes were saved successfully.</AlertDescription>
						</Alert>
						<Alert variant="warning">
							<Bell />
							<AlertTitle>Check your settings</AlertTitle>
							<AlertDescription>Your trial ends in three days.</AlertDescription>
						</Alert>
						<Alert variant="destructive">
							<Bell />
							<AlertTitle>Error</AlertTitle>
							<AlertDescription>Something went wrong. Please try again.</AlertDescription>
						</Alert>
					</div>
				</Section>

				<Section title="Avatar, Tooltip & Dialog">
					<Avatar>
						<AvatarFallback>AK</AvatarFallback>
					</Avatar>
					<Tooltip>
						<TooltipTrigger asChild>
							<Button variant="outline" size="icon" aria-label="Mail">
								<Mail />
							</Button>
						</TooltipTrigger>
						<TooltipContent>You have new mail</TooltipContent>
					</Tooltip>
					<Dialog>
						<DialogTrigger asChild>
							<Button variant="outline">Open dialog</Button>
						</DialogTrigger>
						<DialogContent>
							<DialogHeader>
								<DialogTitle>Are you sure?</DialogTitle>
								<DialogDescription>
									This action cannot be undone. This will permanently delete your data.
								</DialogDescription>
							</DialogHeader>
							<DialogFooter>
								<DialogClose asChild>
									<Button variant="outline">Cancel</Button>
								</DialogClose>
								<DialogClose asChild>
									<Button variant="destructive">Delete</Button>
								</DialogClose>
							</DialogFooter>
						</DialogContent>
					</Dialog>
					<Dialog>
						<DialogTrigger asChild>
							<Button variant="outline">Open long dialog</Button>
						</DialogTrigger>
						<DialogContent>
							<DialogHeader>
								<DialogTitle>Terms of service</DialogTitle>
								<DialogDescription>Read the terms before you continue.</DialogDescription>
							</DialogHeader>
							<TermsList />
							<DialogFooter>
								<DialogClose asChild>
									<Button variant="outline">Decline</Button>
								</DialogClose>
								<DialogClose asChild>
									<Button>Accept</Button>
								</DialogClose>
							</DialogFooter>
						</DialogContent>
					</Dialog>
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button variant="outline">Open long alert dialog</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Accept the new terms?</AlertDialogTitle>
								<AlertDialogDescription>They replace the current ones.</AlertDialogDescription>
							</AlertDialogHeader>
							<TermsList />
							<AlertDialogFooter>
								<AlertDialogCancel>Not now</AlertDialogCancel>
								<AlertDialogAction>Accept terms</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</Section>

				<Section title="Alert dialog & Confirm dialog">
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button variant="destructive">Delete account</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Delete your account?</AlertDialogTitle>
								<AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>Cancel</AlertDialogCancel>
								<AlertDialogAction variant="destructive">Delete account</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
					<ConfirmExample />
				</Section>

				<Section title="Empty & error states">
					<Card className="w-full max-w-sm">
						<EmptyState
							headingLevel={3}
							icon={<Inbox />}
							title="No messages"
							description="Messages you receive show up here."
						>
							<Button>Write a message</Button>
						</EmptyState>
					</Card>
					<Card className="w-full max-w-sm">
						<ErrorState
							headingLevel={3}
							title="Could not load messages"
							description="Check your connection and try again."
							onRetry={() => {}}
						/>
					</Card>
				</Section>

				<Section title="Sheet">
					{(["left", "right", "bottom"] as const).map((side) => (
						<Sheet key={side}>
							<SheetTrigger asChild>
								<Button variant="outline">Open {side} sheet</Button>
							</SheetTrigger>
							<SheetContent side={side}>
								<SheetHeader>
									<SheetTitle>Filter reports</SheetTitle>
									<SheetDescription>Choose which reports to show.</SheetDescription>
								</SheetHeader>
								<div className="flex items-center gap-2">
									<Checkbox id={`archived-${side}`} />
									<Label htmlFor={`archived-${side}`}>Include archived</Label>
								</div>
							</SheetContent>
						</Sheet>
					))}
				</Section>

				<Section title="App shell & navigation">
					<div className="flex h-80 w-64 overflow-hidden rounded-lg border border-border">
						<Sidebar>
							<SidebarHeader>
								<span className="px-3 pt-2 font-semibold">Acme</span>
							</SidebarHeader>
							<SidebarContent aria-label="Example">
								<NavItem href="#overview" active icon={<House />}>
									Overview
								</NavItem>
								<NavGroup label="Work">
									<NavItem
										href="#approvals"
										icon={<ClipboardCheck />}
										badge={3}
										badgeLabel="3 pending"
									>
										Approvals
									</NavItem>
									<NavItem href="#reports" icon={<ChartColumn />}>
										Reports
									</NavItem>
								</NavGroup>
							</SidebarContent>
						</Sidebar>
					</div>
					<Button asChild variant="outline">
						<Link href="/design-system/app-shell">Open the full app shell</Link>
					</Button>
				</Section>

				<Section title="Page header & section">
					<div className="flex w-full flex-col gap-8">
						<PageHeader
							headingLevel={3}
							title="Invoices"
							description="Everything you have sent, newest first."
							actions={<Button>New invoice</Button>}
						/>
						<PageSection
							headingLevel={4}
							title="Overdue"
							description="Past their due date."
							actions={
								<Button variant="outline" size="sm">
									Remind all
								</Button>
							}
						>
							<p className="text-sm text-muted-foreground">Nothing is overdue.</p>
						</PageSection>
					</div>
				</Section>

				<Section title="Tabs">
					<Tabs defaultValue="account" className="w-full max-w-md">
						<TabsList>
							<TabsTrigger value="account">Account</TabsTrigger>
							<TabsTrigger value="password">Password</TabsTrigger>
						</TabsList>
						<TabsContent value="account" className="text-sm text-muted-foreground">
							Make changes to your account here.
						</TabsContent>
						<TabsContent value="password" className="text-sm text-muted-foreground">
							Change your password here.
						</TabsContent>
					</Tabs>
				</Section>

				<Section title="Table">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Name</TableHead>
								<TableHead>Role</TableHead>
								<TableHead>Status</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							<TableRow>
								<TableCell>Ada Lovelace</TableCell>
								<TableCell>Admin</TableCell>
								<TableCell>
									<Badge variant="success">Active</Badge>
								</TableCell>
							</TableRow>
							<TableRow>
								<TableCell>Alan Turing</TableCell>
								<TableCell>Editor</TableCell>
								<TableCell>
									<Badge variant="secondary">Invited</Badge>
								</TableCell>
							</TableRow>
						</TableBody>
					</Table>
				</Section>
			</div>
		</TooltipProvider>
	);
}
