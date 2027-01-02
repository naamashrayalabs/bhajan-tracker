# Handoff Status

## Current Branch
`wake-up`

## Last Commit
Stage 2 on `wake-up` (following Stage 1 `b8305e2`, branched from `light-cream-cards` `6b631e8`): wake-first `"I'm awake"` logging flow, `"Wake-up times"` chart (`Week / Month / 3 Months` with horizontal scroll, consecutive-only lines, dot tooltips, and Night Vigil markers), and theme-consistent date/time pickers.

## Implemented Features
- Naam Jap (Tap, Type, Timer)
- Mantra Practice
- Brahmacharya (with lotus/leaf header badge removed on hero card) and Wake Up (wake-first flow + `"Wake-up times"` chart) under Lifestyle tab
- Settings (with Wake Up visibility toggle)
- Insights
- Yearly heatmap and monthly calendar

## New LocalStorage Keys (Wake Up)
- `bhakti_wakeup_entries`: local `YYYY-MM-DD` / `HH:mm` wake-up records (with optional bedtime, Night Vigil flag, and optional `tzOffsetMinutes` for neutral travel hints)
- `bhakti_wakeup_session`: optional open rest session timestamp
- `bhakti_wakeup_window`: preferred morning wake-up window (default `04:30`–`05:30`)

## UI Design Passes Prepared (Pending Code Application)
- Brahmacharya hero card: dynamic Path of Sanyam milestone progress bar (`<daysRemaining> days to <nextTierName>` + `<streak> / <nextTierDays> days`), leaf-free Light/Dark artwork swap, tighter vertical rhythm, and anchored endpoint marker.
- Path of Sanyam grid: warm cream/indigo/rose-pink styling with Achieved, Active (inline progress), and Locked states.
- Insights milestones: segmented Naam Jap / Mantra Jap toggle with the proposed tier collection.
- Showing Up cards: upgraded Days Showed Up and Longest Run cards with radial badges, subtle line-art accents, and dot-progress indicators.

## Known Issues
- `GEMINI.md` tone rule was relaxed to allow approved UI copy (`days strong`, `Locked`, and subtle flame/progress markers); apply the matching wording and asset cleanup in code rather than leaving stale copy notes behind.
- Decorative leaves, repeated chips, corner specks, and card-proportion mismatches on the current renders need to be reconciled against the leaf-free assets.
- Brahmacharya and Mantra core calculations/ledger logic must not be extended or altered during UI passes.
- Reminders only work while the app is open.
- Real-phone testing has not been done yet.
- Branches remain unmerged (`light-cream-cards`, `home-redesign`, `timer`, etc.).

## Next Step
Test `wake-up` on a real phone and review with the user before merging unmerged branches (`wake-up`, `light-cream-cards`, etc.) into `main`.

## Do Not Touch
- `home-redesign-backup`
- `main`
- `public/logos/*`
- `public/gurus/*`
- `sadhana.ts`, `bhakti_entries`, and `bhakti_mantra_entries` calculation logic
