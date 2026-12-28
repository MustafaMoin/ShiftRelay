# DESIGN SYSTEM — AFTER HOURS

**Design Direction:** After Hours (reference: `reference/index.html` and `reference/review/*.png`).  
**Tokens File:** `design-system/tokens.css`

## Core Palette
| Token | Value | Purpose |
|---|---|---|
| `--sr-bg` | `#071318` | Midnight lobby base |
| `--sr-petrol` | `#10242b` | Deep petrol secondary canvas |
| `--sr-surface` | `#112329` | Elevated receipt/card surface |
| `--sr-surface-2` | `#203a42` | Interactive hover/selected surface |
| `--sr-gold` | `#f1c58a` | Champagne gold primary CTA & accents |
| `--sr-on-gold` | `#091415` | High-contrast dark ink on gold buttons |
| `--sr-ink` | `#f5f8fa` | Primary text |
| `--sr-ink-2` | `#b8c7cc` | Secondary text |
| `--sr-ok` | `#61d6a1` | Verified / compliant (always paired with text) |
| `--sr-warn` | `#f2bd68` | Empty / pending / draft warning |
| `--sr-err` | `#ff7d7d` | Flagged / policy breach / mismatch |

Optional light editorial theme (`[data-theme="light"]`) supports bright admin reading & printing via the header theme toggle.

## Typography
- **English Sans:** DM Sans variable (`public/fonts/dm-sans-latin-wght-normal.woff2`, OFL license preserved)
- **Vietnamese Sans:** Be Vietnam Pro (`@fontsource/be-vietnam-pro`) for crisp composed & decomposed diacritics
- **Expressive Accent:** Fraunces variable italic (Latin + Vietnamese subsets in `public/fonts/`, OFL license preserved), reserved for **one short phrase** at a time
- **Monospace Logs:** JetBrains Mono (`@fontsource/jetbrains-mono`) with `tabular-nums`

## Component Inventory
`Brand`, `BrandMark`, `ShiftClock`, `Ticket`, `SiteChromeHeader`, `SiteChromeFooter`, `PolicyDialog`, `BookingDeskDialog`, `VoiceControls`, `HandoffDialog`, `EvidenceReceipt`, `ComparisonView`, `SimulationClient`.
