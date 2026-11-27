# MRS Bearings CRM Design System

Version 2.0. Tokens live in `frontend/src/styles/index.css`. Components live in `frontend/src/components/`.

## 1. Product brief

**Product:** a web CRM with 13 main screens, plus login, password reset and system pages.

| User | What they do here |
|---|---|
| Super Admin | Configures the system, users, roles and master data |
| CRM Manager | Manages the team, leads, deals, reports and assignments |
| Sales Manager | Tracks their team's leads, pipeline and targets |
| Sales Executive | Works their own leads, customers, activities and deals |
| Support Executive | Resolves their assigned tickets |
| Viewer / Management | Reads permitted dashboards and reports |

**Key flow:** lead capture → assign → contact → qualify → convert → deal → won or lost → support.

**What this means for the design:** people use it all day and mostly read tables and forms. So the UI stays calm and low-glare, numbers align, and status never relies on color alone.

v2.0 rebrands the v1.0 system. The audit found one brand-name placeholder in 4 places, one old logo in 3, and 3 statuses whose `primary` tone would read as an error in red.

## 2. Rules

### Brand

The logo belongs to MRS Bearings Private Limited. Use the supplied artwork and never redraw or recolor it.

| Asset | File | Use |
|---|---|---|
| Full logo | `frontend/public/brand/mrs-logo.png` | Login page, expanded sidebar |
| MRS mark | `frontend/public/brand/mrs-mark.png` | Collapsed sidebar |
| Favicon | `frontend/public/favicon.png` | Browser tab, mark on a white tile |

All three are made from the supplied PNG: white background removed, exact logo colors kept (red `#E31E24`, charcoal `#2B2A29`). Company name and asset paths live in `frontend/src/lib/brand.ts`.

### Color

Components use the tokens, never raw hex. Neutrals are warm greys, to sit well with the red and stay low-glare.

| Token | Hex | Use |
|---|---|---|
| `app` | `#F1EFEC` | Page background |
| `sidebar` | `#E7E4DF` | Sidebar |
| `surface` | `#F8F7F4` | Cards, dialogs, inputs |
| `surface-muted` | `#ECE9E4` | Hover, table groups, kanban columns |
| `line` | `#DCD8D2` | Dividers, card borders |
| `line-strong` | `#8B857D` | Input borders |
| `ink` | `#2B2A29` | Primary text, the logo's charcoal |
| `ink-soft` | `#5B5751` | Secondary text |
| `primary` / `primary-hover` | `#CF1F26` / `#B01A20` | Primary buttons, a deeper step of the logo red |
| `primary-ink` / `primary-tint` | `#A8181E` / `#F7E4E2` | Links, active nav, avatars |
| `on-primary` | `#FDFCFB` | Text on primary and danger buttons |
| `teal-ink` / `teal-tint` | `#1F6B62` / `#DDEDEA` | In-progress status badges |
| `success`, `warning` | `#5F9678`, `#C69A52` | Base status colors |
| `danger-strong` / `danger-ink` | `#7A1F2B` | Destructive buttons, error text. Wine, so it differs from brand red |
| `*-ink` / `*-tint` | see `index.css` | Status text on a tinted badge |

**Red means action, not trouble.** Because brand red is the primary color, in-progress statuses use teal, errors use wine with an icon and label, and progress bars use `chart-1`.

### Contrast results

| Pair | Ratio | Needed |
|---|---|---|
| `ink` on `app` | 12.48 | 4.5 |
| `ink-soft` on `sidebar` (the lowest text pair on a neutral) | 5.66 | 4.5 |
| `on-primary` on `primary` | 5.29 | 4.5 |
| `primary-ink` on `sidebar` | 5.88 | 4.5 |
| `primary-ink` on `primary-tint` | 6.09 | 4.5 |
| `on-primary` on `danger-strong` | 9.96 | 4.5 |
| Success / warning / danger / teal badge | 5.11 / 5.31 / 8.22 / 5.21 | 4.5 |
| `line-strong` input border on `surface` | 3.41 | 3.0 |

### Chart colors

Use in this fixed order, and never reorder by rank. It passes the dataviz validator against `surface`, including color-blindness separation.

`chart-1 #128C78`, `chart-2 #B08237`, `chart-3 #4B79C4`, `chart-4 #CF1F26`

### Type and spacing

- **Font:** Figtree. Numbers in tables and KPIs use `tnum` (tabular figures).
- **Type scale:** 12, 13, 14 (body), 16, 20, 28 px, as `text-xs` to `text-xl`.
- **Spacing:** mostly 4, 8, 12, 16, 24 px (`1`, `2`, `3`, `4`, `6`).
- **Radius:** card 14, control 10, chip 6 px.

## 3. Component library

| Name | Code |
|---|---|
| `Button / Primary, Secondary, Ghost, Danger` | `ui/button.tsx` |
| `Input / Text`, `Input / Textarea`, `Input / Field` | `ui/field.tsx` |
| `Input / Select` | `ui/select.tsx` |
| `Overlay / Dialog, Drawer, Confirm` | `ui/dialog.tsx` |
| `Card`, `Badge`, `Tooltip`, `Tabs`, `Skeleton` | `ui/primitives.tsx` |
| `Nav / Sidebar`, `Nav / Topbar`, `Brand / Logo` | `layout/app-shell.tsx` |
| `Data / Table`, `Data / FilterBar` | `shared/data-table.tsx` |
| `Form / Drawer` (form built from a field list) | `shared/form-drawer.tsx` |
| `Page / Header`, `Data / KPI Card`, `Data / Chart Card`, `Data / Details` | `shared/page.tsx` |
| `Chart / Trend`, `Chart / Bars`, `Chart / Progress` | `shared/charts.tsx` |
| `Status / Badge` | `shared/status-badge.tsx` |
| `State / Empty, Error, Skeleton`, `User / Avatar` | `shared/states.tsx` |
| `Activity / Timeline`, `Activity / Form` | `shared/activity.tsx` |

## 4. Usage guidelines

| Do | Don't |
|---|---|
| Use one primary button per view, for the main action | Put two primary buttons side by side |
| Show status with a label and a color | Use a colored dot alone |
| Use a `Drawer` for forms, so the list stays in context | Open a new page for a short form |
| Show errors under the field, in words | Show only a red border |
| Ask for confirmation before archiving or deactivating | Delete immediately with one click |
| Say what to do next in empty states | Show only "No data" |
| Keep chart text in `ink` and `ink-soft` | Color text with the series color |
| Add a new color as a token first | Write a hex value in a component |
| Keep the logo in its supplied colors | Tint the logo, or rebuild it with `primary` |
| Keep red for the main action and the brand | Use red for a status that is not an error |

## 5. Changelog

- **v2.0 (2026-11-07):** MRS Bearings rebrand. Logo assets, warm grey neutrals, logo charcoal as ink, deepened logo red as primary, wine danger, new teal status tone, `chart-4` in brand red. Fixed the collapsed sidebar, where all icons looked active.
- **v1.0 (2026-11-07):** first version. Tokens, core components and all CRM screens.
