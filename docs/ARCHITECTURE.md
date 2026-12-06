# Architecture Overview — BudgetCheck

## Layout
- `index.html` — Semantic app shell with balance summary, category chart, filters, transaction form, and account modal.
- `styles.css` — Responsive WCAG AA-compliant design system with `:focus-visible`, `:focus-within`, and `prefers-reduced-motion`.
- `src/store.js` — Pure `TransactionStore`, `calculateSummary` (integer cents), `formatCurrency` (`en-ZA` ZAR), `filterTransactions`, `getCategoryBreakdown`, and `exportTransactionsCSV`.
- `src/auth.js` — Offline `AuthService` isolating per-user transaction storage keys.
- `src/app.js` — DOM controller wired with `textContent` and event listeners (zero `innerHTML`).
- `tests/tracker.test.mjs` — Node.js `node:test` suite verifying arithmetic, validation, corruption recovery, auth isolation, and HTML/CSS hygiene.
