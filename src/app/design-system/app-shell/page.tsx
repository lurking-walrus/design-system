"use client";

import {
	Building2,
	CalendarDays,
	ChartColumn,
	ClipboardCheck,
	CreditCard,
	FileText,
	House,
	Landmark,
	Mail,
	Plug,
	Receipt,
	ScrollText,
	Settings,
	ShieldCheck,
	Users,
	Wallet,
	Wrench,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
	AppShell,
	Avatar,
	AvatarFallback,
	Badge,
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	NavGroup,
	NavItem,
	PageHeader,
	PageSection,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	ThemeToggle,
	Toaster,
	toast,
} from "@/components/ui";
import { FeelPicker, FeelScript } from "../feel-picker";
import "../feel-tokens.css";

const groups = [
	{
		label: "Work",
		items: [
			{ name: "Approvals", icon: <ClipboardCheck />, badge: 3, badgeLabel: "3 pending" },
			{ name: "Calendar", icon: <CalendarDays /> },
			{ name: "Messages", icon: <Mail /> },
			{ name: "Documents", icon: <FileText /> },
		],
	},
	{
		label: "Finance",
		items: [
			{ name: "Invoices", icon: <Receipt /> },
			{ name: "Payments", icon: <CreditCard /> },
			{ name: "Accounts", icon: <Landmark /> },
			{ name: "Payroll", icon: <Wallet /> },
			{ name: "Reports", icon: <ChartColumn /> },
		],
	},
	{
		label: "Company",
		items: [
			{ name: "People", icon: <Users /> },
			{ name: "Locations", icon: <Building2 /> },
			{ name: "Equipment", icon: <Wrench /> },
			{ name: "Policies", icon: <ScrollText /> },
		],
	},
	{
		label: "Admin",
		items: [
			{ name: "Security", icon: <ShieldCheck /> },
			{ name: "Integrations", icon: <Plug /> },
			{ name: "Settings", icon: <Settings /> },
		],
	},
];

const invoices = [
	["INV-1042", "Northwind", "$1,200.00", "Overdue"],
	["INV-1041", "Contoso", "$860.00", "Sent"],
	["INV-1040", "Fabrikam", "$2,415.00", "Paid"],
];

/** A full page in the shell. The links only change the hash, so the demo stays on one page. */
export default function AppShellDemo() {
	const [page, setPage] = useState("Overview");
	// Controlled: the phone sheet unmounts its copy of the sidebar when it closes.
	const [company, setCompany] = useState("acme");

	const sidebar = (
		<Sidebar>
			<SidebarHeader>
				<Select value={company} onValueChange={setCompany}>
					<SelectTrigger aria-label="Company">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="acme">Acme Inc.</SelectItem>
						<SelectItem value="globex">Globex</SelectItem>
					</SelectContent>
				</Select>
			</SidebarHeader>
			<SidebarContent>
				<NavItem asChild active={page === "Overview"} icon={<House />}>
					<Link href="#overview" onClick={() => setPage("Overview")}>
						Overview
					</Link>
				</NavItem>
				{groups.map((group) => (
					<NavGroup key={group.label} label={group.label}>
						{group.items.map(({ name, ...item }) => (
							<NavItem key={name} asChild active={page === name} {...item}>
								<Link href={`#${name.toLowerCase()}`} onClick={() => setPage(name)}>
									{name}
								</Link>
							</NavItem>
						))}
					</NavGroup>
				))}
			</SidebarContent>
			<SidebarFooter>
				<div className="flex items-center gap-3 px-3 text-sm">
					<Avatar className="size-8">
						<AvatarFallback>AL</AvatarFallback>
					</Avatar>
					Ada Lovelace
				</div>
			</SidebarFooter>
		</Sidebar>
	);

	return (
		<>
			<FeelScript />
			<AppShell
				sidebar={sidebar}
				header={
					<div className="flex flex-1 items-center justify-end gap-2">
						<FeelPicker />
						<ThemeToggle />
					</div>
				}
			>
				<PageHeader
					breadcrumb={
						<Link
							href="/design-system"
							className="self-start text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
						>
							All components
						</Link>
					}
					title={page}
					description="What needs your attention this week."
					actions={
						<>
							<Button variant="outline" onClick={() => toast.success("Export started")}>
								Export
							</Button>
							<Button>New invoice</Button>
						</>
					}
				/>
				<PageSection title="At a glance">
					<div className="grid gap-4 sm:grid-cols-3">
						{[
							["Outstanding", "$2,060.00"],
							["Paid this month", "$2,415.00"],
							["Waiting for approval", "3"],
						].map(([label, value]) => (
							<Card key={label}>
								<CardHeader>
									<CardDescription>{label}</CardDescription>
									<CardTitle className="text-xl">{value}</CardTitle>
								</CardHeader>
							</Card>
						))}
					</div>
				</PageSection>
				<PageSection
					title="Recent invoices"
					description="The last three you sent."
					actions={
						<Button variant="outline" size="sm">
							View all
						</Button>
					}
				>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Number</TableHead>
								<TableHead>Customer</TableHead>
								<TableHead>Amount</TableHead>
								<TableHead>Status</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{invoices.map(([number, customer, amount, status]) => (
								<TableRow key={number}>
									<TableCell className="whitespace-nowrap">{number}</TableCell>
									<TableCell>{customer}</TableCell>
									<TableCell>{amount}</TableCell>
									<TableCell>
										<Badge variant="secondary">{status}</Badge>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</PageSection>
			</AppShell>
			<Toaster />
		</>
	);
}
