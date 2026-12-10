mino.

<p align="center">
  <img src="public/mino-logo.png" width="100" alt="mino logo" />
</p>
<h3 align="center">Less clutter. More clarity.</h3>
<p align="center">
  A personal finance tracker designed to make everyday money management simpler.
  <br />
  Designed and developed as an independent student project.
</p>
<p align="center">
  <a href="https://minoexpensetracker.vercel.app"><strong>✦ EXPLORE MINO LIVE ↗</strong></a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=20232A" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white" />
  <img src="https://img.shields.io/badge/Progress-Active_Development-E8BFD0?style=flat-square" />
</p>

⸻

01 — The Concept

Your money, your clarity.

Managing personal finances doesn’t have to be complicated.

I started developing mino with a simple idea: create a personal finance tracker that makes it easier to understand where money goes, organize everyday spending, and stay aware of financial habits.

Many finance applications come with complicated interfaces and features that aren’t always necessary for everyday use. I wanted to approach this differently.

mino focuses on the essentials: recording transactions, organizing expenses, monitoring budgets, tracking debts, and understanding financial activity.

It’s an ongoing personal project where I’m bringing together my interests in frontend development, interface design, database management, and practical problem-solving.

02 — Features

Everything important, thoughtfully organized.

Feature	Description
Home Dashboard	View your current balance, monthly income, expenses, budget progress, and recent transactions.
Transaction Management	Record, edit, delete, and duplicate income and expenses with categories, subcategories, payment methods, and notes.
Transaction History	Search, filter, and organize previous financial transactions.
Financial Insights	Explore spending trends, category breakdowns, income and expense comparisons, and savings information.
Debt Management	Track outstanding debts, interest rates, minimum payments, due dates, and repayments.
Budget Tracking	Set monthly budgets and review historical budget and spending activity.
Personal Settings	Customize currencies, categories, subcategories, and account preferences.
Data Management	Import and export CSV records and create or restore JSON backups.
Cloud Synchronization	Use Supabase authentication and cloud-backed financial data storage.
PWA Support	Install Mino on supported devices and access its offline application shell.

A closer look at the experience

01. Home — Your financial overview

The dashboard brings important financial information together in one place.

* Current financial balance
* Monthly income and expenses
* Budget progress
* Recent transactions
* Quick access to adding transactions

02. Transactions — Every detail matters

Recording financial activity should be quick and straightforward.

* Income and expense selection
* Custom categories and subcategories
* Transaction dates
* Payment methods
* Optional descriptions and notes
* Editing, deleting, and duplicating transactions

03. History — Your financial activity

Keep previous transactions organized and accessible.

* Organized transaction history
* Search and filtering
* Date and category filters
* Income and expense filters
* Transaction management

04. Insights — Understand your finances

Numbers become more useful when they’re easy to understand.

* Daily and monthly spending trends
* Category and subcategory breakdowns
* Income and expense comparisons
* Monthly financial summaries
* Net savings and savings rate
* Budget history and comparisons

05. Debts — Stay aware of what you owe

Managing debt is another important part of personal finance.

* Track different types of debt
* Record original and outstanding balances
* Monitor interest rates
* Set minimum payments and due dates
* Record repayments
* Review repayment progress

06. Settings — Make it personal

Everyone manages money differently.

* Currency preferences
* Monthly budget configuration
* Dark mode preferences
* Custom income and expense categories
* Subcategory management
* Account and security settings
* CSV import and export
* JSON backup and restoration

⸻

03 — Design Philosophy

A softer approach to personal finance.

I wanted Mino to feel different from a traditional financial dashboard.

The interface uses a soft pastel palette, translucent surfaces, and a glass-inspired visual style. The intention is to create an experience that feels calm and modern without sacrificing readability or usability.

The visual language

Design Element	Direction
Primary palette	Soft pink and powder blue
Supporting colors	Pale lavender and warm white
UI style	Glassmorphism
Navigation	Floating Liquid Glass navigation
Typography	Clean and readable
Iconography	Lucide React
Layout	Mobile-first
Motion	Subtle transitions and animations
Theme	Light and dark mode

What guides my design decisions

* Simplicity: Keep the interface focused on useful information.
* Consistency: Maintain a recognizable visual style across every section.
* Readability: Make financial information easy to scan and understand.
* Usability: Keep important actions accessible.
* Responsiveness: Create a comfortable experience across different screen sizes.
* Accessibility: Consider interaction feedback and reduced-motion preferences.

I believe a good interface isn’t just about looking attractive. It should also make everyday tasks feel easier.

⸻

04 — Technology Stack

The technology behind Mino.

Mino is built using a modern web development stack, combining frontend technologies with cloud infrastructure and database services.

Technology	Purpose
React 19	Building reusable application interfaces and components
TypeScript	Type safety and structured application data
Vite	Development server and production builds
Tailwind CSS 4	Styling and responsive layouts
Supabase	Authentication, PostgreSQL database, and cloud data storage
Motion	Interface transitions and animations
Lucide React	Consistent interface icons
Vite PWA	Progressive Web App functionality
Node.js & npm	Development environment and package management

Application architecture

Mino uses React for the frontend, custom React hooks for application state and data management, and Supabase for authentication and cloud persistence.

The application also uses browser storage for local caching and offline-related functionality.

Core architecture

* Component-based frontend architecture.
* Reusable React hooks for transactions and debt management.
* TypeScript interfaces for financial data.
* Supabase authentication for user accounts.
* PostgreSQL-backed financial records.
* Row Level Security (RLS) for user-specific database access.
* Progressive Web App support.

Project structure

mino/
│
├── public/
│   ├── apple-touch-icon.png
│   ├── pwa-192.png
│   ├── pwa-512.png
│   ├── pwa-maskable-512x512.png
│   └── mino-logo.png
│
├── src/
│   │
│   ├── components/
│   │   ├── auth/
│   │   │   └── AuthScreen.tsx
│   │   │
│   │   ├── HomeScreen.tsx
│   │   ├── HistoryScreen.tsx
│   │   ├── InsightsScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   ├── DebtsScreen.tsx
│   │   ├── DebtCard.tsx
│   │   ├── DebtModal.tsx
│   │   ├── TransactionModal.tsx
│   │   ├── TransactionRow.tsx
│   │   ├── CategoryIcon.tsx
│   │   ├── OfflineIndicator.tsx
│   │   └── PWAInstallButton.tsx
│   │
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useMinoStore.ts
│   │   ├── useDebtStore.ts
│   │   ├── useOnlineStatus.ts
│   │   └── usePWAInstall.ts
│   │
│   ├── lib/
│   │   └── supabase.ts
│   │
│   ├── services/
│   │   └── transactionService.ts
│   │
│   ├── types/
│   │   ├── mino.ts
│   │   └── debt.ts
│   │
│   ├── utils/
│   │   ├── storage.ts
│   │   ├── format.ts
│   │   └── debtCalculator.ts
│   │
│   ├── data/
│   │   └── defaults.ts
│   │
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts

⸻

05 — Data & Privacy

Your financial information matters.

Mino uses Supabase to provide authentication and cloud-backed financial data storage.

The application associates financial records with authenticated user accounts to help keep each user’s information separate.

Data management includes:

* User authentication through Supabase.
* Cloud-backed transaction storage.
* User-specific transaction records.
* Debt and repayment management.
* Local browser storage for application data and caching.
* CSV transaction import and export.
* JSON backup and restoration.
* Row Level Security policies for supported database tables.

A note about offline usage

Mino includes Progressive Web App functionality and an offline application shell.

However, offline access to the application does not mean every cloud operation is available without an internet connection. Cloud synchronization and account operations require connectivity.

Backup recommendation: Regularly export your financial records and keep a separate backup.

⸻

06 — My Development Journey

Learning by building something useful.

As a university student studying Digital Business & Innovation, I wanted to work on a project that connects what I learn in class with practical development.

Mino has given me an opportunity to explore more than just writing code. I’ve been learning how different parts of an application work together, from the interface and user interactions to authentication, databases, and data management.

Some of the areas I’ve been developing my skills in include:

* Building reusable components with React.
* Using TypeScript to structure application data.
* Managing application state and financial transactions.
* Implementing authentication with Supabase.
* Working with PostgreSQL and database relationships.
* Understanding Row Level Security.
* Designing interfaces with usability in mind.
* Creating financial charts and visual summaries.
* Managing debt and repayment data.
* Improving responsive layouts for mobile devices.
* Exploring Progressive Web App functionality.
* Refining UI/UX through testing and iteration.

One important lesson I’ve learned is that a working feature doesn’t automatically make a good user experience. The details — layout, feedback, accessibility, data consistency, and reliability — matter just as much.

Mino is an ongoing personal project, and I see it as a practical way to keep improving my development and problem-solving skills.

⸻

07 — Getting Started

Run Mino locally.

Requirements

* Node.js
* npm
* Git
* A Supabase project

1. Clone the repository

git clone https://github.com/minnthanthmue/minoexpensetracker.git

2. Navigate into the project

cd minoexpensetracker

3. Install dependencies

npm install

4. Configure environment variables

Create a .env.local file in the project root.

Add your Supabase project credentials:

VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

Replace the example values with your own Supabase project credentials.

Never commit your .env.local file or expose your Supabase service-role key.

5. Configure your Supabase database

Set up the required database tables, relationships, authentication settings, and Row Level Security policies.

Mino uses Supabase for:

* User authentication.
* Transaction records.
* Debt records.
* Debt repayment records.

The debt repayment functionality also uses a database RPC function named record_debt_payment.

6. Start the development server

npm run dev

Open the local development URL displayed in your terminal.

7. Create a production build

npm run build

8. Preview the production build

npm run preview

Additional command

npm run lint

Runs TypeScript type checking without generating build files.

⸻

08 — What’s Next?

Still learning. Still improving.

I want to continue developing Mino while keeping the original idea intact: a useful personal finance application that doesn’t feel unnecessarily complicated.

My ongoing priorities include:

* Improving the overall user experience.
* Refining financial charts and summaries.
* Improving debt tracking and repayment insights.
* Maintaining consistent responsive layouts.
* Strengthening data synchronization and reliability.
* Improving application performance.
* Continuing to polish the visual design.
* Expanding accessibility and usability.

Mino is continuously evolving as I learn, experiment, and discover better ways to build software.

⸻

<p align="center">
  <img src="public/mino-logo.png" width="64" alt="mino logo" />
</p>
<h2 align="center">mino.</h2>
<p align="center">
  Your money. Your clarity.
  <br /><br />
  <a href="https://minoexpensetracker.vercel.app"><strong>VISIT LIVE DEMO ↗</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/minnthanthmue/minoexpensetracker">VIEW SOURCE CODE ↗</a>
</p>
<p align="center">
  <sub>Designed and developed with curiosity, creativity, and a lot of learning.</sub>
</p>