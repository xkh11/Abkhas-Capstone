# أبخص | ABKHAS — Brand guidelines

> **أهل الديار أدرى باحتياجها، وأقدر على صناعة مستقبلها.**
> *The people of the land know its needs best — and are best placed to build its future.*

Visual overview: `design/brand_sheet.png` (rendered from `design/brand_sheet.html`).

## 1. Creative direction
ABKHAS combines three original influences into one system:
- **Saudi heritage painting:** deep green, muted sky blue, antique gold, desert sand, and a painterly calm.
- **Vintage Saudi editorial print:** halftone dot screens, slight misregistration, burgundy lettering on sky-blue label bands, and multicoloured frames.
- **The two falcon companions** (Shaheen and Hurr).

The reference images were studied for direction only. **No artwork, photograph, lyric, verse or watermark from them is reproduced.** Every asset was drawn from scratch as vector geometry:
- the logo
- the falcons
- the frames
- the dunes
- the halftone textures

**Avoid:**
- generic SaaS gradients
- purple or blue "AI" clichés
- neon
- heavy glassmorphism
- pill-shaped everything
- stock illustration
- tourism imagery

**Prefer:**
- paper surfaces
- printed offset shadows
- square-ish corners (3–10 px)
- label bands
- the four-colour frame stripe

## 2. Logo
| File | Use |
|---|---|
| `frontend/assets/brand/lockup.svg` | Primary lockup: Arabic wordmark + divider + Latin "ABKHAS", on light backgrounds |
| `lockup-light.svg` | On Deep Ink / dark theme |
| `lockup-mono.svg` | Single colour (print, fax, embossing) |
| `wordmark*.svg` | Arabic wordmark alone (green, light, mono ink, mono white) |
| `icon.svg` · `icon-dark.svg` · `icon-mono.svg` | Brand icon: the letter **خ** with the gold diamond as its dot |
| `favicon.svg` | Browser tab / app icon (readable at 16 px) |
| `loader.svg` | Loading mark: the diamond rises gently; static under reduced motion |

**Name.** «أبخص» is the Najdi word for *the one who knows best*. It echoes the philosophy directly: أهل الديار **أبخص** باحتياجها. The Latin transliteration is **ABKHAS**.

**Construction.** «أبخص» is built from rounded monoline strokes (16-unit stroke on a 320 × 175 grid) and drawn as paths, so it never depends on a font.
- The ب dot is in the letter colour.
- The **dot of the خ is the gold diamond**: the point of knowledge, a destination on a map, a falcon's eye.
- The brand icon is the letter **خ** with its gold diamond. Edit the source in `design/tools/build_brand.py`, then run `python design/tools/build_brand.py`.

**Rules:**
- Clear space = the height of the diamond on every side.
- Minimum size: lockup 28 px high, icon 16 px.
- Never recolour the diamond in the colour lockups.
- Never stretch, outline, add shadows, or set the Latin name above the Arabic.

## 3. Colour
Tokens: `design/tokens.json` → `frontend/css/tokens.css` (light and dark themes).

| Token | Hex | Role |
|---|---|---|
| Saudi Green | `#00652D` | Primary actions, wordmark, *supported* evidence |
| Muted Sky Blue | `#A8C6C8` | Shaheen, knowledge panels, label bands |
| Desert Gold | `#E4B34F` | Accents, diamond, *exploratory* evidence (**decoration only on sand**) |
| Gold-ink | `#7F5A10` | Gold-family text with accessible contrast |
| Burgundy | `#70213E` | Headlines, warnings, *insufficient* evidence |
| Warm Sand | `#F2E5CD` | Page background (light) |
| Earth Brown | `#805033` | Hurr, AI-proposal labels |
| Deep Ink | `#19251F` | Body text, dark-theme background |

**Measured contrast (WCAG 2.1):**
| Pair | Ratio | Level |
|---|---|---|
| Deep Ink on Warm Sand | 12.72 | AA |
| Saudi Green on Warm Sand | 5.82 | AA |
| White on Saudi Green | 7.24 | AA |
| Burgundy on Warm Sand | 8.53 | AA |
| Burgundy on Muted Sky | 5.86 | AA |
| Deep Ink on Muted Sky | 8.73 | AA |
| Gold-ink on Warm Sand | 5.00 | AA |
| Deep Ink on Desert Gold | 8.19 | AA |
| Earth Brown on Warm Sand | 5.42 | AA |
| Warm Sand on Deep Ink (dark) | 12.72 | AA |
| Desert Gold on Deep Ink (dark) | 8.19 | AA |
| Desert Gold on Warm Sand | 1.55 | **decorative only — never text** |

## 4. Typography
Only fonts the user already has a licence for are used. **No font files are bundled or downloaded.**
- **Body:** `system-ui, -apple-system, 'SF Arabic', 'Geeza Pro', …`. macOS ships SF Arabic and Geeza Pro.
- **Display / headlines:** `'Diwan Kufi', 'Noto Kufi Arabic', 'Baghdad', 'Damascus', 'Geeza Pro', system-ui`. The Kufi and Naskh faces ship with macOS. Elsewhere it falls back to the system face.
- If the team later licenses a web font (for example an OFL face such as IBM Plex Sans Arabic or Noto Kufi Arabic), add the files to `frontend/assets/fonts/` with their licence, add `@font-face` rules, and put the name first in `--font-body` / `--font-display`.
- **Numerals:** Western Arabic digits (`ar-SA-u-nu-latn`) for data, which keeps tables and scores consistent. Step counters use Arabic-Indic digits as an ornament.

## 5. The falcons (FINAL — never rename, swap or replace)
| | **شاهين · Shaheen** | **حُرّ · Hurr** |
|---|---|---|
| Role | ABKHAS Assistant (general, public, cited knowledge) | ABKHAS Advisor (personal, project workspace) |
| Tagline | «يوصلك للمعرفة.» | «يرى أبعد، ويخطط معك.» |
| Species cue | Peregrine: blue-grey hood, dark malar stripe, yellow eye-ring and cere, barred chest | Saker: cream face, streaked brown crown, brown wings, teardrop chest marks |
| Accent | Muted Sky (+ green) | Earth Brown + gold / green |
| Where | Floating button and drawer on every page, plus the `#/shaheen` page | Only inside `#/project/<id>/…` |

- **Source:** `frontend/js/characters.js` (`falconSVG(kind, {crop, state})`).
- **Exported editable SVGs:** `frontend/assets/characters/` (portrait / avatar / icon × idle / welcome / thinking). Regenerate them with `node design/tools/export_characters.js`.
- **States:**
  - *idle*
  - *welcome*: a slow blink
  - *thinking*: an orbit of dots
  - *loading*: the brand loader beside the avatar
  - *empty*: a portrait with a short sentence and a next action
- **Style:** the falcons are drawn in a screen-print style, with a halftone shading mask and a 6 px offset "misregistration" ghost in the accent colour. They should look composed and serious, never cute: no oversized eyes, no smiles, no props.
- **Rules:** the two never appear in each other's role. Shaheen never shows project data. Hurr never answers outside a project.

## 6. Components and patterns
- **Frame stripe** (green / sky / gold / burgundy): under the top bar, on posters, and on the "convert to project" call to action.
- **Label band** (`.eyebrow`, `.band`): sky-blue strip with burgundy text, taken from the editorial references.
- **Evidence badges:** green = supported, gold = exploratory, burgundy = insufficient.
- **AI label** (`.ai-label`, dashed brown): required on every AI-generated proposal.
- **Tooltips** (`.tip`) explain every score.
- Scores are **never** called probabilities. Raw and normalized values are always shown side by side.

## 7. Motion
- Durations are 140 / 240 / 520 ms with `cubic-bezier(.2,.7,.2,1)`.
- Motion is only used to:
  - bring a view in
  - stagger cards
  - slide open the drawer
  - show that a falcon is thinking or blinking
- No parallax and no looping decoration, except while waiting.
- `prefers-reduced-motion: reduce` collapses every animation (tested).

## 8. Voice
- Arabic first: natural, professional Saudi tone (for example «ابدأ رحلتك», «وش تحتاج؟» where suitable), short and concrete. English is a faithful equivalent, not a translation of idioms.
- **Honest by default:**
  - If data is missing, say «غير متوفر» and never fill the gap.
  - Never promise success.
  - Always say where a number comes from.
