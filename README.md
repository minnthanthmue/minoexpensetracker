# mino.

<p align="center">
  <img src="public/mino-logo.png" width="100" alt="mino logo" />
</p>

<h3 align="center">Less clutter. More clarity.</h3>

<p align="center">
  A personal expense tracker built to make everyday money management simpler.
  <br />
  Designed and developed as an independent student project.
</pn>

<p align="center">
  <a href="https://minoexpensetracker.vercel.app"><strong>✦ EXPLORE MINO LIVE ↗</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=20232A" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Progress-Active%20Development-E8BFD0?style=flat-square" />
</p>

---

## 01 — The Concept

### Your money, your clarity.

Managing personal finances doesn't have to be complicated.

I started developing **mino** with a simple idea: create a personal expense tracker that makes it easier to understand where money goes, keep everyday spending organized, and stay aware of monthly finances.

Many finance applications come with complicated interfaces and features that aren't always necessary for everyday use. I wanted to approach this differently.

mino focuses on the essentials: recording transactions, organizing expenses, monitoring budgets, and understanding spending habits.

It's a project where I'm bringing together my interests in frontend development, interface design, and practical problem-solving.

## 02 — What Can You Do With mino?

### The essentials, thoughtfully organized.

| Feature | Description |
|---|---|
| **Home Dashboard** | View your balance, monthly income, expenses, budget progress, and recent transactions. |
| **Transaction Management** | Record income and expenses with categories, subcategories, payment methods, dates, and notes. |
| **Transaction History** | Search, filter, review, edit, delete, and duplicate previous transactions. |
| **Financial Insights** | Explore spending trends, category breakdowns, monthly comparisons, and savings information. |
| **Personal Settings** | Manage your profile, currency, budget, categories, and payment methods. |
| **Data Management** | Export transaction records and create or restore data backups. |
| **Account & Sync** | Sign in securely and synchronize transactions and debt records through Supabase. |

### A little more about the experience

**01. Home — Your financial overview**

The home dashboard brings important financial information together in one place.

- Current balance
- Monthly income and expenses
- Budget progress
- Recent transactions
- Quick access to adding a transaction

**02. Transactions — Every detail matters**

Recording a transaction should be quick and straightforward.

- Income and expense selection
- Categories and optional subcategories
- Transaction dates
- Payment methods
- Optional notes
- Editing, deleting, and duplicating transactions

**03. History — Keep track of everything**

The history section helps make previous financial activity easier to understand.

- Organized transaction history
- Search and filtering
- Date and category filters
- Income and expense filters
- Transaction management

**04. Insights — Understand your spending**

Numbers become more useful when they are easy to understand.

- Daily and monthly trends
- Category and subcategory breakdowns
- Income and expense comparisons
- Monthly financial summaries
- Net savings and savings rate

**05. Settings — Make it personal**

Everyone manages money differently, so mino includes customization options.

- Profile and account settings
- Currency preferences
- Monthly budget
- Opening balance
- Custom categories and subcategories
- Payment method management
- Data export and backup

---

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
git clone https://github.com/minnthanthmue/minoexpensetracker.git
```

**2. Navigate into the project**

```bash
cd minoexpensetracker
```

**3. Install dependencies**

```bash
npm install
```

**4. Start the development server**

```bash
npm run dev
```

**5. Create a production build**

```bash
npm run build
```

---

## 08 — What's Next?

### Still learning. Still improving.

I want to continue developing mino while keeping the original idea intact: a useful expense tracker that doesn't feel unnecessarily complicated.

My ongoing priorities are:

- Improving the overall user experience.
- Refining financial charts and summaries.
- Maintaining consistent responsive layouts.
- Improving application performance and reliability.
- Continuing to polish the visual design.

---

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
