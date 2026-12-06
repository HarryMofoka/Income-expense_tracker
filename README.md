# BudgetCheck — Income & Expense Tracker

An accessible, zero-dependency personal finance tracker formatted in South African Rand (`ZAR` / `R`) with categories, date filtering, spending analytics, CSV export, and per-user offline workspaces.

**Live Preview:** https://budgetcheck.netlify.app

---

## Features

- **XSS-Safe DOM & Integer-Cent Math:** Built strictly with `textContent` and `addEventListener` (zero `innerHTML`) and exact integer-cent calculations to avoid floating-point drift.
- **Full Transaction Management:** Add, edit, and delete transactions with explicit **Income / Expense** types, 10 categories, decimal amounts (`step="0.01"`), and dates.
- **Search, Filters & Visual Breakdown:** Filter by keyword, type, category, and date range, with a live **Expense Breakdown by Category** chart.
- **CSV Export & Sample Data:** Export your filtered or full ledger to RFC-4180 CSV, or load sample transactions in one click.
- **Per-User Offline Workspaces:** Register, sign in, or switch between Guest and user accounts with isolated `localStorage` persistence.

---

## Running Locally & Testing

```bash
# Serve locally (ES modules require HTTP)
npm run serve

# Run syntax check and unit tests
npm run lint
npm test
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for architecture details and [.env.example](.env.example) for optional API sync configuration.

---

## License

Licensed under the [MIT License](LICENSE).
