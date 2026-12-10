mino.

<p align="center">
  <img src="public/mino-logo.png" width="90" alt="mino logo" />
</p>
<h3 align="center">Less clutter. More clarity.</h3>
<p align="center">
  A personal finance tracker designed to make everyday money management simpler.
  <br />
  An independent student project focused on thoughtful design and practical functionality.
</p>
<p align="center">
  <a href="https://minoexpensetracker.vercel.app"><strong>✦ EXPLORE MINO ↗</strong></a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=20232A" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white" />
  <img src="https://img.shields.io/badge/Status-Active%20Development-E8BFD0?style=flat-square" />
</p>

⸻

About

mino is a personal finance application built to make managing everyday money easier.

It brings income, expenses, budgets, debts, and financial insights together in one place, helping users keep track of their finances without an unnecessarily complicated interface.

The project combines my interests in frontend development, UI/UX design, and practical software development.

Features

Feature	Description
Dashboard	Overview of your balance, income, expenses, and monthly budget.
Transactions	Record and manage income and expenses with categories, payment methods, and notes.
History	Search, filter, edit, and review previous transactions.
Insights	Visualize spending trends, category breakdowns, savings, and monthly comparisons.
Debt Management	Track outstanding balances, repayments, interest rates, and due dates.
Budget Tracking	Manage monthly budgets and review spending progress.
Customization	Personalize currencies, categories, subcategories, and app preferences.
Data Management	Import and export CSV records and create or restore backups.
Cloud Sync	Secure user authentication and cloud-backed financial data using Supabase.

Design

A softer approach to personal finance.

Mino features a calm, modern interface designed around simplicity and usability.

<<<<<<< HEAD
* Soft pink, blue, and lavender color palette.
* Glassmorphism-inspired surfaces.
* Floating Liquid Glass navigation.
* Clean typography and intuitive layouts.
* Light and dark themes.
* Smooth animations and transitions.
* Mobile-first responsive design.
=======
| Feature | Description |
|---|---|
| **Home Dashboard** | View your balance, monthly income, expenses, budget progress, and recent transactions. |
| **Transaction Management** | Record income and expenses with categories, subcategories, payment methods, dates, and notes. |
| **Transaction History** | Search, filter, review, edit, delete, and duplicate previous transactions. |
| **Financial Insights** | Explore spending trends, category breakdowns, monthly comparisons, and savings information. |
| **Personal Settings** | Manage your profile, currency, budget, categories, and payment methods. |
| **Data Management** | Export transaction records and create or restore data backups. |
| **Account & Sync** | Sign in securely and synchronize transactions and debt records through Supabase. |
>>>>>>> 1a50b03 (Improve Mino UI and UX)

The goal is simple: make managing money feel clear, comfortable, and effortless.

Tech Stack

Technology	Purpose
React	User interface
TypeScript	Type safety
Vite	Development and build tooling
Tailwind CSS	Styling
Supabase	Authentication and database
Motion	Animations and transitions
Lucide React	Icons
Vite PWA	Progressive Web App support

Data & Privacy

Mino uses Supabase for authentication and cloud-based financial data storage.

* User-specific financial records.
* Database access protected by Row Level Security.
* Local browser storage and caching.
* CSV import and export.
* JSON backup and restoration.
* PWA support for an installable application experience.

Cloud synchronization requires an internet connection. Regular backups are recommended.

Development

Built while learning.

As a Digital Business & Innovation student, I developed Mino as an opportunity to turn what I learn into a practical software project.

Through this project, I’ve gained experience in:

* React and TypeScript development.
* Component-based application architecture.
* UI/UX design and responsive interfaces.
* Authentication and database integration.
* PostgreSQL and Supabase.
* Financial data management.
* Application performance and usability.

Mino is an ongoing project, and each iteration is an opportunity to improve both the application and my development skills.

Getting Started

Requirements

<<<<<<< HEAD
* Node.js
* npm
* Git
* Supabase project
=======
- Profile and account settings
- Currency preferences
- Monthly budget
- Opening balance
- Custom categories and subcategories
- Payment method management
- Data export and backup
>>>>>>> 1a50b03 (Improve Mino UI and UX)

1. Clone the repository

<<<<<<< HEAD
=======
## 03 — Design Philosophy

### A softer approach to personal finance.

I wanted mino to feel different from a traditional financial dashboard.

The interface uses a soft pastel palette, translucent surfaces, and a glass-inspired visual style. The intention is to create an experience that feels calm and modern without sacrificing readability or usability.

**The visual language**

| Design Element | Direction |
|---|---|
| Primary palette | Soft pink and powder blue |
| Supporting colors | Pale lavender and warm white |
| UI style | Glassmorphism |
| Navigation | Floating Liquid Glass navigation |
| Typography | Clean and readable |
| Iconography | Lucide React |
| Layout | Responsive and mobile-first |
| Motion | Subtle transitions and animations |

**What guided my design decisions**

- **Simplicity:** Keep the interface focused on useful information.
- **Consistency:** Maintain a recognizable visual style across every section.
- **Readability:** Make financial information easy to scan and understand.
- **Usability:** Keep important actions accessible.
- **Responsiveness:** Create a comfortable experience on different screen sizes.

I believe a good interface isn't just about looking attractive. It should also make everyday tasks feel easier.

---

## 04 — Built With

### The technology behind the project.

I used a modern frontend development stack to build mino and practice the technologies I'm learning.

| Technology | How I use it |
|---|---|
| React | Building the application interface and reusable components |
| TypeScript | Writing structured, type-safe code |
| Vite | Development server and production builds |
| Tailwind CSS | Styling and responsive layouts |
| Lucide React | Consistent interface icons |
| Motion | Page transitions and interaction feedback |
| Supabase | Authentication and cloud data persistence |
| Vite PWA | Progressive Web App functionality |

### Project structure

```text
mino/
│
├── public/
│   ├── apple-touch-icon.png
│   ├── pwa-192.png
│   ├── pwa-512.png
│   └── mino-logo.png
│
├── src/
│   ├── components/
│   │   ├── ui/
│   │   │   └── liquid-glass-tab-bar.tsx
│   │   ├── HomeScreen.tsx
│   │   ├── HistoryScreen.tsx
│   │   ├── InsightsScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   └── TransactionModal.tsx
│   │
│   ├── hooks/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── components.json
├── index.html
├── package.json
└── vite.config.ts
```


Reusable UI components live in `src/components/ui`, following the shadcn/ui directory convention. The `@/` import alias points to `src/`, and global design tokens and styles are maintained in `src/index.css`. The project uses Tailwind CSS v4, so the stylesheet is configured directly rather than through a legacy Tailwind config file.

---

## 05 — Getting Started

### Run mino locally.

1. Install the project dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local`.

3. Add your Supabase project URL and publishable/anon key to `.env.local`:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

The app uses Supabase Auth, with transaction and debt records stored in the connected Supabase project. Categories, subcategories, preferences, and budget history are cached in browser storage and are scoped to the signed-in user. Configure the required Supabase tables, policies, and RPC used by the app before using cloud-backed features.

## 06 — Data & Privacy

### Your account, your financial records.

mino uses Supabase for authentication and cloud persistence of transactions and debt records. Access to those records is scoped to the signed-in user and depends on correctly configured Row Level Security policies in the Supabase project.

Some app preferences, categories, subcategories, and budget history are stored in browser local storage. Export a backup before clearing browser data or moving to another device. Never commit `.env.local` or private service-role keys to source control.

---

## 07 — My Development Journey

### Learning by building something useful.

As a university student studying Digital Business & Innovation, I wanted to work on a project that connects what I learn in class with practical development.

mino has given me an opportunity to explore more than just writing code. I've been learning how different parts of an application work together, from the interface and user interactions to data management and responsive design.

Some of the areas I've been developing my skills in include:

- Building reusable components with React.
- Using TypeScript to structure application data.
- Managing application state and transactions.
- Designing interfaces with usability in mind.
- Creating charts and visual financial summaries.
- Improving responsive layouts for mobile devices.
- Exploring Progressive Web App functionality.
- Refining UI/UX through testing and iteration.

One important lesson I've learned is that a working feature doesn't automatically make a good user experience. The details — layout, feedback, accessibility, and consistency — matter just as much.

mino is an ongoing personal project, and I see it as a practical way to keep improving my development skills.

---

## 07 — Getting Started

### Run mino locally.

**Requirements**

- Node.js
- npm
- Git

**1. Clone the repository**

```bash
>>>>>>> 1a50b03 (Improve Mino UI and UX)
git clone https://github.com/minnthanthmue/minoexpensetracker.git
cd minoexpensetracker

2. Install dependencies

npm install

3. Configure environment variables

Create a .env.local file:

VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

4. Start development

npm run dev

5. Build for production

npm run build

Roadmap

Mino is still evolving. Future improvements focus on:

* Better financial insights.
* Improved debt and repayment tracking.
* More refined user experiences.
* Performance and reliability improvements.
* Continued UI/UX refinement.

⸻

<p align="center">
  <img src="public/mino-logo.png" width="55" alt="mino logo" />
</p>
<h2 align="center">mino.</h2>
<p align="center">
  Your money. Your clarity.
  <br /><br />
  <a href="https://minoexpensetracker.vercel.app"><strong>LIVE DEMO ↗</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/minnthanthmue/minoexpensetracker"><strong>GITHUB ↗</strong></a>
</p>
<p align="center">
  <sub>Designed and developed with curiosity, creativity, and continuous learning.</sub>
</p>