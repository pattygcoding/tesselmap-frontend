# TesselMapper UI Quality Spec

**Status:** normative. Applies to every UI change in `tesselmapper-frontend`.
**Companion:** [`../AGENTS.md`](../../AGENTS.md) holds the workspace-level agent rules; this file is the
detailed UI contract it points to.

---

## 0. Why this exists

Models trained on the same pool of SaaS templates converge on the same look: purple-blue gradients,
glowing dark heroes, neon palettes, card soup, emoji icons, and copy that sounds like a pitch deck.
That similarity reads as "generated", not "designed". TesselMapper is a dense data tool for people who
edit maps. Its public landing page is the single marketing surface; every app screen is the tool. This spec names the tells, bans them where they hurt, and replaces each
one with a rule that can be reviewed.

**Three rules override everything:**

1. **Hierarchy beats decoration.** One focal point per view. If everything glows, nothing does.
2. **Restraint scales.** A small palette, a small type scale, and a 4 px grid survive new features.
3. **States are the product.** Loading, empty, error, disabled, and offline states are designed, not
   left as whatever the framework rendered by default.

**How to use this file:** read the relevant section before building, then run the review checklist in
§9. If a rule must be broken, say which rule and why in the PR description.

---

## 1. TesselMapper baseline (use these, don't invent near-duplicates)

The app is a dark, dense editor styled after the Takeoff Engine shell: very dark green-black
surfaces, warm paper neutrals, Segoe UI, square chrome, thin rules, uppercase micro-labels, and
show-all-states type. The single brand accent is North Texas green (UNT Mean Green `#00853E`) where
Takeoff Engine uses blue. Tokens live in `src/index.css` (`ink-*`, `paper-*`, `warm-*`, `mean-*`)
with shared classes (`.btn`, `.field`, `.chip`, `.eyebrow`, `.micro-label`). Extend them, don't fork
them. Gallery cards render static JPEG previews from `public/previews/` and must not mount the live
geometry pipeline.

### 1.1 Color tokens

| Role | Token | Notes |
| :--- | :--- | :--- |
| App background | `bg-ink-950` (`#07130D`) / map ocean `#07130D` | Very dark green-black; the map ocean shares the tone |
| Sidebar / panel surface | `bg-ink-900` (`#10271B`) | One surface step above the app |
| Field / raised surface | `bg-ink-800` (`#274733`) | Inputs, selects, textareas via `.field` |
| Hover fill step | `bg-ink-850` (`#193623`) | Row and ghost-button hover |
| Default border | `border-ink-700` (`#385C47`) | 1 px, no colored glow |
| Emphasis border | `border-ink-600` (`#5A7263`) | Hover / active containers |
| Control boundary | `border-ink-500` (`#6F8A7B`) | Form fields (`.field`); at least 3:1 against `ink-900` / `ink-950` for WCAG 1.4.11 |
| Primary text | `text-paper` (`#F2F0E9`), `text-paper-dim` (`#E5E7EB`) | Warm off-white, not pure white |
| Secondary text | `text-paper-muted` (`#B9B5A9`) | Form labels |
| Muted text | `text-warm-400` (`#A3A29A`) | Takeoff Engine warm gray; hits 4.5:1 on `ink-950` and `ink-900` |
| Faint text / placeholder | `text-warm-500` (`#8A8880`) | Decoration only — it is below 4.5:1 on `ink-900`. Essential hints and field placeholders use `paper-muted` (4.5:1 on the `ink-800` field fill) |
| Accent | `mean-500 #00853E` solid fills, `mean-600` hover, `mean-300 #63C393` accent text/icons on dark, `mean-200` chip text | North Texas green; the only brand accent |
| Brand mark | Solid square `bg-mean-500` + `text-white` icon | Favicon + brand tile; no gradient |
| Success | `mean-300` / `mean-400` | Semantic only; shares the accent hue family, never decorative |
| Warning | `amber-300` / `amber-400` | Semantic only |
| Danger / destructive | `red-500` (`bg-red-500/15`, `text-red-200`/`red-300` on dark) | Semantic only |

**North Texas green:** `#00853E` is UNT Mean Green. On dark surfaces use `mean-300`/`mean-400` for
text and icons; `mean-500` with white text is the solid call-to-action and brand tile fill.

**Banned color families:** blue accents (`sky`, `blue`, `indigo`), `purple`, `violet`, `fuchsia`,
`pink`, and `rose` used decoratively. Data colors the user chooses may use any hue.

**Banned effects:** radial "aurora" blobs, `bg-clip-text` gradient text, neon text shadows, glows
behind hero content, animated gradient borders, brand gradients on controls, glassmorphism on more
than two stacked layers. (The color picker's saturation/hue tracks are functional gradients, not
branding.)

### 1.2 Shape, spacing, type

| Concern | Rule |
| :--- | :--- |
| Radius | Square chrome: `rounded-none` (0 px) for buttons, cards, dialogs, tabs, chips. Inputs use `.field` with `rounded-lg` (8 px). Color swatches and picker handles follow their control. Never `rounded-3xl` |
| Spacing | 4 px grid. Control padding 4-10 px, card padding 10-14 px, section gap 12-16 px. No `mt-[7px]` one-offs |
| Control heights | 28 px compact icon buttons, 32 px standard, 36 px primary. Never mix within one row |
| Typography | Segoe UI stack (`font-sans`); data/IDs/versions use `font-mono` + `tabular-nums`. Scale: 10-11 px uppercase micro-label (`.micro-label` warm-400, `.eyebrow` mean-300, `tracking-[0.14em]` to `[0.18em]`), 11 px helper, 12 px control/body, 13-14 px section title, 24-28 px page heading with negative tracking (-0.02em) |
| Arbitrary type | Stop adding new `text-[13px]` / `text-[9px]`. If a step is missing, add a named utility instead of a one-off |
| Numbers | `tabular-nums` in counters, progress, and the country checklist |
| Elevation | Border-first. `shadow-lg`/`shadow-2xl` only on floating overlays (popovers, toasts, modals) |
| Focus | Global `:focus-visible` outline: 2 px solid `mean-400`, offset 2 px. Never `outline-none` without an equally visible treatment |
| Motion | 120-200 ms `ease-out`; spinners only for indeterminate work; no bounce, float, or pulse decoration |

### 1.3 Iconography

- `lucide-react` only, one family. Sizes 12/14/16/20 px. Stroke width stays default; do not mix 1.5
  and 2.5 in the same row.
- Decorative icons: `aria-hidden="true"`. Standalone icon buttons: `aria-label` (from `en.json`).
- Never an icon without a visible label in primary navigation or primary actions.
- No emoji as icons, bullets, status, or headings. Not in JSX, not in `en.json`.

---

## 2. Visual and color tropes

### 2.1 Purple-to-blue gradient branding

**Tell:** a `from-purple-500 to-blue-500` gradient on buttons, headlines, borders, and avatars because
it was in the template.

**Rules**
- One accent: North Texas green (`mean-500 #00853E` for solid fills, `mean-300` for accent text and
  icons on dark). The favicon and brand tile are solid `mean-500` / `mean-400` squares, no gradient.
- No gradients on buttons, headlines, borders, or disabled controls. Hover/pressed states use a
  solid shade step. (The color picker's saturation and hue fields are functional gradients.)
- Do not gradient a border of a card. Do not gradient a disabled control.
- The Takeoff Engine shell is the reference: ink surfaces, warm paper text, square chrome, thin
  rules, uppercase micro-labels, and Segoe UI. Scale it; do not decorate it.

**Check:** cover the screen with your hand. If the gradient is what you remember, it is too loud.

### 2.2 Unmotivated dark-mode glow

**Tell:** radial aurora blooms, glowing orbs, or blurred colored blobs behind a hero, on an app that
does not sell anything.

**Rules**
- No decorative light sources. The background is flat `bg-ink-950`.
- Allowed "light": focus rings, hover fill steps, and one soft shadow on a floating surface.
- Do not stack `backdrop-blur` more than two layers; blur over animated content is a repaint tax.
- If a glow communicates state (e.g., a pulsing "live" dot), it must be paired with text.

### 2.3 Competing neon palettes

**Tell:** cyan, magenta, lime, orange, and purple all at full saturation, all equally loud, on a dark
canvas.

**Rules**
- 60/30/10: 60% neutral surface, 30% secondary neutral, 10% accent. Semantic colors do not count as
  accent.
- One saturated accent per view. A second saturated color is allowed only for a semantic meaning
  (danger, warning, success) and only on the element that carries that meaning.
- Charts and maps: max 7 categorical hues plus a distinct "no data" slate. Prefer lightness steps over
  hue-only steps. Never use a rainbow or `jet` scale for ordered data.
- Color-blind check before shipping a palette (Okabe-Ito or ColorBrewer are safe starting points).
  Never encode meaning in red vs green alone.

### 2.4 Box-in-a-box card soup

**Tell:** every element wrapped in an identically padded, heavily rounded card with a faint border,
nested three levels deep.

**Rules**
- Max two nesting levels (surface to group). A third level uses spacing and typography, not another box.
- A card chooses one elevation strategy: border, fill, or shadow. Never all three.
- Identical padding everywhere is not a system; vary padding by density (list rows 6-8 px, panels
  10-14 px).
- Group by proximity first. Reach for a border only when proximity is not enough.
- No decorative section cards in a sidebar; the sidebar is already a surface.

---

## 3. Iconography and copy

### 3.1 Emoji overload

**Tell:** emoji used as navigation icons, section headers, bullets, or status badges because it was
faster than choosing an icon.

**Rules**
- No emoji in JSX. No emoji in `en.json`. No emoji in release notes.
- Icons are `lucide` components at a fixed size, paired with a text label wherever meaning matters.
- Status is text plus color, not a symbol. "Key Ready" is text; a green dot alone is not.
- If an illustration is genuinely needed (empty state), it is an SVG in the design language, not a
  stock emoji.

### 3.2 LLM-isms in copy

**Voice:** second person, present tense, active, concrete. Say what the thing does, not how it feels.
Sentence case for headings, buttons, labels, and toasts. Period at the end of sentences, no exclamation
marks in system messages.

**Banned phrase list** (case-insensitive; applies to UI copy, README, and commit messages):

> at the speed of thought · supercharge · unleash · seamless · seamlessly · effortless · effortlessly ·
> elevate · empower · revolutionize · game-changing · cutting-edge · next-generation · world-class ·
> best-in-class · blazing fast · lightning fast · harness the power of · reimagine · democratize ·
> unlock · level up · 10x your · where X meets Y · built for X, designed for Y · whether you are a …
> or a … · it's not just X, it's Y · say goodbye to · say hello to · in today's fast-paced world ·
> your new favorite · the future of · redefined · curated for you · beautifully crafted ·
> delight your users · AI-powered (when AI is not the differentiator) · smart (as a generic adjective)

**Punctuation policy** (UI copy and release notes; internal docs and code comments are less strict but
should not read like a brochure)
- At most one em dash (—) per paragraph, and only where a colon or comma would be weaker. No chained
  em dashes. Ranges use an en dash (–) or "to". Never use an em dash as a hyphen.
- No ellipsis chains, no ALL CAPS for emphasis, no five-exclamation enthusiasm.
- Numbers are digits in UI (`3 categories`, not `three categories`), spelled out only in prose.

**Microcopy rules**
- Buttons: verb plus object ("Add category", "Generate map", "Stop generation"). Never "Submit", "OK",
  or "Go" when a specific verb exists.
- Labels: 1-3 words. Helper text only when it prevents an error; no restating the label.
- Errors: what happened, what to do, optional code. "Backend unreachable on port 3001. Start
  `tesselmapper-backend`, then retry." Never "Oops! Something went wrong." Never raw stack traces.
- Success: state the result, not the emotion. "Saved 197 countries." Not "Woohoo!".
- Confirmations name the destructive verb: "Delete category" / "Keep category".
- Empty states: why it is empty plus the action. "No categories yet. Add one to start painting."

**Examples**

| Bad | Good |
| :--- | :--- |
| "Unleash the power of AI to map anything at the speed of thought." | "Describe a topic. The map fills in every country." |
| "Oops! Something went wrong 😢" | "Could not reach the AI backend. Check the API key, then retry." |
| "Seamlessly export your masterpiece!" | "Export as PNG or SVG." |
| "Click here to submit" | "Create map" |

### 3.3 App icons and favicons

- The repo ships a branded `public/favicon.svg` (square globe mark, `#2FA96D` on `#0B0F19`).
  Keep it; do not replace it with a framework default or an AI-generated raster.
- Verify legibility at 16×16 and 32×32. No thin strokes below 2 px at 16 px, no text, solid fills
  only (no more than two stops if a gradient is ever required).
- Provide a maskable icon if the app is ever installed; keep 24 px padding inside the safe zone.
- Never ship default `vite.svg`, `react.svg`, or Lovable-style placeholder art.

### 3.4 Release notes

**Banned:** "Major performance improvements", "Brand new UI", "Various bug fixes and improvements",
"We have been hard at work", "Exciting news", "Quality-of-life improvements" without specifics.

**Template**

```md
### Fixed
- Legend color picker: pressing Escape no longer discards the selected color (#123).

### Changed
- Country notes are capped at 90 characters; existing maps are unchanged.

### Internal
- Backend cache key now includes the thinking toggle; no user-visible change.
```

Rules: one bullet per user-visible change, name the area, say what changed for the user, link the
issue when one exists. Group under Fixed / Changed / Removed / Internal. Internal-only work is
allowed but must be labeled as such.

---

## 4. Structural and UX hollowness

### 4.1 Screenshot-optimized, not usage-optimized

**Tell:** a polished first screen that hides empty subpages, dead links, and non-functional controls.

**Rules**
- Every visible control must do what its label says. If it cannot, remove it from the UI; do not leave
  it disabled with no explanation.
- No "coming soon" navigation, no placeholder tabs, no fake statistics, no invented testimonials or
  customer logos.
- Every route reachable from the UI must render a real state (even if it is "no maps yet").
- The public entry (`#/`) is a landing page; every CTA reaches a working surface in one click. The app itself opens on its working surface (the gallery, an editor, or a sub-gallery); do not add marketing heroes inside the app.
- A feature is not shipped until its empty state, error state, and reload path exist.

### 4.2 Happy-path-only interactions

Define the full state machine for any async surface. Missing states are bugs, not polish.

| Surface | Required states |
| :--- | :--- |
| AI generation | idle, planning, searching (optional), researching with real progress, verifying, complete, cancelled, failed with retry |
| Backend status | checking, ready, missing key, offline with start instructions, retry |
| World geometry | loading, ready, load error with retry |
| Legend / categories | empty with action, populated, editing, deleted with undo |
| Color picker | closed, open, dragging, invalid hex (reverts), recents empty, recents populated |

**Edge cases that must be exercised before shipping**

- Close a dialog or popover mid-transition and immediately reopen it.
- Press Escape while dragging a slider; the drag must stop cleanly.
- Resize from 1440 to 360 px with a popover open; nothing may overlap or clip permanently.
- Lose the network mid-request; the UI must show an actionable error and allow retry, not hang.
- Double-click the primary action; it must not fire twice (disable during flight).
- Abort a generation mid-stream; the previous map must remain usable and the counter must reset.
- Reload during generation; state must not corrupt the saved draft.
- Trigger a second generation while one is running; guard or replace the first.
- Type invalid input (hex, prompt shorter than 3 chars) and confirm the error is inline and specific.
- Paste 500 characters into a prompt and a 300-character country name into a filter.
- Open the app with `localStorage` cleared, then with corrupt saved JSON; fall back to defaults.
- Keyboard-only pass: no focus traps, no invisible focus, no lost focus after close.
- Reduced-motion OS setting on.
- Zoom 200% at 1280×800.

**Race conditions:** every async response must be ignorable. Use request identity or abort signals so a
stale response cannot overwrite newer state.

### 4.3 Alignment and spacing

**Tell:** buttons that are 29, 31, and 33 px tall in one row; icons that sit 1 px off the text baseline;
labels that drift left as the row grows.

**Rules**
- 4 px grid for margins, padding, and gaps. Sizes and radii also come from the scale.
- One control height per row; `items-center` for icon + label, and do not nudge with `mt-[1px]`.
- Icon boxes are even numbers (12/14/16/20) and use `shrink-0`; text truncates, icons do not.
- Use `min-w-0` plus `truncate` on any flex child that can receive long content. Never let a long
  country name push a button out of the row.
- Numeric columns (counts, percentages, timers) use `tabular-nums` and right alignment.
- Labels align with the start of their values in stacked forms; do not center mixed-width fields.
- Consistent hover vocabulary: containers lift via fill step; buttons flip to a shade; nothing scales
  by more than 1.02. No scale on text.
- Verify at 360 px: no horizontal scroll, no clipped primary action, no overlapping toasts.
- Prefer `dvh` over `vh` on mobile (`h-screen` can hide content under browser chrome).

---

## 5. Accessibility (strict WCAG 2.2 AA — enforced)

**Tell:** the design was validated by screenshot; keyboard users fall into a focus pit, low-contrast
slate text disappears on a dark panel, and maps are hover-only.

### 5.1 Contrast

| Element | Minimum |
| :--- | :--- |
| Body text (< 18.66 px regular) | 4.5:1 |
| Large text (>= 24 px, or >= 18.66 px bold) | 3:1 |
| Icons, borders that carry meaning, focus rings, chart areas | 3:1 |
| Disabled controls | exempt, but must still look disabled (opacity, not low contrast alone) |

- `text-warm-400` on `ink-950` and `ink-900` passes; `text-warm-500` is only for non-essential hints. If you need
  a hint to understand a control, it is essential: use `warm-400`.
- Never signal state with hue alone: pair with text, icon shape, or weight.
- Do not use color to distinguish two categories that are otherwise identical in a legend.

### 5.2 Focus and keyboard

- Every interactive element is reachable in DOM order; no `tabIndex` above 0.
- Visible `:focus-visible` ring, 2 px, `mean-400`, plus a `ring-offset` on dark surfaces.
- Do not remove outlines globally. If you customize, replace with an equally visible ring.
- Dialogs and popovers: focus moves in on open, is trapped while open, returns to the trigger on close.
  `Escape` closes. A backdrop click closes only when it cannot lose data; otherwise confirm or ignore.
- Lists and grids support arrow-key navigation where the pattern implies it (roving tabindex).
- Global shortcuts (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`) must not fire while typing in inputs, textareas, or
  selects, and must be documented in the UI (`title` text is acceptable).
- Hover must not be the only path: every hover affordance has a focus equivalent.

### 5.3 Semantics and ARIA

- Use real elements: `<button>`, `<label>`, `<nav>`, `<main>`, `<header>`, `<aside>`.
  No `div` with `onClick` and no `cursor-pointer` on non-interactive elements.
- Never nest interactive elements (no button inside button, no link inside label).
- Icon-only buttons need an `aria-label` from `en.json`; decorative icons get `aria-hidden="true"`.
- Toggles use `aria-expanded` (popovers) and `aria-pressed` (sticky buttons).
- Custom sliders (the gradient picker) use `role="slider"`, `aria-valuemin/max/now`, and arrow keys.
  Provide `aria-valuetext` when the numeric value is not self-explanatory (e.g., the hex color).
- Live progress: one `aria-live="polite"` region for generation status, updated at most once per second.
  Do not announce every country; announce phase changes, completion, and errors.
- The map SVG is `role="img"` with an accessible name; the authoritative data lives in the country list
  and inspector panel, not only in hover tooltips.
- Dialogs use `role="dialog"`, `aria-modal="true"`, and a labelled heading.

### 5.4 Forms and errors

- Visible label for every field. Placeholder is not a label.
- `aria-invalid` plus `aria-describedby` pointing at specific error text.
- Validate on blur or submit, not on every keystroke; never clear what the user typed.
- Error text: what is wrong and how to fix it, next to the field.
- Required fields are marked consistently; optional fields say "optional".

### 5.5 Motion and target size

- Respect `prefers-reduced-motion`: no transform or opacity animation beyond 100 ms; spinners may
  remain but must not pulse the whole panel.
- No flashing faster than 3 Hz. No autoplaying carousels or videos.
- Target size: 24×24 CSS px minimum (WCAG 2.2 SC 2.5.8), 44×44 recommended for touch-first controls.
  Icon buttons below 24 px need padding or a padded wrapper so the button box itself is at least
  24×24; the `target-size` axe rule is enabled in the WCAG audit, so undersized or crowded targets
  fail the e2e suite.
- Drag interfaces need a non-drag alternative (our sliders support arrow keys; the map canvas supports
  arrow-key pan, +/- zoom, and on-screen pan and zoom buttons).

### 5.6 Testing

**Automated gate (required for every UI change).** `tesselmapper-backend/test/e2e/wcag.spec.ts`
runs as part of `npm run test:e2e` and fails on any violation:

- axe-core audit with the `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, and `wcag22aa` rule sets on
  every page and interactive state: landing (work-in-progress notice, page body, expanded FAQ),
  map/county/territory galleries, every editor tab (prompt, legend, regions, style), the color
  picker, the region inspector, every auth dialog view (sign in, create account, reset password,
  signed-in account), and 360 px mobile layouts including the mobile menu and editor header menu.
  The WCAG 2.2 `target-size` rule is enabled explicitly because axe-core ships it disabled.
- Keyboard focus walk (Tab through each page): every focused element shows a visible focus indicator
  (2.4.7), stays inside the viewport, and is not covered by sticky chrome or overlays (2.4.11).
- Per-route `document.title` describes the current page (2.4.2).
- Map canvas pan and zoom work from the keyboard and from on-screen pan/zoom buttons (2.1.1, 2.5.7).

New pages, dialogs, tabs, popovers, and overlays must add a scan to `wcag.spec.ts` in the same
change; a failing axe rule or focus check blocks the change.

**Manual checks (per change):**

- Keyboard-only run of the changed flow.
- Screen reader smoke test (NVDA or VoiceOver): labels, dialog name, live region, error announcement.
- Contrast check with DevTools or a contrast plugin on the final colors, not on intent.
- Zoom to 200% at 1280×800 and confirm reflow, no clipped content, no two-axis scrolling.

---

## 6. Localization

**Tell:** hard-coded English in components, sentence fragments glued together, `toUpperCase()` on
dynamic strings, and a Spanish file that switches between tú and usted.

### 6.1 Single source of copy

- All UI copy lives in `src/i18n/en.json`; components call `t('key')`.
- No string concatenation to build sentences. Use one template with named parameters:
  `t('ai.form.generating', { completed, total })`.
- No HTML inside locale strings. If styling is needed, split into parts and compose with elements
  (as the legend empty state does) or use a component.
- The backend never sends localized prose for display; it sends `messageKey` plus params, and the
  frontend resolves it.

### 6.2 Grammar and plurals

- Write plural-neutral copy where possible ("{count} countries", "{count} indicators").
- When a language needs plural forms, add explicit keys (`keyOne`, `keyOther`) rather than appending
  "s" in code.
- Never assemble grammar from fragments ("Delete" + "category" + "?"). Translate whole sentences.
- Keep grammatical gender out of dynamic sentences; prefer structures that do not inflect the variable.

### 6.3 Numbers, dates, sorting

- Use `Intl.NumberFormat`, `Intl.DateTimeFormat`, and `Intl.Collator` with the active locale; never
  hard-code `MM/DD/YYYY`, decimal separators, or currency symbols.
- Store timestamps in ISO 8601; format at render time.
- Country lists sort with `Intl.Collator(locale)`; `localeCompare()` without a locale inherits the
  browser locale and is acceptable only as a temporary default.
- Percentages, durations, and file sizes use one helper each, not ad-hoc `toFixed()`.
- Do not use `toUpperCase()` on user or locale data (Turkish dotless i, accented characters). Uppercase
  only static labels, and prefer CSS `uppercase` where the source string stays intact.

### 6.4 Formality and tone per locale

- English: second person, neutral, no contractions in system messages.
- Spanish (when added): pick one register (usted for product copy is the default) and keep it across
  every screen. No mixing tú/usted. Keep a glossary for "map", "legend", "category", "country".
- Do not machine-translate UI strings without review; placeholders and fragments are the first thing to
  break.

### 6.5 Layout resilience

- Assume +30% string growth. Buttons and labels need room to wrap or truncate with a `title`.
- Avoid fixed-width buttons sized to the English word. Use `min-w-0` and let the label truncate.
- Do not bake text into images, SVG, or the exported map; the export carries user data only.
- RTL readiness: use logical utilities (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`) instead of
  `ml-*`, `mr-*`, `left-*`, `right-*` in new code. Directional icons mirror; the globe does not.
- Set `<html lang>` from the active locale; wrap mixed-language fragments with `lang` attributes.
- Pseudo-localization pass (e.g., `[!! … !!]` with +30% length) before declaring a layout responsive.

---

## 7. Extended anti-pattern catalog

Each row is something that ships in vibe-coded UIs. The "do instead" column is the review standard.

### 7.1 Decorative and visual

| Anti-pattern | Why it hurts | Do instead |
| :--- | :--- | :--- |
| Gradient text on headings | Reads as a template, breaks contrast unpredictably | Solid `text-paper` heading, one accent word at most |
| Aurora/glow blobs behind content | Adds noise, tanks contrast, costs paint time | Flat background, hierarchy from type and spacing |
| Glassmorphism on every panel | Blur stacks are expensive and reduce legibility | Opaque surfaces; blur only on floating overlays |
| `rounded-3xl` on small cards | Oversized radius fights density | Square chrome (`rounded-none`); 8 px inputs via `.field` |
| Borders + fill + shadow on one card | Triple elevation cue, muddy edges | Pick one; default to border |
| Mixed icon sets (lucide + emoji + PNG) | Visual noise, inconsistent stroke weights | lucide only, fixed sizes |
| Decorative grid/dot/beam backgrounds | Screams "AI landing page" | Plain surface; separators only where needed |
| Drop shadows on text | Cheap glow effect, unreadable on dark | No text shadows |
| Fake browser chrome / device frames | Props instead of UI | None |
| Sticky "Powered by AI" badge | Vendor theater | Put provenance in metadata, not chrome |

### 7.2 Copy and content

| Anti-pattern | Why it hurts | Do instead |
| :--- | :--- | :--- |
| Hero copy in a tool ("Welcome to your new workspace") | Wastes the first screen | Open on the working surface |
| "Get started in seconds" filler | Makes no promise the UI keeps | State the actual capability |
| Title Case In Every Heading | Inconsistent with sentence-case UI | Sentence case |
| "Oops!" / cute error mascots | Trivializes failure | What happened + what to do |
| Fake testimonials, logos, counters | Dishonest, obvious to users | Remove them |
| "Coming soon" nav items | Dead ends | Ship it or hide it |
| Placeholder Latin | Signals unfinished work | Real examples from the domain |
| Non-deterministic stubs ("Lorem 197 countries") | Confuses QA and users | Real data or explicit loading |
| Stale copyright year | Careless | Compute the year at render |
| Exclamation marks in system messages | Feels like marketing | Neutral tone |

### 7.3 Interaction and state

| Anti-pattern | Why it hurts | Do instead |
| :--- | :--- | :--- |
| Disabled button with no explanation | Dead end | Inline reason or tooltip; enable when ready |
| `alert()` / `confirm()` / `prompt()` | Blocks the app, unstyled, inaccessible | In-app dialog or inline confirmation |
| Toast for validation errors | Disappears before it is read | Inline, field-level error |
| Modal on modal | Focus chaos | Replace content or use a drawer in place |
| Hover-only row actions | Unusable on touch and keyboard | Always-visible or focus-revealed actions |
| Optimistic update with no rollback | UI lies after failure | Roll back and announce |
| Spinner over unchanged layout | Layout jump, no context | Skeleton matching final layout |
| Infinite spinner with no timeout | Feels frozen | Timeout + retry + support hint |
| Fake progress bar that jumps to 100% | Breaks trust | Real progress or indeterminate bar |
| Auto-open onboarding tour | Blocks the tool | Optional, dismissible help |
| Unsaved changes closed silently | Data loss | Warn, or keep drafts |
| Destructive primary next to save | Misclicks | Separate destructive actions, require confirm or undo |
| Double-submit allowed | Duplicate work/cost | Disable in flight, ignore re-entry |

### 7.4 Forms and inputs

| Anti-pattern | Why it hurts | Do instead |
| :--- | :--- | :--- |
| Placeholder as the only label | Disappears on type, fails a11y | Visible label |
| Validation only on submit | Late, frustrating | Validate on blur, summarize on submit |
| Clearing fields on error | Data loss | Preserve input |
| Free text where a select is safer | Invalid states | Constrain the input |
| No units in numeric fields | Ambiguous values | Suffix or helper with unit |
| Unlabeled icon buttons | Screen reader says "button" | `aria-label` from `en.json` |
| Autofocus stealing focus on load | Disorients | Focus only in dialogs |
| Hidden required markers | Surprise errors | Mark required consistently |
| Form that submits on Enter unexpectedly | Accidental sends | Explicit submit, guard multiline |

### 7.5 Responsive and performance

| Anti-pattern | Why it hurts | Do instead |
| :--- | :--- | :--- |
| `h-screen` on mobile | Content hides under browser chrome | `min-h-dvh`, `h-dvh` |
| Sidebar fixed at 320 px with no breakpoint | Horizontal scroll at 360 px | Breakpoint to a drawer or stacked layout |
| Missing `min-w-0` in flex rows | Long names overflow the row | `min-w-0` + `truncate` + `title` |
| 200+ unvirtualized rows | Jank on every keystroke | Memoized rows, virtualization if it grows |
| Whole SVG re-render per keystroke | Painting 231 paths per character | Split static layers, memoize projections |
| `backdrop-blur` over the animated map | Constant repaint, battery drain | Opaque tooltip surfaces |
| Late-loading web fonts | Layout shift | `font-display: swap`, system fallback stack |
| Base64 images inline | Bloats the bundle | Public asset or CDN |
| Scrollbars hidden globally | No affordance, breaks accessibility | Style, do not remove; keep keyboard scroll |
| Animating layout properties (`width`, `top`) | Jank | Animate `transform`/`opacity` only |
| 1 s+ animations on data updates | Feels sluggish | 120-200 ms, ease-out |

### 7.6 Data visualization and maps

| Anti-pattern | Why it hurts | Do instead |
| :--- | :--- | :--- |
| Choropleth of raw counts | Large countries always win | Rates, shares, or per-capita values |
| Rainbow / `jet` scale | Perceptually non-uniform, unreadable for color-blind users | Sequential lightness ramp, max 7 steps |
| Red-green-only encoding | 8% of men cannot read it | Blue-orange pairs, plus labels |
| "No data" same color as zero | Misreads missing values | Distinct slate, labeled "No data" |
| Legend order ≠ value order | Slows comprehension | Order by value or semantics, consistently |
| Unlabeled units | Values are meaningless | Unit in legend title |
| Mercator for area comparisons | Distorts area badly | Equal Earth for thematic maps; caveat Mercator |
| Tooltip as the only data channel | Unreachable by keyboard | Inspector panel / focus details |
| Microstate pins with no labels | Guessing games | Hover + focus label, searchable list |
| Historical data on modern borders with no caveat | Misleading | Caveat banner, historical notes |
| More than 7 categories | Colors become indistinguishable | Group into "Other" or split the map |
| Both the USA and its states carrying data | Two fills for the same area | States replace the country polygon; never populate both |

### 7.7 AI-product UX

| Anti-pattern | Why it hurts | Do instead |
| :--- | :--- | :--- |
| "AI is thinking" theater / fake typing | Dishonest, wastes time | Real phase events and progress |
| Vendor/model names in the UI | Implementation detail leaks as branding | Neutral product label; keep provider server-side |
| Fake "confidence" decoration | False assurance | Use the model's actual confidence + caveat |
| No cancel on long jobs | User is trapped | Cancel aborts upstream work, keeps prior state |
| Retrying silently in a storm | Surprise cost, rate limits | One retry with backoff, visible status |
| Hidden pricing per generation | Trust break | Show the cost model or make limits explicit |
| Chat bubbles wrapped around a non-chat tool | Wrong interaction metaphor | Purpose-built form + results |
| Prompt examples that overpromise | Users bounce off failures | Examples that match real capability |
| Hallucinated rows shown as facts | Data corruption | Validation, fallback category, "review manually" note |
| Losing a finished map on navigation | Lost work | Persist drafts and cache results |

### 7.8 Trust and content

- No dark patterns: no pre-checked marketing consent, no fake urgency, no confirmshaming
  ("No thanks, I hate saving time").
- Never expose secrets, API keys, or raw provider errors with account identifiers in the UI.
- Error copy must not blame the user for a system failure.
- Deletion is reversible (undo) or explicitly confirmed with the object named.
- State what is stored locally (drafts and recent colors use `localStorage`) and provide a reset path.
- Accessibility statements and privacy notes describe what the app actually does, not aspirations.

---

## 8. Verification matrix

Run what applies to the change. Anything not run goes in the PR as a known gap.

| Dimension | Minimum cases |
| :--- | :--- |
| Viewports | 360×640, 768×1024, 1280×800, 1440×900, 1920×1080 |
| Zoom | 200% at 1280×800 |
| Input | mouse, keyboard only, touch (primary flow) |
| Network | fast, Slow 3G, offline mid-request, server 500 |
| Content | empty, one item, 197 sovereign countries, 231 regions, 500-char prompt, longest country name |
| Data | 0 regions painted, all regions painted, custom colors, deleted category with regions |
| Locale | en; pseudo-locale with +30% length; RTL smoke when a locale lands |
| Motion | `prefers-reduced-motion: reduce` |
| Theme | dark (only theme today); verify exported PNG/SVG legibility separately |
| Browsers | Chrome, Edge, Firefox, Safari (latest two majors) |
| Persistence | reload with draft, reload with recents, corrupt `localStorage`, cleared storage |
| Streaming | start, observe progress, cancel mid-run, retry after failure, complete, cache hit |

**Evidence:** attach before/after screenshots for visual changes, and a short recording for
multi-step or streaming interactions. Screenshots without the failing state are not evidence.

---

## 9. Review checklist

**Copy and i18n**
- [ ] Every string is in `en.json` and referenced through `t()`; no literals in JSX.
- [ ] Sentence case, concrete verbs, no banned phrases, no emoji, at most one em dash per paragraph.
- [ ] Backend-emitted copy arrives as `messageKey` + params, not prose.
- [ ] No string concatenation, no hard-coded dates, numbers, or pluralization by suffix.

**Visual**
- [ ] Ink/paper neutrals + North Texas green accent + semantic colors only; no blue/purple/pink accents; chrome is square.
- [ ] No decorative glow, gradient text, glassmorphism stack, or neon palette.
- [ ] Max two card nesting levels; one elevation strategy per surface.
- [ ] Spacing on the 4 px grid; one control height per row; icon and text baselines aligned.
- [ ] Type sizes come from the scale; new arbitrary `text-[Npx]` values are justified or replaced.

**States**
- [ ] Idle, loading, empty, error, retry, and disabled states exist for every async surface.
- [ ] Loading preserves layout (skeleton or stable container), no jump-to-content shift.
- [ ] Errors state what happened and what to do; no stack traces, no "Oops".
- [ ] Empty states explain the absence and offer the next action.
- [ ] Long jobs have a visible cancel that aborts upstream work.

**Interaction**
- [ ] Cancel/close works mid-transition; reopen is clean.
- [ ] Escape closes overlays; focus returns to the trigger.
- [ ] No double-submit; stale responses cannot overwrite newer state.
- [ ] Resize with overlays open leaves no clipping or overlap.
- [ ] Offline and 500 responses degrade to an actionable message.
- [ ] No `alert()` / `confirm()` / `prompt()`.

**Accessibility (strict WCAG 2.2 AA)**
- [ ] Keyboard-only path works end to end with visible focus that is never obscured (2.4.7, 2.4.11).
- [ ] Icon buttons have `aria-label`; decorative icons are `aria-hidden`.
- [ ] Contrast: 4.5:1 body text, 3:1 non-text, including placeholders and disabled hints.
- [ ] Dialogs trap and restore focus; live regions announce phase changes, not every item.
- [ ] Target size >= 24×24 CSS px (2.5.8); drag interactions have keyboard and single-pointer alternatives (2.5.7).
- [ ] Per-route `document.title` describes the page (2.4.2).
- [ ] Every new page, dialog, tab, popover, or overlay is covered by `tesselmapper-backend/test/e2e/wcag.spec.ts`.
- [ ] `prefers-reduced-motion` respected.

**Responsive and performance**
- [ ] 360 px wide: no horizontal scroll, primary action visible, no overlap.
- [ ] Long strings truncate with a title instead of pushing layout.
- [ ] 200% zoom reflows without two-axis scrolling.
- [ ] No new blur stacks over animated content; no layout-property animations.

**Honesty**
- [ ] Every visible control works; nothing fake, nothing "coming soon".
- [ ] Provenance, confidence, and caveats are accurate.
- [ ] Local persistence is disclosed where it matters.

**Commands**
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build` (release-bound changes)
- [ ] `npm run test:e2e` in `tesselmapper-backend` (includes the WCAG 2.2 AA audit)

### PR description template

```md
## What changed
- ...

## Why
- ...

## Evidence
- Before/after: ...
- Verified at: 360 / 768 / 1280 / 1440, 200% zoom, keyboard-only, reduced motion

## Checks
- typecheck: pass
- tests: pass (N tests)
- e2e + WCAG 2.2 audit: pass / n/a
- build: pass / n/a

## Known gaps
- ...
```

---

## 10. Smell greps

`src/test/uiGuards.test.ts` runs the machine-checkable subset of these checks on every `npm test`
(emoji, banned phrases, banned color classes, blocking dialogs, literal JSX copy). The commands below
cover the rest and are useful for a quick manual sweep from the repo root.

```powershell
# Emoji in source or locale files
rg -n -P "[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]" tesselmapper-frontend/src

# Banned decorative color families
rg -n "(sky|blue|indigo|purple|violet|fuchsia|pink|rose)-" tesselmapper-frontend/src

# Every gradient, reviewed one by one
rg -n "bg-gradient|bg-clip-text" tesselmapper-frontend/src

# Literal copy in JSX attributes
rg -n "(placeholder|aria-label|title)=\"" tesselmapper-frontend/src

# Glow and blur stacking
rg -n "blur-|drop-shadow" tesselmapper-frontend/src

# Blocking browser dialogs
rg -n "alert\(|confirm\(|prompt\(" tesselmapper-frontend/src

# One-off type sizes
rg -n "text-\[\d+px\]" tesselmapper-frontend/src

# Banned marketing phrases
rg -n -i "seamless|effortless|unleash|supercharge|at the speed of thought|cutting-edge|next-generation|world-class|game-changing|level up|unlock" tesselmapper-frontend/src tesselmapper-frontend/docs tesselmapper-backend/src

# Unfinished markers
rg -n "TODO|FIXME|HACK" tesselmapper-frontend/src tesselmapper-backend/src
```

PowerShell fallback when `rg` is unavailable:

```powershell
Get-ChildItem tesselmapper-frontend/src -Recurse -Include *.ts,*.tsx |
  Select-String -Pattern "(sky|blue|indigo|purple|violet|fuchsia|pink)-|bg-gradient|text-\[\d+px\]"
```

---

## 11. Known deviations (legacy, do not extend)

These exist today and are tolerated. New code must not add more of them.

| Deviation | Where | Status |
| :--- | :--- | :--- |
| Inputs keep 8 px radius while all other chrome is square | `.field` | Intentional; Takeoff Engine practice |
| Dense micro-labels use `text-[10px]` / `text-[11px]` | Sidebar and overlays | Legacy; define a named scale step before adding a new arbitrary size |
| `backdrop-blur` on floating overlays over the map | Loading overlay, tooltips | Accepted; do not add blur to static panels |
| Physical spacing utilities (`left-*`, `right-*`) | Older components | Legacy; new code uses logical properties |
| Light theme not supported | Whole app | Dark is the product; do not half-implement a light theme |

---

## 12. References

- WCAG 2.2 Quick Reference, W3C: <https://www.w3.org/WAI/WCAG22/quickref/>
- WAI-ARIA Authoring Practices (dialog, disclosure, slider): <https://www.w3.org/WAI/ARIA/apg/patterns/>
- Inclusive Components, Heydon Pickering: <https://inclusive-components.design/>
- Color Universal Design (Okabe-Ito palette): <https://jfly.uni-koeln.de/color/>
- ColorBrewer (sequential/diverging/categorical palettes): <https://colorbrewer2.org/>
- MDN: `prefers-reduced-motion`, `Intl`, `aria-live`, `:focus-visible`
- Tailwind CSS documentation: <https://tailwindcss.com/docs>
- lucide icons: <https://lucide.dev/icons/>

