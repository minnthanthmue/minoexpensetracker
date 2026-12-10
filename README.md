# mino.

<p align="center">
  <img src="public/mino-logo.png" width="88" alt="mino logo" />
</p>

<h3 align="center">Less clutter. More clarity.</h3>

<p align="center">
  A personal expense tracker for keeping everyday money organized.
  <br />
  Built as an independent student project.
</p>

<p align="center">
  <a href="https://minoexpensetracker.vercel.app"><strong>Explore Mino ↗</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=20232A" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Supabase-Backend-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
</p>

---

## About

**mino** is a personal expense tracker designed to make everyday money management feel clear and approachable. It brings transactions, budgets, spending insights, and debt tracking into one mobile-first experience.

The goal is simple: make it easy to record money activity, understand spending patterns, and keep personal financial information organized without an overcrowded interface.

## Features

| Area | What you can do |
|---|---|
| **Home** | See your balance, income and expenses for the month, budget progress, and recent activity. |
| **History** | Search transactions and filter by month or transaction type. Edit, duplicate, and remove records. |
| **Insights** | Review cash-flow trends, spending by category, monthly comparisons, and savings summaries. |
| **Debts** | Keep track of debts and record repayments. |
| **Settings** | Manage your profile, currency, monthly budget, categories, and account preferences. |
| **Data tools** | Export transactions as CSV, import CSV records, and create or restore a JSON backup. |
| **Account & sync** | Sign in with Supabase and synchronize transaction and debt data with your account. |

### Transaction details

Transactions support:

- Income and expense types
- Categories and optional subcategories
- Date and payment method
- Optional descriptions and notes
- Editing, duplication, deletion, and undo after supported actions

### Supported currencies

JPY, USD, EUR, GBP, MMK, SGD, AUD, and CAD. Amount formatting follows the selected currency's decimal rules.

## Design & experience

Mino uses a soft pink, lavender, and blue color palette with translucent glass-inspired surfaces. The interface is designed mobile-first, with a floating Liquid Glass navigation bar for the five main sections: Home, History, Insights, Debts, and Settings.

The design aims to balance visual character with everyday usability:

- Clear visual hierarchy for balances and transaction amounts
- Consistent cards, spacing, and typography across screens
- Distinct colors for income and expenses
- Helpful empty states and confirmation feedback
- Undo feedback for supported transaction actions
- Keyboard-accessible navigation and visible focus states
- Reduced-motion support for users who prefer less animation
- Layout spacing that accounts for mobile safe areas

## Built with

| Technology | Role |
|---|---|
| React 19 | Application UI and reusable components |
| TypeScript | Typed application logic and data models |
| Vite | Development server and production build |
| Tailwind CSS v4 | Styling and responsive layout |
| Motion | Interface transitions and interaction animations |
| Lucide React | Icons |
| Supabase | Authentication, database, and cloud storage integrations |
| Vite PWA | Installable app experience and cached app assets |

The reusable tab bar lives in `src/components/ui`. The project includes a `components.json` shadcn configuration and uses the `@/` alias for imports from `src/`.

## Project structure

```text
mino/
├── public/                 # App logo, icons, and PWA assets
├── src/
│   ├── components/
│   │   ├── auth/            # Authentication screen
│   │   ├── ui/              # Reusable UI components
│   │   ├── HomeScreen.tsx
│   │   ├── HistoryScreen.tsx
│   │   ├── InsightsScreen.tsx
│   │   ├── DebtsScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   └── TransactionModal.tsx
│   ├── data/                # Default categories and app data
│   ├── hooks/               # Auth and data stores
│   ├── lib/                 # Supabase client and shared utilities
│   ├── services/            # Transaction data services
│   ├── types/               # TypeScript types
│   ├── utils/               # Formatting, calculations, and storage
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── components.json
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Run locally

### Requirements

- Node.js and npm
- A Supabase project for authentication and cloud-backed features

### 1. Clone the repository

```bash
git clone https://github.com/minnthanthmue/minoexpensetracker.git
cd minoexpensetracker
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and add your Supabase project values:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

Configure the database tables, Row Level Security policies, authentication settings, and storage permissions required by your Supabase project. Use only a public anon/publishable key in the frontend. **Never expose a Supabase service-role key or commit `.env.local`.**

### 4. Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite (the configured development port is `3000`).

### 5. Check and build the app

```bash
npm run lint
npm run build
```

`npm run lint` runs the TypeScript compiler in no-emit mode. To preview a production build locally:

```bash
npm run preview
```

## Data & privacy

Mino uses Supabase Auth for account access. Transaction records are cached in browser storage and synchronized with Supabase when cloud access is available. Debt and repayment records are stored in Supabase. Categories, subcategories, currency preferences, monthly budget settings, and budget history are maintained in user-scoped browser storage.

The Settings screen provides CSV export/import and a JSON backup/restore workflow. Keep a backup before clearing browser data or moving to another device. Access to cloud records depends on correctly configured Row Level Security policies in Supabase.

## Development notes

Mino is an ongoing learning project. Its interface and features continue to evolve through implementation, testing, and usability improvements. The focus is on keeping the app practical, readable, and comfortable to use while exploring frontend development, data persistence, and product design.

---

<p align="center">
  <img src="public/mino-logo.png" width="56" alt="mino logo" />
</p>

<h3 align="center">mino.</h3>

<p align="center">
  Less clutter. More clarity.
  <br /><br />
  <a href="https://minoexpensetracker.vercel.app"><strong>Visit the live app ↗</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/minnthanthmue/minoexpensetracker">View the source ↗</a>
</p>
