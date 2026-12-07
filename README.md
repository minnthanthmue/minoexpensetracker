# mino — Personal Finance Tracker

**Simple finance. Clear insights. Better awareness.**

mino is a modern, minimal personal finance application designed to help users track income, manage expenses, monitor monthly budgets, and understand their financial habits.

Built with a soft pastel aesthetic and glassmorphism-inspired interface, mino makes everyday money management simple, intuitive, and visually enjoyable.

---

## ✨ Features

### 1. Home Dashboard
- View total account balance.
- Track monthly income and expenses.
- Monitor monthly budget progress.
- View remaining budget.
- Access recent transactions.
- Quickly add new transactions.

### 2. Transaction Management
- Add, edit, and delete transactions.
- Track income and expenses separately.
- Organize transactions by category and subcategory.
- Add optional transaction notes.
- Track payment methods.
- Search and filter transaction history.
- Duplicate existing transactions.
- Save frequently used transaction templates.

### 3. Categories & Subcategories
- Organize expenses into predefined categories.
- Create custom categories and subcategories.
- Customize category icons.
- Manage income categories separately.
- Add detailed transaction classifications.

**Default expense categories:**
- Food
- Transport
- Shopping
- Housing
- Bills
- Entertainment
- Health
- Education
- Other

### 4. Budget Management
- Set monthly spending budgets.
- Track spending against budget limits.
- Calculate remaining budget automatically.
- Monitor overspending.
- Review historical monthly budgets.
- Compare spending between months.

### 5. Financial Insights
Understand your financial habits through visual analytics.

- Monthly income and expense summaries.
- Net savings calculations.
- Savings rate.
- Daily and monthly financial trends.
- Expense breakdown by category.
- Subcategory spending analysis.
- Individual category trends.
- Income consistency over time.
- Previous-period comparisons.
- Data-driven spending observations.

**Insight periods:**
- 1 Month
- 3 Months
- 6 Months
- 1 Year

### 6. Payment Methods
Organize transactions by payment method.

Default payment methods:
- Cash
- Bank
- Credit Card
- Suica
- PayPay
- Other

Custom payment methods can also be managed.

### 7. Data Management
- Local data persistence.
- CSV transaction export.
- Full data backup.
- Backup restoration.
- Data validation during import.
- Protection against accidental data loss.

---

## 🎨 Design System

mino uses a premium, minimal visual language inspired by modern iOS interfaces.

### Color Palette

| Color | Hex |
|---|---|
| Soft Pink | `#FCE8F0` |
| Powder Blue | `#E5F0FC` |
| Pale Lavender | `#EEE9FA` |
| Warm White | `#FFFAF8` |
| Dark Text | `#29252B` |
| Secondary Text | `#89838D` |
| Muted Pink | `#EABFD0` |
| Muted Blue | `#BBD3F0` |
| Lavender Accent | `#C9B9E8` |

### Design Principles
- Glassmorphism and frosted glass surfaces.
- Soft pastel gradients.
- Minimal and consistent iconography.
- Refined typography and visual hierarchy.
- Rounded components and subtle shadows.
- Smooth transitions and interactions.
- Mobile-first responsive layouts.
- Floating Liquid Glass navigation.

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Lucide React | Icons |
| Recharts | Data visualization |
| IndexedDB / Local Storage | Local data persistence |
| PWA | Installable application experience |

*The actual implementation may vary depending on the project's current dependencies and architecture.*

---

## 📱 Application Structure

mino is organized into four main sections:

| Section | Description |
|---|---|
| Home | Financial overview and recent transactions |
| History | Transaction management and filtering |
| Insights | Financial trends and spending analysis |
| Settings | Preferences, categories and data management |

---

## 🚀 Getting Started

### Prerequisites
- Node.js
- npm
- A modern web browser

### Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate into the project:

```bash
cd mino
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal.

### Production Build

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

---

## 💾 Data & Privacy

mino is designed around local-first financial data management.

- Personal transactions are stored locally by default.
- No account registration is required for the local-first version.
- No external financial account connection is required.
- Users can export and back up their financial records.
- Imported backup data should be validated before restoration.

Always maintain a separate backup of important financial records.

---

## 🗺️ Development Priorities

Future development focuses on:

- Improving transaction-entry efficiency.
- Refining financial insights and trend analysis.
- Improving data reliability and backup functionality.
- Enhancing mobile usability.
- Maintaining a consistent design system.
- Optimizing performance and responsiveness.

The goal is to keep mino simple while continuously improving its reliability and user experience.

---

## 📄 License

All rights reserved unless a separate license is provided.

---

**mino**

*Simple finance. Clear insights. Better awareness.*
