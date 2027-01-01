# Changelog

All notable changes to `@kornorg/design-system` are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.22.3] - 2026-12-31

### Fixed

- Theme `warm`: the light focus ring is a slightly greyer, more golden amber, so that a focused
  field no longer reads as an invalid one. **Apps on `warm` will see this change in light
  mode**; `primary` and dark mode are unchanged.
- Theme `paper`: the dark focus ring is a slightly paler rose than `primary`, for the same
  reason. Light mode is unchanged.

## [0.22.2] - 2026-12-31

### Fixed

- Theme `coral`: the focus ring is now the theme's ink (dark on light, light in dark mode)
  instead of the brand red, which read as an error beside an invalid form. **Apps on
  `coral` will see a dark focus ring in light mode and a near-white one in dark mode.**
- The contrast check holds `ring` at least 0.15 ΔE-OK from `destructive`. `warm` (light) and
  `paper` (dark) miss it and are recorded; their colours are unchanged.

## [0.22.1] - 2026-12-31

### Fixed

- Theme `paper` now draws the palette of the product it was made for; its neutrals and
  status colours were approximations. **An app that uses `paper` will look different:**
  - Light: slightly different paper surfaces, a greener and darker `muted-foreground`, a
    darker `warning` with a near-white label, and a lighter, translucent-ink `overlay`.
  - Dark: the neutrals turn from warm brown to cool green-grey, with a darker `card` and
    `popover`, and new `success` and `warning` fills.
  - `input` is a little stronger in both modes, so that it is 3:1 on `secondary` too.
  - Light `accent` is a shade lighter and dark `destructive` a shade lighter, so that
    `destructive` and `warning` words are 4.5:1 on `accent`.
  - The brand colour, light ink, radius and shadows are unchanged.
- The contrast check measures `input` on `secondary`, and `destructive` and `warning` as
  words on `accent`. Themes that miss them are recorded; their colours are unchanged.

## [0.22.0] - 2026-12-31

### Added

- Token `--primary-text` (utility `text-primary-text`): the brand as text or a thin stroke.
  It is `var(--primary)` in every earlier theme, so they look the same. The `link` button
  and the border of a checked `Checkbox` and `Switch` use it. It is in the token, Swift and
  terminal exports. A theme file of your own without it falls back to `--primary`.
- Theme `plum`: a violet-purple brand on neutral greys with a faint violet tint, 8px radius.
- Theme `paper`: a burgundy brand (`#6b183a` in light, `#faa9c1` in dark) on warm paper
  neutrals, 10px radius.
- Theme `lime`: a bright yellow-green brand with deep green `primary-text` and focus ring in
  light, on neutral greys with a faint warm-green tint, 8px radius.
- Theme `coral`: warm paper neutrals, deep green-black ink and a coral brand with an ink
  label in light, 10px radius.
- Theme `magenta`: dark-first, magenta on cool near-black, cool light grey in light, 8px
  radius.
- `pnpm themes:distance` prints the hues still free for a new theme, and
  [Themes](./docs/THEMES.md) records them.
- The contrast check measures `primary-text`, the focus ring, hovered button labels and the
  checked switch thumb against its ring, and `input` on `muted` (earlier themes that miss it are
  recorded).
  Pairs that earlier themes miss are recorded and may not get worse.

### Changed

- The theme distance rule: two hued primaries may be 20° of hue apart, instead of 30°, when
  the themes' `background` differs by at least 0.035 in OKLab, or their `foreground` differs
  in tint by at least 0.04. Two pairs
  pass under it and left the list of kept pairs: `jade` and `sprout`, `spartan` and `walrus`.
- The checked `Switch` has a 2px border in `primary-text` and a ring of the same colour round
  its thumb, and an invalid checked `Switch` has a gap inside its red border and a smaller
  thumb.
  - A valid checked switch shifts some faint edge pixels in every theme (135 to 184 per
    switch at 1x, each at most 11 of 255).
  - An invalid checked switch changes visibly in every theme, on purpose: the gap and the
    smaller thumb move about 308 to 388 pixels at 1x.
  - Adopters' pixel-comparison baselines for switches need updating.

No earlier theme's colours changed.

## [0.21.1] - 2026-12-31

### Fixed

- The label on `primary` is now at least 4.5:1 in every theme and mode. Two light themes
  were under it, and their `primary` and `ring` are darker. Dark mode is unchanged.
  - `modern-neutral` light: `oklch(0.585 0.233 277.1)` to `oklch(0.5102 0.2618 276.94)`,
    which paints `#4f39f6` (label 4.38:1 to 6.19:1).
  - `cobalt` light: `oklch(0.58 0.17 245)` to `oklch(0.537 0.17 239.7)` (label 4.03:1 to
    4.70:1). The hue value moves so the painted colour keeps its hue. The `link` button
    in this theme now passes 4.5:1 too.
- The contrast check holds `primary-foreground` on `primary` to 4.5:1 instead of 3:1.

## [0.21.0] - 2026-12-31

### Changed

- **Breaking:** the theme now called `jade` is renamed from its earlier, product-specific
  name, because themes carry neutral names. Its colours and other values are unchanged.
  There is no alias under the old name.

### Migration

For an app that uses this theme:

- Change the import to `@kornorg/design-system/themes/jade.css` (or `themes/jade.vars.css`).
- Token files are now `tokens/jade.json`, `tokens/jade.hex.css`, `swift/JadeTokens.swift`
  (the type is `JadeTokens`) and `terminal/jade.json`. The key in `tokens/tokens.json`
  and the theme name inside these files are `jade`.
- If the app stores a theme name or sets it as a class or attribute value, use `jade` and
  map a previously stored value in the app. The library stores only the light/dark mode,
  so its stored preference is not affected.

## [0.20.0] - 2026-12-31

### Added

- [Themes](./docs/THEMES.md): what every theme shares, what a theme may vary, one theme
  per product, and how to add one.
- A theme distinctness check, run with the tests: a new theme's `primary` must be at least
  30° of hue and 0.04 in the OKLab a/b plane from every other theme's, in light and dark.
  The six pairs that were already closer are kept and may not get closer.
  `pnpm themes:distance` prints the table. A near-neutral primary (chroma under 0.04) must
  also be 0.04 from a hued one, and 30° of hue if it still has a tint (chroma 0.02 or more).
- The docs (the adoption guide, the UI standard and the rest of `docs/`, without the
  archive) now ship in the npm package.

### Fixed

- The contrast and distance checks ignore commented-out CSS and reject a theme with two
  `:root` or `.dark` blocks.
- The tests find the themes by file name, so adding one does not mean editing them.

No theme's colours changed.

## [0.19.0] - 2026-12-31

### Added

- Token files for products that are not React, built from the theme CSS for every theme,
  light and dark:
  - `tokens/<name>.json` (Design Tokens format, sRGB hex) and the index `tokens/tokens.json`;
  - `tokens/<name>.hex.css`, the theme's custom properties in hex;
  - `swift/<Name>Tokens.swift`, colours, radii, spacing and type sizes for SwiftUI;
  - `terminal/<name>.json`, status colours as hex and ANSI-256.

  Each hex value is the sRGB value browsers paint (a channel outside sRGB is clipped). See
  "Not React" in the adoption guide.

## [0.18.0] - 2026-12-31

### Added

- `design-system-check`, a command that checks an app's source against the UI standard:
  palette classes, raw colours, arbitrary spacing, raw controls, status colour on words,
  `window.confirm`, a double Tailwind build and colour class assertions in tests. A baseline
  file lets an app with existing violations fail only on new ones. See "Check your app" in the
  adoption guide. No new dependencies; Node 20 or later.

## [0.17.1] - 2026-12-31

### Changed

- `--input` is at least 3:1 against `background`, `card` and `popover` in every theme,
  light and dark (WCAG 1.4.11). It was 1.2:1 to 1.7:1. `Input`, `Textarea`, `Select`,
  unchecked `Checkbox` and outline `Button` borders, and the unchecked `Switch` track,
  are visibly stronger. `--border` is unchanged.
- Text on `success` and `destructive` fills is at least 4.5:1 at rest in every theme (it
  was as low as 3.04:1).
  - White text kept, fill darkened, light mode: `destructive` in `cobalt` and `sprout`;
    `success` in `modern-neutral`, `spartan`, `jade` and `sprout`.
  - Foreground changed to near-black, dark mode: `destructive` in `modern-neutral`,
    `cobalt`, `spartan`, `jade` and `sprout`.
  - Foreground changed to pure white: `success` in `walrus` light.
- The contrast check scores colours as 8-bit screens paint them, and scores a control's
  border over the fill the control paints.

## [0.17.0] - 2026-12-31

### Changed

- **Behaviour change:** `Alert` is now `role="status"`, which screen readers announce
  politely, except `variant="destructive"`, which stays `role="alert"`. Before, every
  variant was `role="alert"`. Pass `role="alert"` if a message must interrupt, and update
  tests that look for `alert`.
- `Dialog`, `AlertDialog` and `ConfirmDialog` are at most 85% of the screen's height and
  scroll inside, with a 16px margin at each side on narrow screens. An app's own
  `max-h-*`, `w-*` or `overflow-*` class still wins. Anything that is not portalled, such
  as a hand-made dropdown, is now clipped at the dialog's edge.
- `Dialog`'s close button has a larger hit area (44px, or 24px with a fine pointer from
  768px) and a muted icon in place of 70% opacity. The icon has not moved. It stays in
  its corner while the dialog scrolls.
- With reduced motion, `Dialog`, `AlertDialog`, `Select`, `Tooltip`, the `Sheet` overlay
  and the `Switch` thumb no longer animate.
- `color-scheme` is `light` on `:root` and `dark` on `.dark`, so native scrollbars,
  pickers and autofill follow the mode.
- An invalid `Switch` has a destructive border. An invalid, checked `Checkbox` has a 2px
  destructive border with a gap around the fill.
- `engines.node` is `>=20` (was `>=24`): nothing in the package needs Node 24.

### Added

- `AlertTitle` and `CardTitle` take `as` (`h1` to `h6`). The defaults are unchanged.
- `Table` takes `scrollLabel`, the name of its scroll region. Default "Scrollable table".
- `Field` warns in the console, in development only, when its child is not a control.

### Fixed

- A tall dialog no longer runs off the screen with its buttons out of reach.
- The focus ring of `Dialog`'s close button is drawn at full strength.

## [0.16.0] - 2026-12-31

### Added

- `Toaster` and `toast()`: short messages from anywhere in the app, with `toast.success`,
  `toast.error`, `toast.warning`, an optional `description` and one `action`, and
  `toast.dismiss(id)`. Mount `<Toaster />` once. Three show at a time and the rest wait; errors can take it to five.
  Errors are announced assertively and the others politely. F8 moves the focus to them.
  It uses the Toast primitive from `radix-ui`, so there is no new dependency.

## [0.15.1] - 2026-12-31

### Changed

- Status colours darkened to meet 3:1 as icons and solid borders on the page, card and
  popover surfaces: `warning` in light mode in every theme (with a slightly darker
  `warning-foreground` in Sprout), and `success` in Cobalt light. `Alert`'s tinted
  background and translucent border are improved but still under 3:1.

## [0.15.0] - 2026-12-31

### Added

- `Field`: a label, optional help and error text for one control. It writes the ids,
  `aria-describedby`, `aria-invalid` and `aria-required` for `Input`, `Textarea`,
  `Select`, `Checkbox`, `Switch` and native elements. `orientation="horizontal"` puts a
  checkbox or switch before its label. It does no validation.

### Changed

- `SelectTrigger` and `Checkbox` with `aria-invalid` have the same destructive border
  as `Input`.

### Fixed

- A focused invalid `Input` or `Textarea` showed a faint red focus ring (below 3:1).
  Invalid controls now keep the normal focus ring and the destructive border.

## [0.14.0] - 2026-12-31

### Added

- `AppShell`: the frame of a signed-in page, with a skip link, an optional sidebar, an
  optional top bar and `<main id="main">`. Below 768px the sidebar moves into a sheet
  behind a menu button; following a link closes it. Set `--sidebar-width` (default
  `16rem`) and `--header-height` (default `3.5rem`) on `:root` to change the sizes.
- `Sidebar`, `SidebarStrip`, `SidebarHeader`, `SidebarContent` and `SidebarFooter`: the
  parts of the sidebar. `SidebarContent` is the `nav` landmark.
- `NavGroup` and `NavItem`: labelled groups of links. `NavItem` takes `active`
  (`aria-current="page"`), `icon`, `badge` and `badgeLabel`, and wraps any router's link
  with `asChild`. The sidebar scrolls to the current page when it mounts.
- `Sheet` and its parts: a dialog that slides in from the `left`, `right` or `bottom`.
- `PageHeader` and `PageSection`: one pattern for a page's title and its titled parts,
  with a description, actions and `headingLevel`. `PageHeader` also has a `breadcrumb` slot.

### Changed

- `AvatarFallback` has a border, so it stays visible on a surface of its own fill color.

### Fixed

- Colour border utilities (`border-primary`, `border-destructive`, …) now take effect in
  the complete theme stylesheets; previously every border used the default border colour.
  `border-transparent` (solid `Badge`, `Switch`) takes effect too.

## [0.13.0] - 2026-12-31

### Added

- `EmptyState`: icon, title, description and actions for content that has nothing in it,
  with `headingLevel` to keep the page outline correct.
- `ErrorState`: the same layout announced as an alert, with `onRetry` and `retryLabel`,
  for content that failed to load.
- `AlertDialog` and its parts: a confirm dialog that opens with the focus on Cancel.
  `AlertDialogAction` takes the `Button` props, including `variant` and `loading`.
- `ConfirmDialog`: a controlled confirm dialog to use instead of `window.confirm`. It
  waits for a promise returned by `onConfirm`.

## [0.12.0] - 2026-12-31

### Added

- `Spinner`: a loading indicator in sizes `sm`, `md` and `lg`, announced as a status with
  the `label` text (default "Loading"), or hidden with `decorative`. It holds still when
  the user asks for reduced motion.
- `Button` takes `loading` and `loadingText`. A loading button shows a spinner, sets
  `aria-busy` and cannot be activated; without `loadingText` it keeps its width and label.
  It also works with `asChild`.
- `Skeleton`: a placeholder block sized with `className`. Put `aria-busy` on the region
  that is loading.

## [0.11.0] - 2026-12-31

### Added

- `ThemeScript` takes a `nonce` prop, for a Content-Security-Policy that uses nonces.
- `@kornorg/design-system/theme-script`, importable from server code and build configs:
  `THEME_INIT_SCRIPT` (the script `ThemeScript` renders), `THEME_INIT_SCRIPT_HASH` (its
  `sha256-…` CSP source), `getThemeInitScript(storageKey)` and `THEME_STORAGE_KEY`.
- `@kornorg/design-system/theme-init.js`, the same script as a file, for Vite, Electron and
  plain HTML apps to load with `<script src>`.

### Fixed

- `useTheme`: `resolvedTheme` now follows an OS light/dark change while the theme is
  `system`.
- `useTheme`: every user of the hook on a page, and in other tabs, now sees a new choice.
  Before, a component still on `system` could also override an explicit choice on the next
  OS change.

## [0.10.1] - 2026-12-31

### Fixed

- `Alert`: title and description text in the `destructive`, `success` and `warning`
  variants now uses the `foreground` color, so it meets WCAG AA (4.5:1) in every theme,
  light and dark. Light-mode warning text was about 1.7 to 2.1:1. The variant color is
  still carried by the icon, the border and the tinted background.

## [0.10.0] - 2026-12-31

### Added

- `@kornorg/design-system/tailwind.css`, for apps that run their own Tailwind CSS v4
  build. Until now such an app got two sets of Tailwind utilities, and a plain `hidden`
  or `text-center` in the app could override the components' own variants (a blank
  `ThemeToggle` in dark mode, a centred `DialogHeader`). With this entry your build
  generates the components' classes itself. Import it after `tailwindcss`, then one
  variables-only theme:

  ```css
  @import "tailwindcss";
  @import "@kornorg/design-system/tailwind.css";
  @import "@kornorg/design-system/themes/cobalt.vars.css";
  ```

- `@kornorg/design-system/themes/<name>.vars.css` for all seven feels: only the custom
  properties, light and dark.

### Changed

- `tw-animate-css` is now a dependency, because `tailwind.css` imports it.

`styles.css` and `themes/<name>.css` are unchanged; apps without Tailwind need do
nothing. If you switch to the new entry, border colour utilities start to apply (for
example the red border of an invalid `Input`): the self-contained themes set a default
border colour outside any layer, which overrides them.

## [0.9.1] - 2026-12-28

### Fixed

- The package now ships the licence of its fonts: `dist/themes/fonts/OFL.txt`
  (Geist and Geist Mono, SIL Open Font License 1.1). Before, the `.woff2` files
  were published without it. No component, style or API changes. If you copy the
  font files elsewhere, copy `OFL.txt` with them.

## [0.9.0] - 2026-11-29

### Added

- New `walrus` feel: `@kornorg/design-system/themes/walrus.css`. Tusk-ivory
  ground with deep sea-ink text in light, near-black ocean with ivory text in
  dark, a deep teal primary (glacial teal in dark), and a 10px radius. Import
  it in place of your current theme stylesheet to use it; no component or API
  changes, and the existing six feels are untouched.

## [0.8.2] - 2026-11-29

### Security

- `<ThemeScript />` now escapes `<` in `storageKey` before writing it into its
  inline script. Before, a key containing `</script>` ended the element early
  during server rendering, so an app that built `storageKey` from untrusted
  input could have had markup or script injected. The default key, and any key
  without `<`, produces the same script as before. If you copied
  `theme-toggle.tsx` into your app, copy the change too.

## [0.8.1] - 2026-11-21

### Changed

- The package is now built with TypeScript 7 and tsdown (was TypeScript 6 and
  tsup) — see [ADR-0015](./docs/adr/0015-typescript-7-and-tsdown.md). No API
  change: every export from `@kornorg/design-system` and
  `@kornorg/design-system/tokens` has the same type as in 0.8.0, `dist/` has
  the same files, and the stylesheets are byte-identical. The `.d.ts` files
  are laid out differently (TypeScript 7's declaration emitter), which only
  matters if you diff them.

## [0.8.0] - 2026-08-27

### Changed

- `@kornorg/design-system/tokens` now exports `light` and `dark` — resolved
  literal color and shadow values for the default theme's two modes — in
  place of the old mode-less `colors` and `shadows` exports, which held
  `var(--x)` references that only resolved inside a DOM styling context.
  `radii` and `fontFamily` are unchanged. These values are now generated at
  build time from the theme's CSS (`scripts/generate-tokens.mjs` +
  `scripts/build-css.mjs`) instead of hand-maintained in `src/tokens.ts`, so
  the exported tokens can no longer drift from what the CSS actually ships.
  `src/tokens.ts` itself now only types the values with no CSS backing
  (spacing, type scale, font weights).

## [0.7.1] - 2026-08-27

### Added

- Accessibility is now verified in CI instead of assumed ([ADR-0014](./docs/adr/0014-accessibility-verified-in-ci.md)): an `@axe-core/playwright` scan of the full `/design-system` showcase, in both light and dark, runs in a dedicated workflow (`.github/workflows/accessibility.yml`); a WCAG contrast check over every theme's foreground/background token pairs runs in `pnpm test` and is recorded in [`docs/accessibility/contrast.md`](./docs/accessibility/contrast.md) (regenerate after a token change with the new `pnpm check:contrast`).

### Fixed

- `Table`'s horizontally scrollable wrapper had no way to reach it by keyboard, failing WCAG 2.1.1 — added `tabIndex`, `role="region"`, and an `aria-label`.
- Nudged `muted-foreground` and dark-mode `destructive` a few hundredths of L across the `cobalt`, `jade`, `modern-neutral`, and `spartan` themes to close token pairs that fell just short of WCAG AA contrast.

## [0.6.1] - 2026-08-27

### Changed

- No changes to the published package. The version bump satisfied
  `version-guard.yml`, whose publishable-path check also matches the new
  component test files added in this range (`src/components/ui/*.test.tsx`) —
  tests are exempt in intent but not yet in the check's path pattern.

## [0.6.0] - 2026-08-15

### Added

- `warm` theme — cream and clay neutrals, toasted-amber primary, 10px radius.
- A light/dark mode switching API exported from the package: `ThemeToggle`,
  `ThemeScript`, and `useTheme`. Mode is orthogonal to feel, so one toggle
  works across all themes; `ThemeScript` applies the stored choice before
  first paint to avoid a light-mode flash on a dark page.

## [0.5.0] - 2026-07-19

### Added

- `sprout` theme — warm cream ground, spring-green primary, sunny sand accent,
  16px radius.

## [0.4.0] - 2026-07-12

### Added

- `jade` theme (under an earlier name until 0.21.0) — warm-stone neutrals, teal accent, amber warmth, 8px
  radius.

## [0.3.0] - 2026-07-07

### Added

- `spartan` theme — zinc neutrals with a green accent, 8px radius.

## [0.2.0] - 2026-06-22

### Changed

- Renamed the `soundkata` theme to `cobalt`.

## [0.1.0] - 2026-06-19

### Added

- Initial release of `@kornorg/design-system`: components, design tokens, and
  bundled Geist fonts, distributed as an installable package with multi-theme
  support and an initial theme (later renamed `cobalt` in 0.2.0).

[Unreleased]: https://github.com/kornsour/design-system/compare/v0.8.0...HEAD
[0.8.0]: https://github.com/kornsour/design-system/compare/v0.7.1...v0.8.0
[0.7.1]: https://github.com/kornsour/design-system/compare/v0.7.0...v0.7.1
[0.6.1]: https://github.com/kornsour/design-system/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/kornsour/design-system/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/kornsour/design-system/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/kornsour/design-system/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/kornsour/design-system/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/kornsour/design-system/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/kornsour/design-system/releases/tag/v0.1.0
