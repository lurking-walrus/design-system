# Design System

A React + Tailwind CSS v4 component library, distributed as an installable
package and kept in sync with [Claude Design](https://claude.ai/design) via
`/design-sync`. Supports various themes.

**[View the live showcase →](https://lurking-walrus.github.io/design-system/)** — every
component, every feel, light and dark, from one page. No install required.

## Using it in an app

Moving an existing app onto the library? Follow the
[adoption guide](./docs/ADOPTION.md).
Every product's interface must meet the [UI standard](./docs/UI-STANDARD.md).
`pnpm exec design-system-check` checks an app's source against it, in CI too; see
[Check your app](./docs/ADOPTION.md#check-your-app).

```bash
pnpm add @kornorg/design-system   # workspace / git / published dependency
```

```tsx
import { Button, Card, CardHeader, CardTitle } from "@kornorg/design-system";
import "@kornorg/design-system/themes/modern-neutral.css"; // pick a feel

export function Example() {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Hello</CardTitle>
			</CardHeader>
		</Card>
	);
}
```

Each theme stylesheet is self-contained (component styles, the full semantic-token
utility vocabulary, and the Geist `@font-face` faces) — no Tailwind setup required
in the consuming app. If your app has its own Tailwind build, use
[the Tailwind entry](#apps-that-already-use-tailwind-css-v4) instead. Token values are also importable from
`@kornorg/design-system/tokens` — `light` and `dark` give resolved literal values
(real oklch colors, real pixel radii) for code that has no CSS to resolve a
`var(--x)` reference against: chart libraries, canvas/SVG rendering, email
templates.

### Products that are not React

The package also builds token files from the same themes: Design Tokens JSON, hex CSS,
Swift and terminal colours. See [Not React](./docs/ADOPTION.md#8-not-react).

### Apps that already use Tailwind CSS v4

A theme stylesheet is a complete Tailwind build. Next to your app's own build, that
makes two sets of utilities, and load order decides which wins: a plain `hidden` in
your app can override a component's `dark:block`. Import the Tailwind entry and a
variables-only theme instead, and your build generates everything once:

```css
/* your app's main stylesheet */
@import "tailwindcss";
@import "@kornorg/design-system/tailwind.css";
@import "@kornorg/design-system/themes/cobalt.vars.css"; /* any feel: <name>.vars.css */
```

- `tailwind.css` maps the tokens to utilities (`bg-primary`, `rounded-md`, …), defines
  the class-based `dark:` variant, loads Geist and `tw-animate-css`, and points
  Tailwind at the built components. It does not import Tailwind.
- `themes/<name>.vars.css` holds only that feel's custom properties, light and dark.
- Do not also import `styles.css` or `themes/<name>.css`, and remove any copy of the
  token mapping or `@import "tw-animate-css"` from your app.
- `@tailwindcss/vite` and `@tailwindcss/postcss` resolve the font files for you. The
  standalone Tailwind CLI does not rewrite `url()`s: copy the package's
  `dist/themes/fonts` folder to `themes/fonts` beside your output file.

### Fonts

The package includes [Geist](https://vercel.com/font) (weights 400, 500, 600 and
700) and Geist Mono (400 and 500), copyright Vercel in collaboration with
basement.studio, under the [SIL Open Font License 1.1](./src/styles/fonts/OFL.txt).
The licence is published beside the files, at `dist/themes/fonts/OFL.txt`; keep
them together if you copy the fonts elsewhere. The rest of the package is MIT.

### Components

| Component | Sub-parts | Needs a provider | Radix primitive |
|---|---|---|---|
| `Alert` | `AlertTitle`, `AlertDescription` | — | — |
| `AlertDialog` | `AlertDialogTrigger`, `AlertDialogContent`, `AlertDialogHeader`, `AlertDialogFooter`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogAction`, `AlertDialogCancel` | — | `AlertDialog` |
| `AppShell` | — | — | `Dialog` (small screens) |
| `Avatar` | `AvatarImage`, `AvatarFallback` | — | `Avatar` |
| `Badge` | — | — | — |
| `Button` | — | — | `Slot` (for `asChild`) |
| `Card` | `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter` | — | — |
| `Checkbox` | — | — | `Checkbox` |
| `ConfirmDialog` | — | — | `AlertDialog` |
| `Dialog` | `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`, `DialogClose` | — | `Dialog` |
| `EmptyState` | — | — | — |
| `ErrorState` | — | — | — |
| `Field` | — | — | `Label` |
| `Input` | — | — | — |
| `Label` | — | — | `Label` |
| `NavGroup` | — | — | — |
| `NavItem` | — | — | `Slot` (for `asChild`) |
| `PageHeader` | — | — | — |
| `PageSection` | — | — | — |
| `Select` | `SelectGroup`, `SelectValue`, `SelectTrigger`, `SelectContent`, `SelectLabel`, `SelectItem` | — | `Select` |
| `Sheet` | `SheetTrigger`, `SheetContent`, `SheetHeader`, `SheetTitle`, `SheetDescription`, `SheetClose` | — | `Dialog` |
| `Sidebar` | `SidebarStrip`, `SidebarHeader`, `SidebarContent`, `SidebarFooter` | — | — |
| `Skeleton` | — | — | — |
| `Spinner` | — | — | — |
| `Switch` | — | — | `Switch` |
| `Table` | `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption` | — | — |
| `Tabs` | `TabsList`, `TabsTrigger`, `TabsContent` | — | `Tabs` |
| `Textarea` | — | — | — |
| `Toaster` (with `toast()`) | — | — (mount `Toaster` once) | `Toast` |
| `Tooltip` | `TooltipTrigger`, `TooltipContent` | `TooltipProvider` (wrap once near the app root) | `Tooltip` |

`Button` takes `loading` (and optionally `loadingText`). `Skeleton` is hidden from
assistive technology, so set `aria-busy` on the region that is loading.

`Alert` is `role="status"`, and `role="alert"` when `destructive`. `AlertTitle` and
`CardTitle` take `as` to set the heading level, and `Table` takes `scrollLabel` to name
its scroll region.

Use `ConfirmDialog` instead of `window.confirm`, and `ErrorState` (not `EmptyState`)
when loading failed.

`Field` ties a label, help text and an error to one control, so you write no ids:

```tsx
<Field label="Email" help="Use your work address." error={errors.email} required>
	<Input type="email" />
</Field>

<Field label="Role">
	<Select>
		<SelectTrigger>…</SelectTrigger>
		<SelectContent>…</SelectContent>
	</Select>
</Field>
```

The child must be the control itself (or `Select`), not a wrapper around it (in development
`Field` warns about that). Use
`orientation="horizontal"` for `Checkbox` and `Switch`. A non-empty `error` marks the
control invalid. Validation is your app's.

Mount `<Toaster />` once near the root, then call `toast()` from any client code:

```tsx
toast("Saved");
toast.success("Changes saved", { description: "Your profile is up to date." });
toast.error("Could not save");
const id = toast("Report archived", { action: { label: "Undo", onClick: restore } });
toast.dismiss(id);
```

Three show at a time and newer ones wait; errors can take it to five. They close after 5 seconds (warnings 8), and an
error or a toast with an action stays at least 10. F8 moves the focus to them and Escape
closes one.

`ThemeToggle` is also exported as a component — see [Dark mode](#dark-mode) below.
Where a "Radix primitive" is named, that's where the accessibility behavior
(focus management, keyboard nav, ARIA attributes) comes from; components with
no Radix primitive are plain styled HTML elements.

### App shell

`AppShell` is the frame of a signed-in page. Your app passes its own links, so it works
with any router. In Next.js, in a layout:

```tsx
"use client";

import { AppShell, NavGroup, NavItem, Sidebar, SidebarContent } from "@kornorg/design-system";
import { ChartColumn, ClipboardCheck, House } from "lucide-react";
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
					<NavItem asChild active={path === "/approvals"} icon={<ClipboardCheck />} badge={3} badgeLabel="3 pending">
						<Link href="/approvals">Approvals</Link>
					</NavItem>
					<NavItem asChild active={path === "/reports"} icon={<ChartColumn />}>
						<Link href="/reports">Reports</Link>
					</NavItem>
				</NavGroup>
			</SidebarContent>
		</Sidebar>
	);
	return <AppShell sidebar={sidebar} header="Acme">{children}</AppShell>;
}
```

Without a router, `NavItem` is a plain anchor:

```tsx
<NavItem href="/reports" active>Reports</NavItem>
```

- `AppShell` renders `<main>`, so a page inside it must not. Start the page with a
  `PageHeader` (its `h1`) and put each titled part in a `PageSection` (an `h2`).
- Below 768px the sidebar is a sheet behind a menu button. Following any link in it
  closes it.
- `SidebarHeader` and `SidebarFooter` stay in place while the links scroll: use them for
  an account switcher or a user menu.
- Keep state inside the sidebar controlled by your app (a select's value, an open
  section): the phone sheet unmounts it when closed.
- For top navigation, leave out `sidebar` and put
  `<nav aria-label="Main" className="flex gap-1 overflow-x-auto">` with `NavItem`s in
  `header`.
- For a bar only on small screens (your logo beside the menu button), pass
  `headerProps={{ className: "md:hidden" }}`.
- Set `--sidebar-width` (default `16rem`) and `--header-height` (default `3.5rem`) on
  `:root`, not on the `AppShell`: the sheet is rendered outside it.
- In an Electron app with a hidden title bar, put this first in the `Sidebar`:
  `<SidebarStrip style={{ WebkitAppRegion: "drag" } as React.CSSProperties} />`. The top
  bar takes the same `style` through `headerProps`; mark its buttons `no-drag`.

### Accessibility

Radix is a dependency here specifically for accessible primitives — focus
management, keyboard navigation, and ARIA wiring on every component listed
with one above. That's asserted in CI, not just assumed:

- **`@axe-core/playwright` scans the full showcase** (`/design-system`, every
  component, one page) in both light and dark on every PR
  (`.github/workflows/e2e.yml`, `e2e/accessibility.spec.ts`) — ARIA
  roles/labels/state, Dialog focus trapping, keyboard operability, landmark
  structure.
- **Every theme's color tokens are checked for WCAG contrast**: all feels ×
  light/dark, foreground/background pairs and control borders, computed directly from the
  `oklch()` token values (`scripts/check-contrast.mjs`) and asserted in
  `pnpm test` (`src/__tests__/theme-contrast.test.ts`) so a token change that
  regresses contrast fails CI. The numbers are recorded in
  [`docs/accessibility/contrast.md`](./docs/accessibility/contrast.md) rather
  than left to be re-derived by hand.
- **The axe scan excludes its `color-contrast` rule**: the token check above measures
  contrast instead, and holds `Button` and `Badge` text, including
  `primary-foreground` on `primary`, to 4.5:1, including hovered buttons and `primary-text`
  (known gaps in older themes are listed in the report). See
  [ADR-0014](./docs/adr/0014-accessibility-verified-in-ci.md) for the
  reasoning and exactly what's covered by which check.

### Dark mode

Every theme ships both a `:root` (light) and a `.dark` token set, so switching
mode is just toggling the `dark` class on `<html>` — no per-theme wiring. The
package exports the pieces to do that for you:

- `<ThemeScript />` — a blocking inline script that applies the stored choice
  before first paint (otherwise a light flash precedes a dark page). Render it
  inside `<head>`, and add `suppressHydrationWarning` to `<html>` since the
  class it writes is not present in the server-rendered markup.
- `<ThemeToggle />` — an icon button that switches mode. Pass `withSystem` to
  cycle light → dark → system instead of a plain light/dark flip.
- `useTheme()` — `{ theme, resolvedTheme, setTheme, mounted }` for building a
  custom control.

```tsx
// app/layout.tsx
import { ThemeScript } from "@kornorg/design-system";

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

#### With a Content-Security-Policy

With a nonce-based policy, pass the request's nonce (the one your middleware or
proxy put in the header):

```tsx
const nonce = (await headers()).get("x-nonce") ?? undefined;
// ...
<ThemeScript nonce={nonce} />
```

With a hash-only policy, allow the script by its hash and render `<ThemeScript />`
as above:

```ts
import { THEME_INIT_SCRIPT_HASH } from "@kornorg/design-system/theme-script";

const csp = `script-src 'self' '${THEME_INIT_SCRIPT_HASH}'`;
```

The hash is for the default storage key. For your own `storageKey`, hash
`getThemeInitScript(storageKey)` yourself.

#### Vite, Electron and plain HTML

React does not run a `<script>` it renders in the browser, so a client-only app
loads the script from its HTML. In a Vite or Electron app, write it into the folder
served as is (`public/`) from `vite.config.ts`, so every dev run and build has the
installed version:

```ts
import { mkdirSync, writeFileSync } from "node:fs";
import { THEME_INIT_SCRIPT } from "@kornorg/design-system/theme-script";

mkdirSync("public", { recursive: true });
writeFileSync("public/theme-init.js", THEME_INIT_SCRIPT);
```

Without a build step, copy
`node_modules/@kornorg/design-system/dist/theme-init.js` next to your HTML.

Then load it in the `<head>` of `index.html`, as a plain (not `module`) script:

```html
<script src="./theme-init.js"></script>
```

This works under `script-src 'self'`. The relative path also works over `file://`
(Electron; set Vite's `base` to `"./"`); an app with nested client-side routes uses
`/theme-init.js`.

Dependency-free by design; if your app already uses `next-themes`, prefer that
and use only the token layer from here (i.e. skip `class="dark"` manually).

### Feels (themes)

The same components ship in multiple "feels" — pick one by importing its stylesheet.
Each product has its own; [Themes](./docs/THEMES.md) says what every theme shares, what
one may vary and how to add one.

| Feel | Import | Look |
|------|--------|------|
| Modern Neutral | `@kornorg/design-system/themes/modern-neutral.css` | Zinc neutrals, indigo accent, 8px radius |
| Cobalt | `@kornorg/design-system/themes/cobalt.css` | Dark-first studio look, electric cobalt-blue accent, 6px radius |
| Spartan | `@kornorg/design-system/themes/spartan.css` | Zinc neutrals with a green accent (#18453B), 8px radius |
| Jade | `@kornorg/design-system/themes/jade.css` | Warm-stone neutrals, teal accent, amber warmth, 8px radius |
| Sprout | `@kornorg/design-system/themes/sprout.css` | Warm cream ground, fresh spring-green primary, sunny sand accent, generous 16px radius — friendly and rounded |
| Warm | `@kornorg/design-system/themes/warm.css` | Cream and clay neutrals, toasted-amber primary, golden warning, 10px radius — a hearth-lit look |
| Walrus | `@kornorg/design-system/themes/walrus.css` | Tusk-ivory ground, sea-ink text, deep teal primary (glacial in dark), 10px radius — a cold-water look |
| Plum | `@kornorg/design-system/themes/plum.css` | Violet-tinted neutral greys, violet-purple accent, 8px radius |
| Paper | `@kornorg/design-system/themes/paper.css` | Warm paper neutrals (cool green-grey in dark), burgundy primary (rose in dark), 10px radius |
| Lime | `@kornorg/design-system/themes/lime.css` | Warm-green-tinted neutral greys, bright lime primary in both modes with deep green `primary-text` in light, 8px radius |
| Coral | `@kornorg/design-system/themes/coral.css` | Warm paper ground, green-black ink, coral primary, 10px radius |
| Magenta | `@kornorg/design-system/themes/magenta.css` | Dark-first: magenta on cool near-black, cool light grey in light, 8px radius |

`@kornorg/design-system/styles.css` re-exports Modern Neutral as the default. Some
feels also have their own Claude Design project (see `.design-sync/NOTES.md` for which).

## Developing

```bash
pnpm dev            # run the component showcase at /design-system
pnpm build          # build the package → dist/ (JS + .d.ts + styles.css + fonts)
pnpm check:fix      # Biome lint + format
pnpm test           # Vitest unit tests
pnpm e2e            # Playwright (also on every pull request)
pnpm check:contrast # Regenerate docs/accessibility/contrast.md after a token change
pnpm themes:distance # How far apart the themes' primary colours are
```

- **Components** live in `src/components/ui/` (one file each), re-exported from
  `src/components/ui/index.ts`. Styling tokens are in `src/styles/themes/*.css`
  (one file per feel); `src/tokens.ts` types the values with no CSS backing
  (spacing, type scale, font weights) and `scripts/build-css.mjs` resolves the
  default theme's CSS to literal values for the rest.
- **The package build** (tsdown + Tailwind CLI) emits `dist/` — see
  [ADR-0011](./docs/adr/0011-design-system-package.md) and
  [ADR-0015](./docs/adr/0015-typescript-7-and-tsdown.md) (TypeScript 7, tsdown).
- **Adding/changing components**: edit source, run `pnpm build`, then re-sync to
  Claude Design with `/design-sync` (it reads the built `dist/`). The sync inputs
  live in `.design-sync/`.

## Stack

| Tool | Purpose |
|------|---------|
| [React 19](https://react.dev) + [Radix UI](https://www.radix-ui.com) | Components |
| [Tailwind CSS v4](https://tailwindcss.com) | Token-driven styling |
| [tsdown](https://tsdown.dev) + [TypeScript 7](https://www.typescriptlang.org) | Library build (ESM + `.d.ts`) |
| [Biome](https://biomejs.dev) | Linter + formatter |
| [Vitest](https://vitest.dev) / [Playwright](https://playwright.dev) | Tests |
| [Next.js](https://nextjs.org) | Component showcase / docs surface |

## Documentation

Released versions and what changed in each are in [`CHANGELOG.md`](./CHANGELOG.md).
Decisions live in [Architecture Decision Records](./docs/adr); operational
runbooks (e.g. [lockfile recovery](./docs/maintenance/pnpm-lockfile.md)) in
[`docs/maintenance/`](./docs/maintenance). Superseded and historical
documentation lives in [`docs/archive/`](./docs/archive) — its contents are
historical records only and must not be used to understand the current state
of the project or to inform new work.

> Uses pnpm pinned via `packageManager`. Run `corepack enable` once so your
> local pnpm matches the project ([ADR-0016](./docs/adr/0016-pnpm-12.md)).
