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
  `success` and `warning`, each with its `-foreground`; `primary-text`, `border`, `input`,
  `ring` and `overlay`. Radius, shadow and font tokens complete the set.
  `theme-parity.test.ts` fails when a token in `:root` is missing from `.dark`.
- **One brand hue on a quiet neutral.** `primary` carries the brand. Page surfaces have
  little or no colour.
- **Brand colour marks action and state**: the primary button, the `link` button, the focus
  ring, checked controls and the default badge. It does not fill large surfaces or set body
  text.
- **Two primary roles.** `primary` fills: the primary button, the default badge, the checked
  checkbox and switch. `primary-text` is the brand as text or a thin stroke on the page: the
  `link` button, the border of a checked checkbox and of a checked switch, and the ring round
  a checked switch's thumb. It is
  `var(--primary)` unless a theme's fill is too light to read, as in `coral` and `lime` in
  light. `ring` is usually the brand too; `coral` draws it in ink, because its brand as text is a red; `warm` in light
  and `paper` in dark shift it within the brand, to keep it apart from `destructive`.
- **Status colours mean the same everywhere**: `destructive` is red, `success` green,
  `warning` amber. Colour is never the only signal
  ([UI standard 2.6](./UI-STANDARD.md#2-colour-and-contrast)).
- **Contrast floors**, checked in light and dark by `theme-contrast.test.ts`
  ([numbers](./accessibility/contrast.md)):
  - text pairs, including text on `primary` and status fills and in `Alert` and `NavItem`,
    4.5:1;
  - `primary-text` on `background`, `card`, `muted` and `accent`, and the label of a hovered
    `primary` or `destructive` button, 4.5:1;
  - `destructive` and `warning` as words on `accent`, 4.5:1;
  - `ring`, `input` control borders (also on `muted` and `secondary`), status colours as icons and borders, and the avatar
    outline, 3:1.

  Themes that were under a floor when it was first measured are listed in `KNOWN_GAPS`
  in `scripts/lib/color-contrast.mjs`; they may not get worse, and no new theme is added.
- **Focus** is a solid 2px `ring`, at least 3:1 on `background` and `card`, and at least 0.15
  ΔE-OK from `destructive`, so that a focused field never reads as an invalid one.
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
| `cobalt` light, `spartan` dark, `sprout`, `warm`, `modern-neutral` dark | `primary-text` is under 4.5:1 on some surfaces. |
| `cobalt`, `jade`, `sprout`, `warm` (light) | The label of a hovered `primary` button is under 4.5:1. |
| All | The `Label` of a disabled control is 70% opacity, not 50%. |
| Older themes | Hovered `destructive` button text, and status colours as words, are under 4.5:1. See [known gaps](./UI-STANDARD.md#11-known-gaps-in-the-library-today). |
| `sprout` | A second hue: `accent` is a sand colour. |
| `walrus` | Cool `secondary` and `accent` on warm neutrals in light mode. |
| `cobalt`, `walrus`, `warm` | The dark `primary` turns 10° to 20° in hue from the light one. |
| `warm`, `spartan`, `sprout`, `jade`, `paper`, `lime`, `coral` | The brand hue is near a status hue (amber, green or red), so the words or icon must carry the status. |

## How distinct a new theme must be

`theme-distance.test.ts` runs with `pnpm test` and compares every pair of themes' `primary`
colours, as painted in sRGB, in light and in dark. In **both** modes a new theme must be, from
every other theme:

- **30°** of OKLCH hue apart, or **20°** when the two themes' neutrals differ in that mode, and
- **0.04** apart in the OKLab a/b plane. This is ΔE-OK without lightness, so a lighter or
  darker step of one colour does not count as a new colour.

**Neutrals differ** in a mode when, as painted, `--background` is at least **0.035** apart in
OKLab (ΔE-OK with lightness), or `--foreground` is at least **0.04** apart in the a/b plane. A
lighter or darker ink on the same ground is not seen, so the ink's lightness never counts.

A primary with chroma under 0.04 is **neutral**. Against a hued theme it must still be 0.04
apart in the a/b plane and, if its chroma is 0.02 or more, 30° of hue apart too: a greyed
copy of a theme is not a new colour. Two neutral themes must be at least 0.25 apart in OKLab
lightness. Different neutrals do not relax either rule.

**Why these numbers.** 30° was taken from a gap in the themes when the check was added: the
closest pairs measured up to 28.3° in their closer mode, and the next pair 32.6°. The a/b distance asks that a difference in hue be visible: 0.04 is what 30°
measures at a chroma of about 0.077, close to the quietest brand colour here (`spartan`,
0.073). Between 20° and 30°, the ground and the ink have to tell the two products apart.
Grounds that share a look measure under 0.035: most light grounds are within 0.02 of each
other, so in light it is usually the ink's tint that counts. The pairs that lean on the
relaxation have inks 0.04 or more apart in tint, or grounds 0.037 or more apart. At 0.02, a
copy of `warm` 21.6° away with an ink 0.021 more tinted passed and still looked like `warm`.

Pairs that the check passes only because their neutrals differ say so in the table below,
with the ground and ink-tint differences in light and dark. Four pairs are still closer than the rules:
they are marked "kept" and listed in `CLOSE_PAIRS` in `scripts/lib/theme-distance.mjs`. The
check fails if one of their measures that is under its threshold gets smaller. Do not add a
new theme to that list.

Only `primary`, `background` and `foreground` are measured. A passing theme can still look
like another through its radius, fonts or other surfaces, so compare the showcase too.

## Current distances

`pnpm themes:distance` prints this table; add `--write` to update it here.

<!-- theme-distance:start -->
| Theme | Theme | Light (hue / ab) | Dark (hue / ab) | Status |
|---|---|---|---|---|
| jade | spartan | 14.0° / 0.025 | 12.6° / 0.035 | kept |
| jade | walrus | 32.3° / 0.047 | 13.0° / 0.031 | kept |
| spartan | sprout | 14.0° / 0.041 | 17.4° / 0.060 | kept |
| coral | warm | 20.1° / 0.051 | 29.1° / 0.074 | distinct by neutrals (ground / ink: 0.007 / 0.054, 0.037 / 0.002) |
| magenta | paper | 25.4° / 0.123 | 25.2° / 0.137 | distinct by neutrals (ground / ink: 0.024 / 0.068, 0.058 / 0.038) |
| spartan | walrus | 46.3° / 0.061 | 25.6° / 0.041 | distinct by neutrals (ground / ink: 0.017 / 0.032, 0.047 / 0.012) |
| magenta | plum | 27.0° / 0.100 | 27.0° / 0.106 | distinct by neutrals (ground / ink: 0.034 / 0.042, 0.059 / 0.025) |
| jade | sprout | 28.0° / 0.051 | 30.0° / 0.069 | distinct by neutrals (ground / ink: 0.002 / 0.045, 0.052 / 0.006) |
| cobalt | modern-neutral | 28.5° / 0.148 | 43.5° / 0.123 | kept |
| coral | paper | 28.9° / 0.073 | 32.6° / 0.084 | distinct by neutrals (ground / ink: 0.006 / 0.050, 0.015 / 0.003) |
| modern-neutral | plum | 31.1° / 0.137 | 31.0° / 0.091 | distinct |
| cobalt | walrus | 32.2° / 0.093 | 38.5° / 0.096 | distinct |
| lime | sprout | 38.0° / 0.116 | 34.0° / 0.101 | distinct |
| sprout | walrus | 60.3° / 0.098 | 43.0° / 0.094 | distinct |
| paper | warm | 49.0° / 0.110 | 61.8° / 0.131 | distinct |
| lime | spartan | 52.0° / 0.147 | 51.4° / 0.143 | distinct |
| cobalt | jade | 64.5° / 0.137 | 51.5° / 0.119 | distinct |
| paper | plum | 52.4° / 0.159 | 52.2° / 0.126 | distinct |
| coral | magenta | 54.3° / 0.180 | 57.9° / 0.189 | distinct |
| lime | warm | 68.6° / 0.184 | 56.0° / 0.156 | distinct |
| magenta | modern-neutral | 58.1° / 0.237 | 58.0° / 0.196 | distinct |
| cobalt | plum | 59.5° / 0.179 | 74.5° / 0.188 | distinct |
| modern-neutral | walrus | 60.6° / 0.233 | 82.0° / 0.188 | distinct |
| jade | lime | 66.0° / 0.165 | 64.0° / 0.166 | distinct |
| cobalt | spartan | 78.5° / 0.153 | 64.1° / 0.137 | distinct |
| magenta | warm | 74.4° / 0.227 | 87.0° / 0.257 | distinct |
| lime | walrus | 98.3° / 0.208 | 77.0° / 0.184 | distinct |
| coral | plum | 81.3° / 0.231 | 84.9° / 0.209 | distinct |
| cobalt | sprout | 92.5° / 0.189 | 81.5° / 0.188 | distinct |
| modern-neutral | paper | 83.5° / 0.275 | 83.2° / 0.192 | distinct |
| coral | lime | 88.7° / 0.231 | 85.1° / 0.224 | distinct |
| cobalt | magenta | 86.5° / 0.259 | 101.5° / 0.290 | distinct |
| sprout | warm | 106.6° / 0.201 | 90.0° / 0.200 | distinct |
| plum | walrus | 91.7° / 0.218 | 113.0° / 0.216 | distinct |
| jade | modern-neutral | 92.9° / 0.280 | 95.0° / 0.219 | distinct |
| plum | warm | 101.4° / 0.267 | 114.0° / 0.256 | distinct |
| modern-neutral | spartan | 106.9° / 0.292 | 107.6° / 0.219 | distinct |
| spartan | warm | 120.6° / 0.189 | 107.4° / 0.191 | distinct |
| cobalt | paper | 112.0° / 0.224 | 126.8° / 0.224 | distinct |
| coral | modern-neutral | 112.4° / 0.347 | 115.9° / 0.276 | distinct |
| cobalt | lime | 130.5° / 0.300 | 115.5° / 0.280 | distinct |
| lime | paper | 117.6° / 0.258 | 117.8° / 0.243 | distinct |
| magenta | walrus | 118.7° / 0.268 | 140.0° / 0.299 | distinct |
| coral | sprout | 126.7° / 0.230 | 119.1° / 0.247 | distinct |
| jade | warm | 134.6° / 0.213 | 120.0° / 0.226 | distinct |
| modern-neutral | sprout | 120.9° / 0.331 | 125.0° / 0.279 | distinct |
| jade | plum | 124.0° / 0.260 | 126.0° / 0.246 | distinct |
| modern-neutral | warm | 132.5° / 0.372 | 145.0° / 0.307 | distinct |
| walrus | warm | 166.9° / 0.221 | 133.0° / 0.221 | distinct |
| coral | spartan | 140.7° / 0.210 | 136.5° / 0.221 | distinct |
| plum | spartan | 138.0° / 0.259 | 138.6° / 0.233 | distinct |
| cobalt | coral | 140.8° / 0.282 | 159.4° / 0.294 | distinct |
| lime | magenta | 143.0° / 0.380 | 143.0° / 0.380 | distinct |
| paper | walrus | 144.1° / 0.191 | 165.2° / 0.193 | distinct |
| coral | jade | 154.7° / 0.231 | 149.1° / 0.254 | distinct |
| jade | magenta | 151.0° / 0.300 | 153.0° / 0.327 | distinct |
| paper | sprout | 155.6° / 0.222 | 151.8° / 0.230 | distinct |
| plum | sprout | 152.0° / 0.300 | 156.0° / 0.292 | distinct |
| lime | modern-neutral | 158.9° / 0.435 | 159.0° / 0.350 | distinct |
| cobalt | warm | 161.0° / 0.288 | 171.5° / 0.294 | distinct |
| coral | walrus | 173.0° / 0.229 | 162.1° / 0.241 | distinct |
| magenta | spartan | 165.0° / 0.291 | 165.6° / 0.306 | distinct |
| paper | spartan | 169.6° / 0.192 | 169.2° / 0.187 | distinct |
| lime | plum | 170.0° / 0.379 | 170.0° / 0.339 | distinct |
| jade | paper | 176.4° / 0.207 | 178.2° / 0.214 | distinct |
| magenta | sprout | 179.0° / 0.328 | 177.0° / 0.358 | distinct |
<!-- theme-distance:end -->

## Room left on the wheel

The OKLCH hues where a new hued `primary` would be far enough from every theme. How far
depends on the new theme's own neutrals, so the table gives three cases.
`pnpm themes:distance --write` updates it.

<!-- theme-free-hues:start -->
| New theme's neutrals | Free in light | Free in dark | Free in both |
|---|---|---|---|
| Zinc, as `modern-neutral` | 80° to 88° | none | none |
| Paper neutrals, as `paper` | 80° to 88° | none | none |
| Unlike every theme (best case) | 70° to 98° | 82° to 98°, 254° to 257° | 82° to 98° |
<!-- theme-free-hues:end -->

A range under "Free in light" or "Free in dark" only needs a theme whose light and dark hues
differ. Outside these ranges a new theme must be neutral, or wait for the rule to change. Do
not add to the kept pairs and do not recolour a theme to make room.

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
