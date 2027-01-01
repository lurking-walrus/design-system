# Adoption guide

How to move an existing app onto `@kornorg/design-system`. Written for version 0.18.0.

The rules the finished interface must meet are in the [UI standard](./UI-STANDARD.md).

1. [Install and load the styles](#1-install-and-load-the-styles)
2. [Theme and dark mode](#2-theme-and-dark-mode)
3. [App shell](#3-app-shell)
4. [States every page needs](#4-states-every-page-needs)
5. [Forms](#5-forms)
6. [Migration checklist](#6-migration-checklist) and [checking your app](#check-your-app)
7. [Don't](#7-dont)
8. [Not React](#8-not-react)

## 1. Install and load the styles

You need React 19 or later. The package is ESM only, and its `package.json` asks for
Node 20 or later.

```bash
pnpm add @kornorg/design-system
pnpm add lucide-react   # if your code imports icons, as the examples here do
```

### Apps with Tailwind CSS v4

Run one Tailwind build: yours. Install `tailwindcss` with `@tailwindcss/vite` or
`@tailwindcss/postcss` if the app does not have them yet. Then make your main
stylesheet start like this:

```css
@import "tailwindcss";
@import "@kornorg/design-system/tailwind.css";
@import "@kornorg/design-system/themes/cobalt.vars.css"; /* <name>.vars.css */
```

Delete these from the app first:

- Any copy of the token mapping: an `@theme` block that maps `--color-*`, `--radius-*`
  or `--shadow-*` to theme variables, and a copied `@custom-variant dark`.
- `@import "tw-animate-css"`. The package's entry imports it.
- Any import of `@kornorg/design-system/styles.css` or `themes/<name>.css`, in CSS or
  in code. Those are complete Tailwind builds.
- Any copy of a theme's `:root` and `.dark` variables, and any `@source` or wrapper
  `@layer` added for this package.

Keep your own `:root` variables only where you mean to override the theme. Put them
after the theme import. Brand colours are not for overriding here: see [Themes](./THEMES.md).

What you get:

- Your build generates the utilities the components use, plus the ones your app uses.
- `dark:` is class-based, in your own markup too. It follows the `dark` class on
  `<html>`, not the OS setting.
- Geist loads from the package. `@tailwindcss/vite` and `@tailwindcss/postcss` resolve
  the font files. The standalone Tailwind CLI does not: copy the package's
  `dist/themes/fonts` folder to `themes/fonts` beside your output file.

### Apps without Tailwind

Import one complete stylesheet, once:

```tsx
import "@kornorg/design-system/themes/cobalt.css"; // <name>.css
// or "@kornorg/design-system/styles.css", which is modern-neutral
```

It styles the components and includes Tailwind's base reset. It is not a full utility
set: it has the classes the components use and the semantic colour, radius and shadow
classes. Classes such as `p-8` or `grid-cols-2` are not in it. Write your layout in
your own CSS, with the variables (`var(--primary)`, `var(--border)`).

Use one of the two setups, never both. Two Tailwind builds in one page override each
other by load order.

## 2. Theme and dark mode

### Pick a theme

The [README table](../README.md#feels-themes) lists every theme and its look. Among
them: `modern-neutral` (the default), `cobalt`, `spartan`, `jade`, `sprout`, `warm`,
`walrus`, `plum`, `paper`, `lime`, `coral` and `magenta`. Replace `<name>` in the imports above with the theme's file name. Each theme
has light and dark values. Dark mode is the `dark` class on `<html>`.

Each product has its own theme. Don't reuse another product's, and don't override brand
tokens in the app: [add a theme](./THEMES.md#how-to-add-a-theme) to the package.

`ThemeToggle` is the ready-made control. `useTheme()` is for your own. The default
choice is `system`.

If the app already uses `next-themes` with the `class` attribute, you can keep it and
skip the rest of this section.

### Next.js App Router

Put `ThemeScript` in the root layout's `<head>`. It sets the class before first paint.
`suppressHydrationWarning` is needed because the server does not render that class.

```tsx
// app/layout.tsx
import { ThemeScript } from "@kornorg/design-system";
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<ThemeScript />
			</head>
			<body>{children}</body>
		</html>
	);
}
```

With a nonce-based Content-Security-Policy, pass the nonce your proxy or middleware put
in the header:

```tsx
// app/layout.tsx
import { ThemeScript } from "@kornorg/design-system";
import { headers } from "next/headers";
import "./globals.css";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
	const nonce = (await headers()).get("x-nonce") ?? undefined;
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<ThemeScript nonce={nonce} />
			</head>
			<body>{children}</body>
		</html>
	);
}
```

With a hash-based policy, render `<ThemeScript />` without a nonce and add its hash to
`script-src`:

```ts
import { THEME_INIT_SCRIPT_HASH } from "@kornorg/design-system/theme-script";

export const scriptSrc = `script-src 'self' '${THEME_INIT_SCRIPT_HASH}'`;
```

The hash covers the default storage key only. It does not cover Next's own inline
scripts. For your own `storageKey`, hash `getThemeInitScript(storageKey)`.

### Client-only apps (Vite, Electron renderer, Tauri)

React does not run a `<script>` it renders in the browser, so do not use `ThemeScript`.
Load the same script as a file. In a Vite project, write it into `public/` from the
config, so it always matches the installed version:

```ts
// vite.config.ts
import { mkdirSync, writeFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import { THEME_INIT_SCRIPT } from "@kornorg/design-system/theme-script";
import { defineConfig } from "vite";

mkdirSync("public", { recursive: true });
writeFileSync("public/theme-init.js", THEME_INIT_SCRIPT);

export default defineConfig({
	base: "./", // for pages opened over file://, such as a packaged Electron app
	plugins: [tailwindcss()],
});
```

```html
<!-- index.html: a plain script, not type="module" -->
<head>
	<script src="./theme-init.js"></script>
</head>
```

This works under `script-src 'self'`. An app with nested client-side routes on a web
server needs `/theme-init.js` and the default `base`. Without a build step, copy
`node_modules/@kornorg/design-system/dist/theme-init.js` next to your HTML.

### Follow the OS setting

The script runs once, at load. Changes to the OS setting after that are picked up by
`useTheme()`, which `ThemeToggle` uses. If no `ThemeToggle` is mounted on every page,
mount the hook once near the root:

```tsx
"use client";

import { useTheme } from "@kornorg/design-system";

export function FollowSystemTheme() {
	useTheme();
	return null;
}
```

## 3. App shell

`AppShell` is the frame of a signed-in page: a skip link, an optional sidebar, an
optional top bar and `<main>`. The library imports no router. Wrap your router's link
in `NavItem asChild` and set `active` yourself.

```tsx
// Next.js App Router
"use client";

import {
	AppShell,
	NavGroup,
	NavItem,
	Sidebar,
	SidebarContent,
	SidebarFooter,
	ThemeToggle,
} from "@kornorg/design-system";
import { ChartColumn, House } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Shell({ children }: { children: React.ReactNode }) {
	const path = usePathname();
	const sidebar = (
		<Sidebar>
			<SidebarContent>
				<NavItem asChild active={path === "/"} icon={<House />}>
					<Link href="/">Overview</Link>
				</NavItem>
				<NavGroup label="Work">
					<NavItem
						asChild
						active={path === "/reports"}
						icon={<ChartColumn />}
						badge={3}
						badgeLabel="3 new"
					>
						<Link href="/reports">Reports</Link>
					</NavItem>
				</NavGroup>
			</SidebarContent>
			<SidebarFooter>
				<ThemeToggle />
			</SidebarFooter>
		</Sidebar>
	);
	return (
		<AppShell sidebar={sidebar} header="Acme">
			{children}
		</AppShell>
	);
}
```

With React Router, only the link and the path change:

```tsx
import { NavItem } from "@kornorg/design-system";
import { Link, useLocation } from "react-router";

export function ReportsItem() {
	const { pathname } = useLocation();
	return (
		<NavItem asChild active={pathname === "/reports"}>
			<Link to="/reports">Reports</Link>
		</NavItem>
	);
}
```

Rules:

- `AppShell` renders `<main>`. Remove the `<main>` your pages render.
- `Sidebar` holds `SidebarStrip`, `SidebarHeader`, `SidebarContent` (the `nav`
  landmark) and `SidebarFooter`.
- Below 768px the sidebar is a `Sheet` behind a menu button. Following a link closes
  it. You write no code for this.
- The sheet unmounts its copy of the sidebar when closed. Keep sidebar state (a
  select's value, an open section) in your app.
- For top navigation, leave out `sidebar` and put a `<nav aria-label="Main">` with
  `NavItem`s in `header`.

Start each page with one `PageHeader` (an `h1`) and put each titled part in a
`PageSection` (an `h2`):

```tsx
import { Button, PageHeader, PageSection } from "@kornorg/design-system";

export function ReportsPage() {
	return (
		<>
			<PageHeader
				title="Reports"
				description="Everything sent this month."
				actions={<Button>New report</Button>}
			/>
			<PageSection title="Recent">
				<p>…</p>
			</PageSection>
		</>
	);
}
```

For your own panel, such as filters on a phone, use `Sheet`. Always give it a
`SheetTitle`:

```tsx
import {
	Button,
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@kornorg/design-system";

export function Filters() {
	return (
		<Sheet>
			<SheetTrigger asChild>
				<Button variant="outline">Filters</Button>
			</SheetTrigger>
			<SheetContent side="bottom">
				<SheetHeader>
					<SheetTitle>Filters</SheetTitle>
					<SheetDescription>Narrow the list of reports.</SheetDescription>
				</SheetHeader>
				{/* your fields */}
			</SheetContent>
		</Sheet>
	);
}
```

## 4. States every page needs

A page that loads data has three states besides the content: loading, failed and
empty. Check them in that order. A failed load must never show the empty state: the
user would think their data is gone.

```tsx
"use client";

import { Button, EmptyState, ErrorState, Skeleton } from "@kornorg/design-system";

interface Props {
	reports: { id: string; name: string }[] | undefined;
	error: Error | null;
	reload: () => void;
	create: () => void;
}

export function ReportList({ reports, error, reload, create }: Props) {
	if (error) {
		return (
			<ErrorState
				title="Could not load reports"
				description="Check your connection and try again."
				onRetry={reload}
			/>
		);
	}
	if (!reports) {
		return (
			<div aria-busy="true" className="space-y-2">
				<Skeleton className="h-8 w-full" />
				<Skeleton className="h-8 w-2/3" />
			</div>
		);
	}
	if (reports.length === 0) {
		return (
			<EmptyState title="No reports yet" description="Your first report will show here.">
				<Button onClick={create}>Create report</Button>
			</EmptyState>
		);
	}
	return (
		<ul>
			{reports.map((report) => (
				<li key={report.id}>{report.name}</li>
			))}
		</ul>
	);
}
```

- `Skeleton` is hidden from assistive technology, so set `aria-busy` on the loading
  region.
- `Spinner` is for a wait with no known shape: `<Spinner label="Loading reports" />`.
- For a button that is working, use `loading`. It blocks a second click:

```tsx
<Button type="submit" loading={saving} loadingText="Saving">
	Save
</Button>
```

Ask before anything that destroys data. Use `ConfirmDialog`, not `window.confirm`. If
`onConfirm` returns a promise, the dialog waits. It closes when the promise resolves
and stays open when it rejects. It does not show the error for you:

```tsx
"use client";

import { Button, ConfirmDialog } from "@kornorg/design-system";
import { useState } from "react";

export function DeleteReport({ remove }: { remove: () => Promise<void> }) {
	const [open, setOpen] = useState(false);
	const [failed, setFailed] = useState(false);
	return (
		<>
			<Button
				variant="destructive"
				onClick={() => {
					setFailed(false);
					setOpen(true);
				}}
			>
				Delete report
			</Button>
			<ConfirmDialog
				open={open}
				onOpenChange={setOpen}
				title="Delete this report?"
				description={failed ? "Could not delete it. Try again." : "This cannot be undone."}
				confirmLabel="Delete"
				destructive
				onConfirm={async () => {
					setFailed(false);
					try {
						await remove();
					} catch (error) {
						setFailed(true);
						throw error;
					}
				}}
			/>
		</>
	);
}
```

Confirm work that leaves the page as it was, such as a save, with a toast. Mount
`<Toaster />` once near the root (a server layout can render it) and call `toast()`
from client code:

```tsx
"use client";

import { Button, toast } from "@kornorg/design-system";
import { useState } from "react";

export function SaveButton({ save }: { save: () => Promise<void> }) {
	const [saving, setSaving] = useState(false);
	const [failed, setFailed] = useState(false);
	return (
		<>
			<Button
				loading={saving}
				onClick={async () => {
					setSaving(true);
					setFailed(false);
					try {
						await save();
						toast.success("Saved");
					} catch {
						setFailed(true);
					} finally {
						setSaving(false);
					}
				}}
			>
				Save
			</Button>
			{failed && <p role="alert">Could not save. Try again.</p>}
		</>
	);
}
```

- A toast goes away. Never make it the only place an error that needs action appears:
  keep that error on the page, with `Alert`, `ErrorState` or a `Field` error.
- `toast()`, `toast.success`, `toast.error` and `toast.warning` take a title and
  `{ description, action: { label, onClick }, duration }`. Each returns an id for
  `toast.dismiss(id)`.
- At most three show; newer ones wait their turn. An error does not wait behind other
  kinds: it can be a fourth or fifth toast. Never more than five show; further errors
  wait too, ahead of everything else. A list that is too tall scrolls to each new toast.
- Default time on screen is 5 seconds, 8 for a warning. An error or a toast with an action
  stays at least 10. The timer stops while the pointer or focus is on the toasts, or the
  window is in the background; a toast made in the background starts when it gets focus.
- F8 moves the focus to the toasts (some Mac keyboards need Fn) and Escape closes one.
- Tab goes through the toasts newest first, including any links in them.
- Closing a toast from the keyboard leaves the focus on the list while others remain.
  Closing the last one puts it back where it was, or on the page if that element is
  gone, disabled or hidden.
- Screen readers hear "Notification" before each message. Change it with
  `<Toaster announcementLabel="…" />`; `label` names the region and `closeLabel` the
  close buttons.
- While a `Dialog` or `Sheet` is open the focus stays inside it, so a toast's action can
  be clicked but not reached by keyboard. Don't offer an action only there.

### Server components

The main entry is marked `"use client"`. A server component can render the components,
but cannot call a function such as `buttonVariants()`, and cannot pass an event handler
to them. Put `onClick`, `onRetry` and `onConfirm` in your own `"use client"` file.

## 5. Forms

Put each control in a `Field`. It links the label, the help text and the error to the
control, so you write no ids. It has no validation and works with any form library.

```tsx
"use client";

import {
	Button,
	Checkbox,
	Field,
	Input,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@kornorg/design-system";

interface Props {
	errors: { email?: string; role?: string };
	save: (data: FormData) => void;
}

export function InviteForm({ errors, save }: Props) {
	return (
		<form action={save} className="flex max-w-sm flex-col gap-4">
			<Field label="Email" help="Use a work address." error={errors.email} required>
				<Input name="email" type="email" />
			</Field>
			<Field label="Role" error={errors.role} required>
				<Select name="role">
					<SelectTrigger>
						<SelectValue placeholder="Select a role" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="admin">Admin</SelectItem>
						<SelectItem value="editor">Editor</SelectItem>
					</SelectContent>
				</Select>
			</Field>
			<Field label="Send a welcome email" orientation="horizontal">
				<Checkbox name="welcome" />
			</Field>
			<Button type="submit">Invite</Button>
		</form>
	);
}
```

- The child of `Field` is the control, or `Select`. A wrapper element around the control
  would get the label and ARIA instead of it; in development, `Field` warns in the console.
- Don't write an `id` on a `SelectTrigger` inside a `Field`; the field sets it.
- Each error is announced (`role="alert"`). After a failed submit, also move the focus to
  the first invalid control.
- `required` sets the native attribute, so the browser may block the submit with its own
  message. Add `noValidate` to the form to show only yours.
- A native element gets the ARIA attributes but no red border: style `aria-[invalid=true]` on it.

## 6. Migration checklist

Do these in order. Ship each step on its own if you can.

1. **Entry CSS.** Follow [section 1](#1-install-and-load-the-styles). Build, and check
   a page in light and dark.
2. **Theme script.** Follow [section 2](#2-theme-and-dark-mode). Delete the app's own
   theme script and toggle. A different `localStorage` key loses users' saved choice:
   pass yours as `storageKey` to `ThemeScript`, `ThemeToggle` and `useTheme()`. The
   values must be `light`, `dark` or `system`. The `theme-init.js` file and the CSP
   hash use the key `theme` only.
3. **Shell.** Replace the app's frame and navigation with `AppShell`.
4. **Shared states.** Replace the app's own spinner, skeleton, empty, error, confirm and
   toast components.
5. **Page by page.** Replace raw colours and raw elements with the tables below. Check
   each page in light and dark, on a phone and with the keyboard.

To find what is left, [check your app](#check-your-app). Without installing, this is a rough
search (adjust `src`):

```bash
grep -rnE '(bg|text|border|ring|fill|stroke|divide|outline|from|via|to)-(white|black|slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)\b' src
grep -rnE '#[0-9a-fA-F]{3,8}\b|(rgb|rgba|hsl|hsla|oklch)\(' src
grep -rnE '<(button|input|textarea|select|table|label)\b' src
```

### Replace colours

| Replace this | With this |
|---|---|
| `bg-white`, `dark:bg-gray-900` (page) | `bg-background` |
| `bg-white` (card or panel) | `bg-card text-card-foreground`, or `Card` |
| `text-black`, `text-gray-900` | `text-foreground` |
| `text-gray-400`, `text-gray-500`, `text-gray-600` | `text-muted-foreground` |
| `bg-gray-50`, `bg-gray-100` | `bg-muted` |
| `hover:bg-gray-100` | `hover:bg-accent hover:text-accent-foreground` |
| `border-gray-200` | `border-border` |
| `border-gray-300` on a field | `border-input`, or `Input` |
| `bg-blue-600 text-white` | `bg-primary text-primary-foreground`, or `Button` |
| `ring-blue-500` | `ring-ring` |
| `bg-red-600 text-white` | `bg-destructive text-destructive-foreground`, or `Button variant="destructive"` |
| `bg-green-600`, `bg-yellow-500` | `bg-success text-success-foreground`, `bg-warning text-warning-foreground`, or `Badge` |
| `bg-red-50 text-red-700` (message box) | `Alert variant="destructive"` |
| `bg-green-50`, `bg-yellow-50` (message box) | `Alert variant="success"` or `"warning"` |
| `text-red-600`, `text-green-600`, `text-yellow-600` | `text-foreground` beside an icon in `text-destructive`, `text-success` or `text-warning` |
| `bg-black/50` (scrim) | `bg-overlay` |
| `rounded-[8px]`, `shadow-[…]` | `rounded-sm` to `rounded-xl`, `shadow-xs` to `shadow-lg` |

Delete the matching `dark:` variants: the tokens already change in dark mode.

Do not use `text-success` or `text-warning` for words on a page or card. They are held to
3:1, enough for an icon or a border, not to 4.5:1 for text: warning text on a light
background is below 4.5:1 in every theme, and success text is in several.

### Replace elements

| Replace this | With this | Note |
|---|---|---|
| `<button>` | `Button` | Variants `primary`, `secondary`, `destructive`, `outline`, `ghost`, `link`. It keeps the native `type` default, so set `type="button"` inside a form. |
| `<a>` styled as a button | `<Button asChild><a …/></Button>` | |
| Icon-only button | `Button size="icon"` | Give it an `aria-label`. |
| `<input>` (text, email, date, file and so on) | `Input` | |
| `<textarea>` | `Textarea` | |
| `<label>` | `Label` | |
| `<input type="checkbox">` | `Checkbox` | Uses `onCheckedChange`, not `onChange`. |
| On/off control | `Switch` | Uses `onCheckedChange`. |
| `<select>` | `Select` and its parts | Different API: `onValueChange`, and no item with an empty value. |
| `<table>` | `Table` and its parts | |
| Hand-made modal | `Dialog` | |
| Hand-made toast or snackbar | `Toaster` and `toast()` | One `Toaster` for the app. |
| Hand-made tabs or tooltip | `Tabs`, `Tooltip` | Wrap the app in `TooltipProvider` once. |

There is no component yet for radio groups or dropdown menus. Keep your own,
styled with the tokens. For labels, help and error text, use `Field` (see
[Forms](#5-forms)).

### Check your app

`design-system-check` reads your source and reports what breaks the source-checkable rules of
the [UI standard](./UI-STANDARD.md). It comes with the package (0.18.0 or later), needs only
Node 20, and changes none of your code.

```bash
pnpm add @kornorg/design-system
pnpm exec design-system-check --update-baseline   # once: records what is there today
git add design-system-baseline.json
```

With npm, use `npx design-system-check`. It checks the current directory, or the one you name.
In CI, after installing:

```yaml
- run: pnpm exec design-system-check
```

| Rule id | UI standard | Finds |
|---|---|---|
| `palette-class` | 2.1 | Palette classes such as `bg-red-600` |
| `raw-colour` | 2.1 | Hex, `rgb()`, `hsl()` and `oklch()` values outside theme files |
| `arbitrary-spacing` | 1.14 | `p-[13px]`, `gap-[7px]` and the like |
| `raw-control` | 3.6, 6.1 | `<button>`, `<input>`, `<textarea>`, `<select>`, `<label>` |
| `status-text` | 2.8 | `text-success`, `text-warning`, `text-destructive`, except on icons |
| `window-confirm` | 5.10 | `window.confirm()`, `confirm()`, `alert()` |
| `double-tailwind` | section 1 here | A complete stylesheet beside your own Tailwind build |
| `class-name-colour-test` | 9.1 | `toHaveClass()` with a colour class (a warning) |

Test files are checked only by `class-name-colour-test`, `double-tailwind` and the disable
comments. `node_modules`, `dist`, `build`, `out`, `coverage`, `public`, `vendor`, dot
directories, `*.d.ts`, `*.min.*` and `*.config.*` are skipped.

**Burning the baseline down.** The baseline counts violations per file and rule. A run fails
when a count goes up, or a new file has violations. It lists every violation of that rule in
that file, because the baseline stores counts, not lines:

```text
src/app/page.tsx  palette-class: 1 → 2 (+1), one or more of these are new
src/app/page.tsx:4:19  palette-class (2.1)  bg-red-600
    Use a token class such as bg-primary, text-muted-foreground or border-border.
src/app/page.tsx:5:19  palette-class (2.1)  text-gray-500
    Use a token class such as bg-primary, text-muted-foreground or border-border.

      2  palette-class
2 errors, 0 warnings in 12 files.
FAIL: 1 over the baseline.
```

Fix a file, run `--update-baseline`, and commit both: counts only go down. `--strict`
shows everything that is left. A moved or renamed file counts as new: run
`--update-baseline --allow-increase` and review the diff of the baseline. The same flag
accepts new violations on purpose, for example after upgrading the package adds a check.

**Config** is optional: `design-system-check.config.json`, or a `"design-system-check"` key in
`package.json`.

```json
{
  "include": ["src"],
  "exclude": ["src/legacy", "**/*.stories.tsx"],
  "themeFiles": ["src/brand.css"],
  "rules": { "raw-control": "warn", "status-text": "off" }
}
```

A pattern without `*` is a path or directory prefix. `*` matches within one name and `**`
across directories. Theme files may hold colour values: `themes/` directories, `theme.css`,
`*.theme.css`, `tokens.css` and your `themeFiles`. Custom property definitions in any CSS file
are also allowed.

**One exception** is a comment on the line above, with a reason. Without a reason it does not
apply, and is itself reported.

```ts
// design-system-check-disable-next-line raw-colour -- the partner's brand colour
const partner = "#ff6600";
```

**Exit codes:** 0 pass, 1 violations, 2 usage or config error.

**`--json`** prints this, for agents and scripts. Fields are only added within a
`schemaVersion`.

```ts
{
  schemaVersion: 1;
  ok: boolean;
  mode: "baseline" | "no-baseline" | "strict" | "update-baseline";
  filesScanned: number;
  totals: {
    errors: number;
    warnings: number;
    failing: number; // errors that fail this run
    byRule: Record<string, number>;
  };
  violations: {
    file: string; // relative to the checked directory, with "/"
    line: number; // from 1
    column: number; // from 1
    rule: string;
    uiRule: string;
    severity: "error" | "warn";
    match: string;
    hint: string;
    new: boolean; // true: its file and rule are over the allowed count
  }[];
  overBaseline: { file: string; rule: string; baseline: number; current: number; excess: number }[]; // empty without a baseline
  improved: { file: string; rule: string; baseline: number; current: number }[];
}
```

With exit code 2 nothing is printed on stdout; the message is on stderr.

It reads text, not a parsed program, so it misses class names built at runtime
(`` `bg-${colour}-500` ``), named CSS colours (`red`) and colours held in variables (inline
spacing in `style` too). It can flag a `text-success` that reaches an icon through a variable.
A `#` token of digits only, such as `#155`, is read as an issue number unless a colour
property, a CSS declaration or a `.css` file says it is a colour.

## 7. Don't

- Don't use raw palette colours (`bg-gray-100`, `text-red-600`). They ignore the theme.
- Don't use hex, `rgb()` or `oklch()` values in components. Use a token.
- Don't build the library's styles twice: no complete stylesheet next to your own
  Tailwind build.
- Don't copy components into the app. Change them with `className`, or open an issue
  here.
- Don't use colour as the only signal. Add text or an icon.

## 8. Not React

The components are React only. Other products use the same colours, radii, spacing and type
through files that the package builds from the theme CSS. Do not copy values by hand. Every
theme has all of them, light and dark.

| File, under `@kornorg/design-system/` | For |
|---|---|
| `tokens/<name>.json` | Any language. [Design Tokens](https://www.designtokens.org/) format. |
| `tokens/tokens.json` | The list of themes and their files. |
| `tokens/<name>.hex.css` | Old web views and email templates: the theme's custom properties in hex. |
| `themes/<name>.vars.css` | Current browsers: the same properties in `oklch()`. |
| `swift/<Name>Tokens.swift` | Native Apple apps. |
| `terminal/<name>.json` | Command-line tools. |
| `themes/<name>.css`, `styles.css` | A complete stylesheet with Geist; limited utility classes, as in [section 1](#apps-without-tailwind). |
| `theme-init.js` | A plain script that sets the `dark` class on `<html>`. |

In the installed package the files are under `dist/`. Without npm, download the package with
`npm pack @kornorg/design-system` and unpack it.

A hex value is the sRGB value browsers paint for the same `oklch()`: a channel outside sRGB
is clipped, not mapped by reducing chroma, so other products look like the web app.
Colours are sRGB; on wide-gamut displays they match the web app's sRGB rendering.

### SwiftUI

Copy the theme's file into the app, and copy it again after an upgrade. It needs only SwiftUI
and follows the system's light or dark appearance. `ModernNeutralTokens` has `Color`,
`Radius`, `Spacing` and `FontSize`.

```bash
cp node_modules/@kornorg/design-system/dist/swift/ModernNeutralTokens.swift Sources/App/
```

```swift
Text("Saved")
    .font(.system(size: ModernNeutralTokens.FontSize.sm))
    .foregroundStyle(ModernNeutralTokens.Color.cardForeground)
    .padding(ModernNeutralTokens.Spacing.s4)
    .background(
        ModernNeutralTokens.Color.card,
        in: RoundedRectangle(cornerRadius: ModernNeutralTokens.Radius.lg)
    )
```

`.font(.system(size:))` does not follow Dynamic Type. For text that must, use
`@ScaledMetric(relativeTo: .body)` with the size.

### Plain HTML

```html
<link rel="stylesheet" href="./node_modules/@kornorg/design-system/dist/tokens/cobalt.hex.css" />
<script src="./node_modules/@kornorg/design-system/dist/theme-init.js"></script>
<style>
	body {
		background: var(--background);
		color: var(--foreground);
	}
</style>
```

### Email

Many mail clients support neither custom properties nor `oklch()`. Write the hex values from
`tokens/<name>.json` into `style` attributes when you render the message. A colour with alpha
has eight digits (`#rrggbbaa`), which old clients do not read: use solid colours.

```js
import tokens from "@kornorg/design-system/tokens/cobalt.json" with { type: "json" };

const color = (name) => tokens.color.light[name].$value;
const button = `<a href="${url}" style="display:inline-block;padding:12px 24px;border-radius:${tokens.radius.md.$value};background:${color("primary")};color:${color("primary-foreground")}">Open</a>`;
```

### Command-line tools

`terminal/<name>.json` has `success`, `warning`, `destructive`, `muted` (secondary text) and
`primary` for light and dark terminals, each as `hex` and as the nearest `ansi256` index.
Never carry meaning by colour alone, and print no colour when `NO_COLOR` is set and not empty
or the output is not a terminal. Any language can read the file; this is Python:

```python
import json, os, sys

with open("node_modules/@kornorg/design-system/dist/terminal/cobalt.json") as file:
    colors = json.load(file)["dark"]  # let the user choose light or dark

def paint(role, text):
    if os.environ.get("NO_COLOR") or not sys.stdout.isatty():
        return text
    return f"\033[38;5;{colors[role]['ansi256']}m{text}\033[0m"

print(paint("destructive", "Error: build failed"))
```

A program that is not installed with npm can keep a copy of the file, or embed it at build time.

### JavaScript values

`@kornorg/design-system/tokens` gives JavaScript values with no `var()` references, for charts
and canvas. Colours are `oklch()`; colours, radii and font names are for `modern-neutral` only.
