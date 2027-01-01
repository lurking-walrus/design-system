# Themes

A theme is one file, `src/styles/themes/<name>.css`, holding a light (`:root`) and a dark
(`.dark`) set of token values. Components name tokens only, so every product shares the same
components, flows and colour rules, and none has to share its colours.

## One product, one theme

- A theme belongs to one product.
- A new product gets a new theme, built from the colour the product already has. It does not
  reuse or override another product's theme.
- An app that overrides brand tokens locally has made a theme the package cannot check. Add
  it to the package instead.
- Existing themes are not removed or recoloured to make room for a new one.

## What every theme shares

This is what the themes, the components and the checks do today. Where a theme or a component
falls short, it is listed under [known exceptions](#known-exceptions).

- **The same tokens with the same roles**, set in light and in dark: `background` and
  `foreground`; `card`, `popover`, `muted`, `primary`, `secondary`, `accent`, `destructive`,
  `success` and `warning`, each with its `-foreground`; `border`, `input`, `ring` and
  `overlay`. Radius, shadow and font tokens complete the set.
  `theme-parity.test.ts` fails when a token in `:root` is missing from `.dark`.
- **One brand hue on a quiet neutral.** `primary` carries the brand. Page surfaces have
  little or no colour.
- **Brand colour marks action and state**: the primary button, the `link` button, the focus
  ring, checked controls and the default badge. It does not fill large surfaces or set body
  text.
- **Status colours mean the same everywhere**: `destructive` is red, `success` green,
  `warning` amber. Colour is never the only signal
  ([UI standard 2.6](./UI-STANDARD.md#2-colour-and-contrast)).
- **Contrast floors**, checked in light and dark by `theme-contrast.test.ts`
  ([numbers](./accessibility/contrast.md)):
  - text pairs, including text on status fills and in `Alert` and `NavItem`, 4.5:1
    (`primary-foreground` on `primary`: 3:1);
  - `input` control borders, status colours as icons and borders, and the avatar outline,
    3:1.
- **Focus** is a solid 2px `ring`. Every theme's `ring` is at least 3:1 on `background` and
  `card` today; the contrast check does not measure it.
- **Dark mode is designed, not inverted**: a dark background, `card` and `popover` lighter
  than it, and `primary` lighter than in light mode, in the same hue family.
- **States are built from the tokens** by the components, so they match in every theme:
  hover lowers a fill's opacity (`primary/90`) or moves to `accent` or `muted`, and a disabled
  control is 50% opacity. Pressed has no style of its own.

There are no `info`, chart or sidebar tokens.

## What a theme may vary

- The brand hue and its chroma, in each mode.
- The tint of the neutrals.
- The radius (today 6px to 16px).
- Shadow tint, size and strength.
- The foreground on a fill: near-white or near-black, whichever passes.
- The font stack. Every theme uses Geist today; `sprout` adds rounded fallbacks.

## Known exceptions

| Themes | Exception |
|---|---|
| `modern-neutral`, `cobalt` (light) | `primary-foreground` on `primary` is under 4.5:1. |
| `cobalt` light, `spartan` dark | `primary` as text (the `link` button) is under 4.5:1. |
| All | The `Label` of a disabled control is 70% opacity, not 50%. |
| Several | Hovered `destructive` button text, and status colours as words, are under 4.5:1. See [known gaps](./UI-STANDARD.md#11-known-gaps-in-the-library-today). |
| `sprout` | A second hue: `accent` is a sand colour. |
| `walrus` | Cool `secondary` and `accent` on warm neutrals in light mode. |
| `cobalt`, `walrus`, `warm` | The dark `primary` turns 10° to 20° in hue from the light one. |
| `warm`, `spartan`, `sprout`, `gestplate` | The brand hue is near a status hue (amber or green), so the words or icon must carry the status. |

## How distinct a new theme must be

`theme-distance.test.ts` runs with `pnpm test` and compares every pair of themes' `primary`
colours, as painted in sRGB, in light and in dark. In **both** modes a new theme must be at
least:

- **30°** of OKLCH hue from every other theme, and
- **0.04** apart in the OKLab a/b plane. This is ΔE-OK without lightness, so a lighter or
  darker step of one colour does not count as a new colour.

A primary with chroma under 0.04 is **neutral**. Against a hued theme it must still be 0.04
apart in the a/b plane and, if its chroma is 0.02 or more, 30° of hue apart too: a greyed
copy of a theme is not a new colour. Two neutral themes must be at least 0.25 apart in OKLab
lightness.

**Why these numbers.** 30° falls in a gap in the current themes: the closest pairs measure
up to 28.3° in their closer mode, and the next pair 32.6°. Hue alone is too generous for
quiet colours, so the a/b distance asks that the difference be visible: 0.04 is what 30°
measures at a chroma of about 0.077, close to the quietest brand colour here (`spartan`,
0.073).

Six pairs were closer than this when the check was added. They are marked "kept" below and
listed in `CLOSE_PAIRS` in `scripts/lib/theme-distance.mjs`. The check fails if one of their
measures that is under its threshold gets smaller. Do not add a new theme to that list.

Only `primary` is measured. A passing theme can still look like another through its
neutrals, radius or fonts, so compare the showcase too.

## Current distances

`pnpm themes:distance` prints this table; add `--write` to update it here.

<!-- theme-distance:start -->
| Theme | Theme | Light (hue / ab) | Dark (hue / ab) | Status |
|---|---|---|---|---|
| gestplate | spartan | 14.0° / 0.025 | 12.6° / 0.035 | kept |
| gestplate | walrus | 32.3° / 0.047 | 13.0° / 0.031 | kept |
| spartan | sprout | 14.0° / 0.041 | 17.4° / 0.060 | kept |
| spartan | walrus | 46.3° / 0.061 | 25.6° / 0.041 | kept |
| gestplate | sprout | 28.0° / 0.051 | 30.0° / 0.069 | kept |
| cobalt | modern-neutral | 28.3° / 0.117 | 43.5° / 0.123 | kept |
| cobalt | walrus | 32.6° / 0.103 | 38.5° / 0.096 | distinct |
| sprout | walrus | 60.3° / 0.098 | 43.0° / 0.094 | distinct |
| cobalt | gestplate | 64.9° / 0.148 | 51.5° / 0.119 | distinct |
| modern-neutral | walrus | 60.9° / 0.204 | 82.0° / 0.188 | distinct |
| cobalt | spartan | 78.9° / 0.164 | 64.1° / 0.137 | distinct |
| cobalt | sprout | 92.9° / 0.199 | 81.5° / 0.188 | distinct |
| sprout | warm | 106.6° / 0.201 | 90.0° / 0.200 | distinct |
| gestplate | modern-neutral | 93.2° / 0.251 | 95.0° / 0.219 | distinct |
| modern-neutral | spartan | 107.2° / 0.262 | 107.6° / 0.219 | distinct |
| spartan | warm | 120.6° / 0.189 | 107.4° / 0.191 | distinct |
| gestplate | warm | 134.6° / 0.213 | 120.0° / 0.226 | distinct |
| modern-neutral | sprout | 121.2° / 0.301 | 125.0° / 0.279 | distinct |
| modern-neutral | warm | 132.2° / 0.342 | 145.0° / 0.307 | distinct |
| walrus | warm | 166.9° / 0.221 | 133.0° / 0.221 | distinct |
| cobalt | warm | 160.5° / 0.299 | 171.5° / 0.294 | distinct |
<!-- theme-distance:end -->

## How to add a theme

1. Copy a theme file to `src/styles/themes/<name>.css` and change the values. Keep the two
   imports and one `:root` and one `.dark` block, and nothing else.
2. Give it a neutral name that describes the look. Never use the name of a private product.
3. Add it to the showcase, which keeps its own copy:
   - an entry in `FEELS` in `src/app/design-system/feel-picker.tsx`;
   - its `:root` and `.dark` variables in `src/app/design-system/feel-tokens.css`, scoped as
     `[data-feel="<name>"]` and `[data-feel="<name>"].dark`.
4. Add a row to the theme table in the [README](../README.md#feels-themes).
5. Run `pnpm themes:distance --write`. Change the new theme until it is not "too close".
6. Run `pnpm check:contrast`, `pnpm test` and `pnpm build`. The checks, the build, the
   package exports and the token files find the theme by its file name. Commit the
   updated `docs/accessibility/contrast.md`.
7. Bump the minor version and add a `CHANGELOG.md` entry.
8. Optional: a Claude Design project and `.design-sync/<name>.json` (see
   `.design-sync/NOTES.md`).
