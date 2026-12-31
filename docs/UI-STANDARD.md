# UI standard

The rules every product's interface must meet. Written for version 0.16.0 of
`@kornorg/design-system`. To move an app onto the library, see the
[adoption guide](./ADOPTION.md).

## How to use this document

Builders: follow every rule. Where the library does not meet one yet
([known gaps](#11-known-gaps-in-the-library-today)), the app must still meet it.

Judges: answer each rule pass, fail or unknown. Use unknown when the evidence is missing, and
name what is missing. A rule marked **advice** never blocks. A rule that does not apply to a
page is n/a.

Check codes:

| Code | Evidence |
|---|---|
| S | Screenshots at 390px and 1280px wide, light and dark, one per state |
| T | The accessibility tree |
| M | A measurement in a real browser: computed style, box size or pixels |
| K | A run of the live app with the keyboard and the pointer |
| R | The source code |

**Rubric** is the ID of the evaluation criterion the rule grounds (A purpose and hierarchy,
B consistency, C states, D forms and risky actions, E readability and access, F variants,
G taste, J journeys). A dash means the rubric has no criterion for it: check it by measurement
or from source.

WCAG numbers refer to [WCAG 2.2](https://www.w3.org/TR/WCAG22/). The target is level AA.
**House** marks our own rule, including where we adopt a level AAA value.

## 1. Layout and responsiveness

| # | Rule and threshold | Check | Rubric | Source |
|---|---|---|---|---|
| 1.1 | Each page works at 390px and 1280px: nothing is cut off, overlapped or hidden. | S | E1 | House |
| 1.2 | No page scrolls sideways at 320px, 390px or 1280px: the document's `scrollWidth` is no more than its `clientWidth`. A data table may scroll inside its own region. | M | E1 | 1.4.10 |
| 1.3 | At 390px the content is rearranged, not shrunk: columns stack, side by side actions wrap, and body text keeps its size. | S | F1 | House |
| 1.4 | Every main action available at 1280px can be reached at 390px. | S, T, K | F2 | House |
| 1.5 | At 200% text size, and with WCAG text spacing applied, no content or function is lost. | M, S | E1 | 1.4.4, 1.4.12 |
| 1.6 | A signed-in web app uses `AppShell`: one `<main>`, a skip link, and a sidebar that becomes a sheet below 768px. | T, R | — | 2.4.1 |
| 1.7 | Repeated navigation keeps the same order on every page. | S, T | — | 3.2.3 |
| 1.8 | The current place is shown by an active `NavItem` (which sets `aria-current="page"`), a breadcrumb or a back link. n/a on single-page flows. | S, T | A4 | House |
| 1.9 | Each page starts with a visible title that says what it is (`PageHeader`), and the document title matches it in meaning. | S, T | A1 | 2.4.2 |
| 1.10 | Where a view or dialog has a main task, exactly one button in it uses the `primary` variant. | S, R | A2 | House |
| 1.11 | At 1280×800 the main content or main action is visible without scrolling. | S | A3 | House |
| 1.12 | Related items are grouped: the space between groups is larger than the space inside them. | S | A5 | House |
| 1.13 | Edges of stacked and side by side blocks line up, within 1px. | S, M | B3 | House |
| 1.14 | Spacing in the app's own code uses the library's scale (0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px; Tailwind steps 0 to 16). No arbitrary spacing values such as `p-[13px]`. | R | — | House |
| 1.15 | A line of running text is no longer than 80 characters. Use `max-w-prose`. | S, M | — | House (1.4.8, AAA) |

## 2. Colour and contrast

| # | Rule and threshold | Check | Rubric | Source |
|---|---|---|---|---|
| 2.1 | Colours come from theme tokens only. No palette classes (`text-red-600`), hex, `rgb()`, `hsl()` or `oklch()` outside a theme file. | R | B2 | House |
| 2.2 | Text contrast is at least 4.5:1, in every state including hover, focus, selected and error. Large text (24px, or 18.66px bold) needs 3:1. Disabled controls and logos are exempt. | M | — | 1.4.3 |
| 2.3 | Icons that carry meaning, and the graphics needed to identify a control or its state, contrast at least 3:1 with what is next to them. | M | — | 1.4.11 |
| 2.4 | A border that identifies a control (an input, an unchecked box) or carries meaning (an error, a selection) is at least 3:1. Purely decorative borders are exempt. | M | — | 1.4.11 |
| 2.5 | A focus indicator is at least 3:1 against adjacent colours. | M | — | 1.4.11 (2.4.13, AAA, also asks 3:1) |
| 2.6 | Colour is never the only signal: state, error, selection and series also have text, an icon or a shape. | S | E2 | 1.4.1 |
| 2.7 | Every page meets this section in light and dark. In dark mode every panel, image, icon and border fits the dark theme. | S, M | F3 | House |
| 2.8 | Words are never written in `text-success`, `text-warning` or `text-destructive` on a page or card. Put status colour on the icon and border beside them. | R, M | — | House |

## 3. Typography and consistency

The library's type scale (size / line height): `xs` 12/16, `sm` 14/20, `base` 16/24, `lg` 18/28,
`xl` 20/28, `2xl` 24/32, `3xl` 30/36, `4xl` 36/40, `5xl` 48/48. Weights: 400, 500, 600, 700.

| # | Rule and threshold | Check | Rubric | Source |
|---|---|---|---|---|
| 3.1 | All text uses a size from the scale above. | R, M | — | House |
| 3.2 | No rendered text is smaller than 12px. | M | E1 | House |
| 3.3 | Each page has exactly one `h1`, and heading levels are not skipped. `PageHeader` renders the `h1`, `PageSection` an `h2`, `CardTitle` an `h3`. | T | — | House (1.3.1) |
| 3.4 | The product uses one font family for text (mono only for code and data), and heading sizes step down with level. | S, M | B4 | House |
| 3.5 | Buttons with the same role look the same: variant, height, shape and colour. | S | B1 | House |
| 3.6 | Inputs, cards, tables and badges are the library's components and look like its [showcase](https://lurking-walrus.github.io/design-system/) in the product's theme. | S, R | B2 | House |
| 3.7 | Icons come from one set and style (the library uses `lucide-react`), and each matches its meaning. | S, R | B5 | House |
| 3.8 | The same thing has the same name everywhere. | S, T | B6 | 3.2.4 |
| 3.9 | **Advice.** The page is closer to the product owner's "good" examples than to the "bad" ones. | S | G1 | House |
| 3.10 | **Advice.** At least one deliberate choice makes the product recognizable. | S | G2 | House |

## 4. Interaction and journeys

| # | Rule and threshold | Check | Rubric | Source |
|---|---|---|---|---|
| 4.1 | Everything interactive shows a visible focus indicator when reached by keyboard. Use the library's 2px `ring`. | K, S | — | 2.4.7 |
| 4.2 | No state (invalid, selected, hover, loading) removes, fades or thins the focus indicator. | K, M | — | House (2.4.7) |
| 4.3 | A focused element is never entirely hidden by sticky bars, toasts or other content. | K, S | E1 | 2.4.11 |
| 4.4 | Every function works with the keyboard alone, including all content inside dialogs, sheets, menus and toasts. | K | — | 2.1.1 |
| 4.5 | Focus never gets stuck: each overlay closes with Escape, or its own button while work is running, and focus returns to where it was. | K | J5 | 2.1.2 |
| 4.6 | Focus order and reading order match the visual order. | K, T, S | E4 | 2.4.3, 1.3.2 |
| 4.7 | Every control has an accessible name and the right role and state. Icon-only buttons have an `aria-label`. | T | E3 | 4.1.2 |
| 4.8 | Link and button names make sense read alone. No bare "Click here", "More" or "Open". | T | E3 | House (2.4.4) |
| 4.9 | Pointer targets are at least 24×24 CSS px, or meet a WCAG spacing or inline exception. | M | — | 2.5.8 |
| 4.10 | At 390px, primary touch targets (the main action, navigation items, the menu button, close buttons) are at least 44×44. The library's default `Button` is 36px tall: add `h-11`. | M | — | House (2.5.5, AAA) |
| 4.11 | Hover is never the only way to reach information or an action: it also works on focus and touch. Tooltips do not show on touch, so they only repeat or add hints. | K, R | — | 2.1.1 |
| 4.12 | Content shown on hover or focus can be dismissed, can be hovered, and stays until the trigger is left. | K | — | 1.4.13 |
| 4.13 | Anything done by dragging can also be done with single taps or clicks. | K | — | 2.5.7 |
| 4.14 | A user can reach the goal of each main task. | K | J1 | House |
| 4.15 | They reach it within the step limit set for that journey. | K | J2 | House |
| 4.16 | The next step is always visible. No guessing and no typed URLs. | K, S | J3 | House |
| 4.17 | Each step has a way back or cancel that does not lose entered work. | K | J5 | House |
| 4.18 | Each request for information is needed at that step, and nothing is asked twice in one process. | K, S | J6 | 3.3.7 |
| 4.19 | Signing in does not require remembering or solving something without an alternative: password managers and paste work. | K | — | 3.3.8 |

## 5. States and feedback

Every view that loads data has four states: loading, failed, empty and content. Check them in
that order. A failed load must never show the empty state.

| # | Rule and threshold | Check | Rubric | Source |
|---|---|---|---|---|
| 5.1 | Loading shows a sign of work that keeps the page layout (`Skeleton`, or `Spinner` with a label), and the loading region has `aria-busy="true"`. | S, T | C2 | House |
| 5.2 | A failed load shows `ErrorState`: what went wrong, what to do, and a retry where retrying can work. | S, T | C3 | House |
| 5.3 | An empty result shows `EmptyState`: what will appear here and a next step. | S | C1 | House |
| 5.4 | No page shows raw errors, stack traces, `undefined`, `null`, `NaN` or placeholder text. | S, T | C4 | House |
| 5.5 | Every action gives visible feedback within 1 second. | K | J4 | House |
| 5.6 | A completed action is confirmed by a visible change or a toast. | S, T, K | C5 | House |
| 5.7 | A button that starts async work uses `loading`: it shows progress and cannot be activated twice. | K, R | J4 | House |
| 5.8 | Status messages are announced without moving focus (`role="status"` or `role="alert"`, or `toast()`). | T, R | — | 4.1.3 |
| 5.9 | A disabled control looks disabled, and the reason is visible or nearby. | S, T | C6 | House |
| 5.10 | A destructive action looks different from the primary one (`destructive` variant) and asks for confirmation (`ConfirmDialog`) or offers undo. Never `window.confirm`. | S, K, R | D3 | House (3.3.4) |
| 5.11 | An error that needs action stays on the page (`Alert`, `ErrorState` or a `Field` error). A toast is never its only place. | S, R | C3 | House |
| 5.12 | Toasts keep the library's timing: at least 5s, warnings 8s, errors and toasts with an action 10s. A toast with more than 80 characters of text sets `duration` to 10000 or more. | R, M | — | House (2.2.1) |
| 5.13 | A toast's action is also available somewhere else. A keyboard user cannot reach a toast while a dialog or sheet is open. | K, R | — | House (2.1.1) |

## 6. Forms

| # | Rule and threshold | Check | Rubric | Source |
|---|---|---|---|---|
| 6.1 | Every control has a visible label that is not only a placeholder. Use `Field`, with the control as its direct child. | S, T, R | D1 | 3.3.2 |
| 6.2 | Each error is text with an icon, beside its control, and tied to it (`aria-invalid`, `aria-describedby`). `Field`'s `error` does this. | S, T | D2 | 3.3.1 |
| 6.3 | The error says how to fix the problem where the fix is known. | S | D2 | 3.3.3 |
| 6.4 | Required fields are marked by more than colour. `Field required` adds an asterisk and `aria-required`. | S, T | E2 | 1.4.1, 3.3.2 |
| 6.5 | After a failed submit, focus moves to the first invalid control and entered values are kept. | K | J5 | House |
| 6.6 | Inputs that collect the user's own details set the matching `autocomplete`. | R | — | 1.3.5 |
| 6.7 | A submit that makes a legal or financial commitment, or changes or deletes stored user data, can be reversed, checked or confirmed. | K | D3 | 3.3.4 |
| 6.8 | Each button says what it does ("Save changes"), not "OK" or "Submit". | S, T | D4 | House |

## 7. Motion

| # | Rule and threshold | Check | Rubric | Source |
|---|---|---|---|---|
| 7.1 | With `prefers-reduced-motion: reduce`, nothing slides, zooms, spins or pulses. Use Tailwind's `motion-safe:` or `motion-reduce:`. | M, R | — | House (2.3.3, AAA) |
| 7.2 | Interface transitions last 200ms or less. Looping loading indicators are exempt. | M, R | — | House |
| 7.3 | Anything that starts by itself, moves for more than 5s and sits beside other content can be paused, stopped or hidden. | S, K | — | 2.2.2 |

## 8. Content

| # | Rule and threshold | Check | Rubric | Source |
|---|---|---|---|---|
| 8.1 | Headings, labels, buttons and menu items use sentence case. | S | B6 | House |
| 8.2 | Wording is plain: no internal terms, codes or IDs that a user would not know. | S | E5 | House |
| 8.3 | An error says what happened and what to do next. | S | C3 | House |
| 8.4 | No placeholder or sample text is shipped ("Lorem ipsum", "TODO", "Test"). | S, T, R | C4 | House |

## 9. Testing these rules

| # | Rule and threshold | Check | Rubric | Source |
|---|---|---|---|---|
| 9.1 | A test of colour asserts computed style or pixels, never class names: a class can be present and still lose in the cascade or compile to nothing. | R | — | House |
| 9.2 | A change to the interface changes only what its stated intent says. Compare before and after screenshots. | S | F4 | House |

## 10. Platforms that are not React

Sections 2, 5, 6 and 8 apply in meaning everywhere there is a screen. The library's components
are React only. Outputs planned for other platforms are in
[issue #223](https://github.com/lurking-walrus/design-system/issues/223).

**Native Apple apps.** Follow Apple's
[Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines)
for navigation, controls, type and target sizes. Use the library's token values once they are
exported. The library ships nothing for Swift today.

**Command-line tools.** Follow [clig.dev](https://clig.dev/). `-h` and `--help` show help.
The exit code is 0 on success and non-zero on failure. No meaning is carried by colour alone.
Colour is off when `NO_COLOR` is set and not empty, or when the output is not a terminal. The
library ships nothing for terminals today.

**Plain HTML and email.** Use semantic HTML: real headings, buttons, links, labels and tables.
In HTML pages, take colours from `themes/<name>.vars.css`. The package also ships complete
stylesheets and `theme-init.js` (see [Not React](./ADOPTION.md#8-not-react)). For email,
`@kornorg/design-system/tokens` gives values without CSS variables, but colours are `oklch()`
and for `modern-neutral` only; many mail clients need hex, which the library does not ship.

**Games.** This standard applies to menus and settings, not to play. The library ships nothing
for game engines today.

## 11. Known gaps in the library today

Using the library does not by itself make a page pass. Contrast figures are from the theme
tokens across all seven themes, light and dark.

| Gap | Rule | What to do in the app |
|---|---|---|
| The `--input` border of `Input`, `Textarea`, `Select` and `Checkbox`, and the unchecked `Switch` track, are about 1.2:1 to 1.7:1. | 2.3, 2.4 | No app-side fix is advised short of overriding the token. |
| Text on solid fills is under 4.5:1 in some themes: `primary` and `destructive` buttons and badges, and `success` badges (as low as about 3:1). The contrast check allows 3:1 for these. | 2.2 | Check your theme and mode. |
| `text-primary` (the `link` button) is under 4.5:1 in two theme modes. `text-success`, `text-warning` and `text-destructive` are under 4.5:1 in several. | 2.2 | Do not use status colours for words. Check links. |
| `Alert`'s icon on its tint is about 2.85:1 for warning in all themes, and for success in one. Its translucent border is about 1.9:1. | 2.3 | The words carry the meaning. |
| `Dialog`'s close button is drawn at 70% opacity, its focus ring included, which puts the ring under 3:1 in some themes (lowest about 2.2:1). | 2.5, 4.2 | Check your theme. |
| `Switch` has no invalid style. A checked, invalid `Checkbox` shows almost no red. | 2.6, 6.2 | Rely on the `Field` error text. |
| `Field` does not wire a control wrapped in another element, and gives no warning. | 6.1 | Make the control the direct child. |
| `ConfirmDialog` has no place for an error. | 5.11 | Put it in `description`, as in the [adoption guide](./ADOPTION.md#4-states-every-page-needs). |
| `Dialog` and `AlertDialog` have no maximum height, scrolling or side margin. | 1.1 | Add `max-h-[85dvh] overflow-y-auto` and a width such as `w-[calc(100%-2rem)]`. |
| `Dialog`'s close button is 16px, `Checkbox` 16px and `Switch` 20px high. `Button`, `Input`, `Select` and tabs are under 44px by default. | 4.9, 4.10 | Check spacing; enlarge primary targets. |
| `Dialog`, `AlertDialog`, `Select`, `Tooltip` and the `Switch` thumb animate under reduced motion. | 7.1 | Add a reduced-motion override. |
| `color-scheme` is never set, so native scrollbars and pickers stay light in dark mode. | 2.7 | Set it on `:root` and `.dark`. |
| `AlertTitle` is always `h5`, `CardTitle` always `h3`. | 3.3 | Use another heading element where the level is wrong. |
| `Alert` is always `role="alert"`, even for plain information. | 5.8 | Pass `role="status"` or another role. |
| Every `Table` region is named "Scrollable table", and the name cannot be changed. | 4.7 | Name the table itself with a `TableCaption`. |
| Toasts: a new toast can scroll a focused one out of view, `toast.dismiss` on a focused toast drops focus, nothing shows that more are above, and links inside use the browser's focus ring. | 4.1, 4.3 | Keep toasts short, without links. |
| No component yet for radio groups or dropdown menus. | 3.6 | Keep your own, styled with tokens. |
| No command that checks an app against these rules. | All | Check with the codes above. |
| Browser tests run in Chromium only. CI runs one browser scan: axe on the showcase, default theme, WCAG 2.0 and 2.1 A/AA, with colour contrast off and no overlay opened. No screen reader, Safari, Firefox or iOS testing. | All | Do not treat a green library build as proof. |
