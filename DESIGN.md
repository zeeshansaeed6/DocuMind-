# DocuMind design system

World: a rubricated manuscript. Vellum paper, blue-black ink, one vermilion rubric. Mode: Operate (a tool people complete a task in), so the world lends only type, palette, density and one signature move; layout and controls stay standard web components.

## Signature move
The question is rubricated: set in vermilion italic serif above a hairline rule. The answer is the page: serif text on a leaf, with a hairline-ruled voice strip under it. Vermilion also marks the live voice (play button, equalizer, mic while listening).

## Palette (CSS variables in `frontend/src/styles.css`)
| Role | Light | Dark |
|---|---|---|
| paper (page) | #f3ecdd | #14161b |
| leaf (surface) | #fbf7ec | #1c1f26 |
| ink | #1d2433 | #ece6d6 |
| ink-2 (muted) | #4d4a42 | #aaa798 |
| rule (hairline) | #d9cdb4 | #333844 |
| rubric (accent) | #a63a2b | #e57a63 |
Status colours (ok, warn, err) and incognito (indigo-tinted paper) sit on top only where they carry meaning. Dark mode follows `prefers-color-scheme`.

## Type
Literata (serif) for everything read or written: answers, headings, document names, the question input. Albert Sans for controls and labels. Indic and Arabic scripts fall back to Noto Serif/Naskh and system fonts. Answers are capped at 70ch.

## Material
Light glass (translucent leaf + 14px blur) only on cards and overlays: dropzone, active-document card, sample cards, input bar, mobile history drawer. Everything else is flat with hairline rules.

## Controls and states
Pills for quick actions and voice controls, 8px radius for secondary buttons, 12px for send/mic. Every control has hover, active, disabled and focus-visible states; send crossfades arrow to spinner; errors do one short shake; reduced-motion removes all animation.

## Scope
Visual layer only. Behavior, API, hooks, backend and deploy config are untouched; class names and ARIA hooks are unchanged.

## Theme and structure
Theme: System / Light / Dark switch in the header, stored in localStorage (`documind_theme`) and applied as `data-theme` on `<html>`; System follows the OS. Structure (Claude-style): header with a history toggle; one centred conversation column; the composer holds the attached-document chip, the input with a "+" attach button, and quick actions (or sample documents on the home screen). History collapses to nothing on wide screens (remembered in `documind_sidebar`) and is a drawer under 900px. Files can also be dropped anywhere on the page.
