# Accessibility audit — Learn Ultimate Frisbee app

Date: 2026-06-23  
Target: WCAG 2.2 AA where practical for this static single-page app  
Primary file: `index.html`

## Scope

Full interaction-model pass for blind/low-vision, keyboard-only, reduced-motion, and mobile screen reader users. Lesson choreography, routes, coordinates, puck movement, score triggers, and roster business logic were not changed except where a non-visual text alternative was required.

## Audit findings (before)

| Area | Issue |
|------|--------|
| Landmarks | No skip link; topbar was a generic section, not nav |
| Headings | One h1 present; lesson h2 OK; modal h2 OK |
| Form labels | Practice/Line/View selects used visual spans without `for`/`id` pairing |
| Icon buttons | Back/Play/Next/Reset/Whiteboard relied on `title` only |
| Progress | Bar had no `role="progressbar"` or step context for AT |
| Field SVG | Routes SVG exposed without text alternative |
| Screen readers | No step summary; animation-only field |
| Roster modal | No `role="dialog"`, focus trap, Escape, or focus return |
| Roster inputs | Placeholder-only naming on name/abbr/role/status fields |
| Focus | Limited global `:focus-visible` styles |
| Contrast | Some muted label text below ideal AA on cream background |
| Reduced motion | Only partial (focus pulse, nudge, row slide) |
| Touch targets | Mobile lesson controls were 36px tall |
| Status | Roster save note existed but no live region for modal edits |
| Images | No `<img>` tags in repo |

## Fixes applied

### Semantic structure
- Skip link to `#main-content`
- Topbar wrapped in `<nav aria-label="Lesson settings">` with labeled selects
- Lesson layout section `aria-label="Lesson field and steps"`
- Field `role="region"` with `aria-describedby="lessonSrSummary"`
- Lesson panel `aria-label="Lesson steps"`; playback controls in labeled `<nav>`
- Roster modal: `role="dialog"`, `aria-modal="true"`, `aria-labelledby="rosterModalTitle"`
- Coach board: dialog semantics when opened

### Labels and controls
- All top-bar selects: `for` + `id` + `aria-labelledby`
- Playback Speed labeled; Play/Pause exposes `aria-label` + `aria-pressed`
- Back, Next, Reset, Whiteboard, sheet handle: explicit `aria-label`s
- Why toggle: `aria-expanded` + `aria-controls`
- Roster row inputs/selects: per-player `aria-label`s (name, abbreviation, role, status)
- Drag/reorder: `Reorder [Name]`, `Move [Name] up/down`
- X buttons: existing `Move [Name] to Subs` / `Remove empty row` kept
- Lucide icons in buttons marked `aria-hidden="true"`

### Screen reader lesson summary
- `#lessonSrSummary` (visually hidden): full step text — practice, step X of Y, title, body, disc holder, movement hint, selected-player note
- `#stepAnnounce` (`aria-live="polite"`): short announcement on step/practice/line/player change only (not every animation frame)
- Progress bar: `role="progressbar"` with `aria-valuetext`

### Field / SVG
- Routes SVG: `aria-hidden="true"`
- Decorative field layers remain `aria-hidden` (bubbles, labels, cones, teach overlay, disc)
- Step 1 puck name reveal: keyboard-focusable with `Name, offense, role` labels; 44px tap target on mobile

### Roster modal
- Focus moves to line select on open
- Tab cycle trapped inside modal; Escape closes
- Focus returns to Edit roster on close (Save or Cancel)
- `#rosterStatusLive` announces Not available moves and save confirmation

### Keyboard and focus
- Global `:focus-visible` ring (blue, offset, shadow) on interactive controls
- No new mouse-only dead ends introduced

### Color contrast
- Label/muted text darkened slightly (`#4d5755`, step count green `#0a3d1c`)

### Reduced motion (`prefers-reduced-motion: reduce`)
- Confetti and score shake disabled
- Puck/disc CSS transitions set to 0ms via `--move-duration`
- Panel sheet transition, bubble/route pulse animations suppressed
- Intro pull wobble already skipped

### Touch targets (mobile ≤620px)
- Lesson controls 44px height
- Roster X buttons 44px
- Edit roster link min-height 44px
- Step 1 pucks min 44px when name-reveal active

### Public pages (quick audit)
- `/` — main fixes above
- `learn-ultimate-preview/` — already has landmarks, labeled SVG field diagram, nav labels; no changes
- `gameplay-analyzer.html` — added focus-visible styles on lock screen
- `free-ultimate-frisbee-gameplay-analyzer/` — audit only; no code changes (out of scope for safe fixes)

### Images
- No `<img>` elements anywhere in the repository

## Regression checks

After deploy, verify:
- Vertical Stack, Breaking the Cup, Horizontal Stack Beta, Dump/Swing load
- Step 7 Vertical Stack copy unchanged
- Score/confetti works unless reduced motion
- Step 1 puck name reveal
- Team and player views; Line 1 / Line 2
- Not available sorting; Edit roster; abbreviations; X buttons
- No HO white-dash artifacts; no console errors

## Testing approach

1. JS syntax: extract and parse `<script>` block
2. `git diff --check`
3. DOM inspection for landmarks, labels, live regions
4. Keyboard-only path: Tab through app → Play → Back/Next → Edit roster → Tab fields → X → Escape → focus return
5. Reduced motion: `prefers-reduced-motion: reduce` in devtools
6. Mobile width 390px for touch targets and sheet controls
