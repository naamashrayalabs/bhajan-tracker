# Bhajan Tracker — Project Rules

## Commands
- Dev: `npm run dev`
- Verify: `npx tsc --noEmit && npm run build`

## General
- Explain plans, errors, and finished work in plain, non-technical English.
- For multi-file or behavior changes, share a short plan and wait for approval before editing. For single-component polish, stay strictly within the requested scope.
- Work in stages on large tasks; check affected screens in light and dark mode at 375px before reporting.
- Never break working features or expose/commit `.env` secrets.

## Scope & Code
- Edit only named files; ask before touching other files or creating helper scripts.
- Do not rename/remove `localStorage` keys without approval; report any new key.
- Put user-facing strings in `src/strings.ts`; use `formatNumber` and `formatDuration`.
- Whenever any UI copy, screen, or feature is added or updated, add or update its Hindi (`hi`) version in `src/strings.ts` simultaneously.
- Keep calculations in `sadhana.ts` and existing logic modules—never duplicate math.

## Design & Tone
- Use semantic tokens from `index.css` only (no hardcoded hex colors or `isDark` ternaries; Google logo colors are the only exception).
- Poppins only (400–700); no Inter or Playfair Display. Saffron is logo-only.
- Mobile-first at 375px, `>=44px` tap targets, tactile press only on tappable items, no placeholder/"coming soon" UI.
- Keep light and dark changes isolated; respect gurus, scriptures, and mantras.
- Tone: encouraging and non-shaming, no red progress/history or streak-loss guilt. Milestone labels like `days strong`, `Locked`, and subtle flame/progress markers are allowed when they match approved UI designs.

## Priority Order
Data & behavior safety > readability > Home layout > brand tokens/tactile feel. Stop and ask on conflicts.

## Git & Handoff
- One branch per task; show branch and working-tree status before starting; never push/merge to `main` without approval.
- Start by reading `GEMINI.md` and `HANDOFF.md` (brief summary). End by updating `HANDOFF.md` (branch/commit, plain-English summary, open issues, next step, do-not-touch list).

## Corrected Twice
- Do not alter ledger/streak math or `public/logos/*` / `public/gurus/*` unless explicitly requested.
