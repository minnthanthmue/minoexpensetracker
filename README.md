# mino.

<p align="center">
  <img src="public/mino-logo.png" width="80" alt="Mino logo" />
</p>

<h3 align="center">Less clutter. More clarity.</h3>

<p align="center">
  A minimal personal expense tracker for managing everyday finances.
</p>

<p align="center">
  <a href="https://minoexpensetracker.vercel.app">Live Demo</a>
  ·
  <a href="https://github.com/minnthanthmue/minoexpensetracker">Repository</a>
</p>

---

## Overview

Mino is a mobile-first personal expense tracker designed to make everyday money management simple and organized.

It helps users record transactions, manage budgets, track spending habits, and understand their financial activity through a clean and intuitive interface.

Built with simplicity in mind, Mino focuses on essential financial tools without unnecessary complexity.

## Features

- **Dashboard** — View your financial overview at a glance.
- **Transactions** — Record, edit, and manage income and expenses.
- **Categories** — Organize transactions with categories and subcategories.
- **History** — Browse and review past transactions.
- **Insights** — Understand spending patterns and financial trends.
- **Budgets** — Set spending limits and monitor budgets.
- **Recurring Transactions** — Manage regular financial entries.
- **Payment Methods** — Organize transactions by payment method.
- **Offline Support** — Access the app through Progressive Web App capabilities.
- **Cloud Sync** — Synchronize financial data using Supabase.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | UI development |
| TypeScript | Type safety |
| Vite | Build tooling |
| Tailwind CSS | Styling |
| Motion | UI animations |
| Lucide React | Icons |
| Supabase | Authentication and database |
| PWA | Installation and offline support |

## Getting Started

### Prerequisites

- Node.js
- npm
- Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/minnthanthmue/minoexpensetracker.git
```

### 2. Navigate to the project

```bash
cd minoexpensetracker
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env.local` file in the root directory:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. Start the development server

```bash
npm run dev
```

### 6. Build for production

```bash
npm run build
```

## Project Structure

```text
minoexpensetracker/
├── public/
│   ├── mino-logo.png
│   ├── apple-touch-icon.png
│   ├── pwa-192x192.png
│   └── pwa-512x512.png
├── src/
│   ├── components/
│   ├── data/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   └── index.css
├── index.html
├── package.json
└── vite.config.ts
```

## Deployment

Mino is deployed with Vercel.

**Live Application:** https://minoexpensetracker.vercel.app

## Project Information

Mino is an independent project developed to explore modern frontend development, user experience design, and personal finance management.

## License

All rights reserved. No open-source license has been specified.

---

<p align="center">
  <strong>mino.</strong>
  <br />
  Less clutter. More clarity.
</p>
