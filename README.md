# Relevance Engine — Admin Portal

Operations dashboard and management interface for the Relevance Engine. Built with Next.js 16, shadcn/ui, and Tailwind CSS. Connects to the Rust backend API for all data operations.

## Screenshots

> Dark and light themes supported. Toggle via the sidebar icon.

## Architecture

```
┌─────────────────────────────────────────┐
│            Next.js App Router           │
│                                         │
│  ┌───────────┐  ┌────────────────────┐  │
│  │  Sidebar  │  │   Page Content     │  │
│  │  Nav +    │  │                    │  │
│  │  Theme    │  │  Dashboard         │  │
│  │  Toggle   │  │  Campaigns         │  │
│  │           │  │  URLs              │  │
│  │           │  │  Jobs              │  │
│  │           │  │  Configuration     │  │
│  └───────────┘  └────────┬───────────┘  │
│                          │              │
└──────────────────────────┼──────────────┘
                           │ REST
                    ┌──────▼──────┐
                    │ Rust Backend │
                    │ :3001/api    │
                    └─────────────┘
```

The admin portal is a client-side application. All state lives in the backend; the portal renders it and dispatches mutations through the REST API. No server-side data fetching, no BFF layer, no session management. The backend is the single source of truth.

## Tech Stack

| Layer | Choice | Version |
|---|---|---|
| Framework | Next.js (App Router) | 16.1.6 |
| Language | TypeScript | 5.x |
| UI Components | shadcn/ui | Latest |
| Styling | Tailwind CSS 4 | Latest |
| Icons | Lucide React | 0.575+ |
| Theming | next-themes | Latest |
| React | React 19 | 19.2.3 |

## Design System

The interface follows a monochromatic palette: black, white, and shades of gray (Zinc scale). No accent colors. The design language prioritizes information density and scanability over decoration.

- **Dark mode**: Zinc-950 background, Zinc-900 cards, white text
- **Light mode**: White background, neutral cards, dark text
- **Typography**: Inter, tight tracking for headings
- **Components**: shadcn/ui defaults with Zinc base color
- **Interactions**: Loading skeletons (not spinners) for data fetches, inline Loader2 spinners for mutations

## Project Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout: Inter font, ThemeProvider, sidebar + main
│   ├── globals.css             # Tailwind + shadcn CSS variables (light/dark)
│   ├── page.tsx                # Dashboard: stat cards, recent campaigns, cost breakdown
│   ├── campaigns/
│   │   └── page.tsx            # Campaign list, create dialog, start/view actions
│   ├── urls/
│   │   └── page.tsx            # URL database: add single/bulk, CSV upload, export, delete
│   ├── jobs/
│   │   └── page.tsx            # Job queue monitor: auto-refresh, cancel
│   └── config/
│       └── page.tsx            # Configuration editor: weights, thresholds, prompt, schema filters
├── components/
│   ├── app-sidebar.tsx         # Navigation sidebar with theme toggle
│   ├── theme-provider.tsx      # next-themes wrapper
│   ├── theme-toggle.tsx        # Sun/moon toggle button
│   └── ui/                     # shadcn/ui primitives (button, card, table, dialog, etc.)
├── lib/
│   ├── api.ts                  # API client: typed fetch wrapper + endpoint functions
│   └── utils.ts                # cn() class merge utility
└── hooks/
    └── use-mobile.ts           # Responsive breakpoint hook
```

## Pages

### Dashboard (`/`)

Four stat cards (URLs processed today, active campaigns, today's cost, approval rate) with data fetched from `/api/stats/dashboard`. Below: recent campaigns list and cost breakdown (weekly, monthly, per-URL).

### Campaigns (`/campaigns`)

Paginated table of all campaigns with status badges, processing counts, and cost per campaign.

**Actions:**
- **New Campaign** — Dialog with name, reference URL, and URL list (paste one per line or comma-separated). Shows detected URL count in real time. Creates campaign and queues URL import job.
- **Start** — Queues campaign for processing (crawl + score).
- **View** — Navigate to campaign detail (results table).

### URLs (`/urls`)

Paginated, searchable table of all crawled URLs with domain, title, HTTP status, schema types, and crawl count.

**Actions:**
- **Add URLs** — Dialog with two tabs:
  - *Single URL*: Input field with Enter-to-submit.
  - *Bulk Import*: Textarea for pasting multiple URLs (newline or comma-separated). Live count of detected URLs.
  - Both show import results: count imported, duplicates skipped.
- **Upload CSV** — File picker that parses CSV/TXT files, extracts URLs (supports quoted values, multi-column CSVs), and bulk imports.
- **Export CSV** — Downloads all URL metadata as a CSV file.
- **Delete** — Per-row deletion with confirmation.
- **Search** — Filter by domain.

### Jobs (`/jobs`)

Real-time job queue monitor. Auto-refreshes every 10 seconds with manual refresh button.

Displays job type, associated campaign, status (with color-coded badges), timestamps (created, started, completed), retry count, and errors.

**Actions:**
- **Cancel** — Cancel pending or running jobs.
- **Refresh** — Manual queue refresh.

### Configuration (`/config`)

Full configuration editor. Loads current values from the backend on mount, saves all changes in a single batch.

**Sections:**
- **Scoring Weights** — Relevancy, Quality, Authority point inputs. Validates sum equals 100 (warns if not).
- **Decision Thresholds** — Approve and reject score boundaries.
- **Crawler Settings** — Concurrency, timeout, stale cache threshold.
- **AI Settings** — Model identifier, batch size.
- **Schema Auto-Reject** — Comma-separated list of schema.org types to filter before AI scoring.
- **AI Scoring Prompt** — Multiline editor for the Claude prompt template with variable placeholders.

Changes take effect immediately on the backend after save. Success confirmation displayed inline.

## Setup

### Prerequisites

- Node.js 20+
- The Rust backend running on port 3001

### Install

```bash
npm install
```

### Configure

```bash
cp .env.local.example .env.local
# Edit: NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### Development

```bash
npm run dev
# Opens on http://localhost:3000
```

### Production Build

```bash
npm run build
npm start
```

## API Client

All backend communication goes through `src/lib/api.ts`. The `apiFetch<T>()` wrapper handles JSON serialization, content-type headers, and error propagation. Endpoint-specific functions are exported for use across pages:

```typescript
import { getCampaigns, createCampaign, startCampaign } from "@/lib/api";

const campaigns = await getCampaigns(page);
await createCampaign({ name: "Q1 List", urls: [...] });
await startCampaign(campaignId);
```

To point at a different backend, set `NEXT_PUBLIC_API_URL` in your environment.

## Conventions

- **No hardcoded colors outside the Zinc palette.** All color semantics come from shadcn CSS variables.
- **Loading states use Skeletons** for initial data loads and **Loader2 spinners** for user-initiated mutations.
- **Destructive actions require confirmation** (`confirm()` dialog before delete).
- **Pagination is server-side.** The frontend passes `page` and `per_page` to the API.
- **Forms validate client-side** (empty checks, weight sums) but the backend is the authority.

## License

Proprietary. All rights reserved.
