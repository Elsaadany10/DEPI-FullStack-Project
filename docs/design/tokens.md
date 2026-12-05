# Design Tokens

Owned by **P5 (UI/UX)** (`T2.12`, Section 7.1). Implemented in [theme.css](file:///m:/Project/src/frontend/css/theme.css).

## Colors & Contrast (Target >= 4.5:1 for normal text)
| Token | Hex | Usage |
|---|---|---|
| `brand-primary` | `#1F3A5F` | Navbar, primary buttons, headings, table header text |
| `brand-primary-dark` | `#162B47` | Hover/active state of primary |
| `brand-accent` | `#C8963E` | Highlights, price pill background (with `#1E2430` dark text), Book button |
| `accent-text` | `#8A6420` | Gold accent when used as text on white/off-white |
| `page-bg` | `#F7F5F0` | Warm off-white page background |
| `surface` | `#FFFFFF` | Cards, tables, modals |
| `border` | `#E1DDD3` | Card and table borders |
| `text` | `#1E2430` | Primary body text |
| `text-muted` | `#5B6573` | Secondary text |
| `success` | `#2E7D5B` | Success alerts and toasts |
| `warning` | `#B07A00` | Warning alerts |
| `danger` | `#B3392B` | Danger actions and error alerts |
| `info` | `#2F7FA8` | Info alerts |

## Status Label Tokens
| Status | Class | Background | Text |
|---|---|---|---|
| `Confirmed` | `status-confirmed` | `#E3F0F8` | `#1D5F85` |
| `CheckedIn` | `status-checkedin` | `#E1F3EA` | `#1E6B49` |
| `CheckedOut` | `status-checkedout` | `#ECEEF1` | `#4A5361` |
| `Cancelled` | `status-cancelled` | `#FBE5E2` | `#9B2C20` |
| `Available` | `status-available` | `#E1F3EA` | `#1E6B49` |
| `Maintenance` | `status-maintenance` | `#FFF3D6` | `#7A5600` |
| `Active` | `status-active` | `#E1F3EA` | `#1E6B49` |
| `Inactive` | `status-inactive` | `#ECEEF1` | `#4A5361` |

## Typography & Layout
- **Headings:** `Georgia, "Times New Roman", serif` (`h1` `2rem` desktop / `1.75rem` mobile, `h2` `1.5rem`, `h3` `1.25rem`).
- **Body & UI:** System sans-serif stack (`1rem`, line-height `1.5`, tabular numbers for prices).
- **Breakpoints:** Mobile `390px` (fluid, 12px side padding), Tablet `768px` (720px container), Desktop `1280px` (1140px container), 12-column Bootstrap grid.
