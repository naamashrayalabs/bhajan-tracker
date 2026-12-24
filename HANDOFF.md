# Handoff Status

## Current Branch
`light-cream-cards`

## Last Commit
`35aa875` — Checkpoint: all work so far (settings, mantra, brahmacharya, insights, lifestyle). Working tree is clean for app code.

## Implemented Features
- Naam Jap (Tap, Type, Timer)
- Mantra Practice
- Brahmacharya and Lifestyle tab
- Settings
- Insights
- Yearly heatmap and monthly calendar

## UI Design Passes Prepared (Pending Code Application)
- Brahmacharya hero card: dynamic Path of Sanyam milestone progress bar (`<daysRemaining> days to <nextTierName>` + `<streak> / <nextTierDays> days`), leaf-free Light/Dark artwork swap, tighter vertical rhythm, and anchored endpoint marker.
- Path of Sanyam grid: warm cream/indigo/rose-pink styling with Achieved, Active (inline progress), and Locked states.
- Insights milestones: segmented Naam Jap / Mantra Jap toggle with the proposed tier collection.
- Showing Up cards: upgraded Days Showed Up and Longest Run cards with radial badges, subtle line-art accents, and dot-progress indicators.

## Known Issues
- `GEMINI.md` tone rule was relaxed to allow approved UI copy (`days strong`, `Locked`, and subtle flame/progress markers); apply the matching wording and asset cleanup in code rather than leaving stale copy notes behind.
- Decorative leaves, repeated chips, corner specks, and card-proportion mismatches on the current renders need to be reconciled against the leaf-free assets.
- The `Sleep (Soon)` tab is a placeholder.
- Brahmacharya and Mantra core calculations/ledger logic must not be extended or altered during UI passes.
- Reminders only work while the app is open.
- Real-phone testing has not been done yet.
- Branches remain unmerged (`light-cream-cards`, `home-redesign`, `timer`, etc.).

## Next Step
Apply the Brahmacharya card proportion/asset polish in `LifestyleScreen.tsx`, then stage the Insights milestone & Showing Up card updates, verify `npx tsc --noEmit && npm run build`, and check 375px Light/Dark modes.

## Do Not Touch
- `home-redesign-backup`
- `main`
- `public/logos/*`
- `public/gurus/*`
- `sadhana.ts`, `bhakti_entries`, and `bhakti_mantra_entries` calculation logic
