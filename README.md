<p align="center">
  <img src="docs/assets/banner.svg" alt="Income-expense_tracker Banner" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-18181b?style=for-the-badge" alt="HTML5" /> <img src="https://img.shields.io/badge/CSS3-18181b?style=for-the-badge" alt="CSS3" /> <img src="https://img.shields.io/badge/JavaScript-18181b?style=for-the-badge" alt="JavaScript" /> <img src="https://img.shields.io/badge/localStorage-18181b?style=for-the-badge" alt="localStorage" /> <img src="https://img.shields.io/badge/CI_Tested-18181b?style=for-the-badge" alt="CI Tested" />
  <img src="https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge" alt="MIT License" />
</p>

---

## Overview

Income & Expense Tracker is an offline-first personal finance web app for recording income streams, categorizing expenses, monitoring net balance in real time, and exporting financial summaries.

For deeper system design notes, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Architecture

```mermaid
flowchart LR
    User["User / Browser"] --> UI["Application UI & Views"]
    UI --> State["Client State / Offline Fallback Store"]
    UI --> API["API Routes / Domain Services"]
    API --> Data["Persistent DB or Local Storage"]
    CI["GitHub Actions CI"] --> Tests["Lint · Typecheck · Automated Tests · Build"]
```

---

## Key Features

- Instant balance, total income, and total expense calculation persisted locally in `localStorage`.
- Transaction filtering, deletion, and automated regression test coverage with CI.

---

## Getting Started

```bash
git clone https://github.com/HarryMofoka/Income-expense_tracker.git
cd Income-expense_tracker
npm install
npm run dev
```

## Available Scripts

| Script | Command |
| --- | --- |
| `npm run lint` | `node --check src/store.js && node --check src/auth.js && node --check src/app.js && node --check tests/tracker.test.mjs` |
| `npm run test` | `node --test tests/tracker.test.mjs` |
| `npm run serve` | `npx --yes serve .` |

---

## Security & Privacy Review

- **Secret Hygiene**: Verified via repository-wide secret scanning — zero API keys, private keys, or live credentials committed.
- **Configuration Safety**: Sensitive runtime variables belong in local `.env` files (ignored by `.gitignore`; see `.env.example` where applicable).
- **CI Verification**: Automated tests and build checks run via `.github/workflows/ci.yml`.

---

## Possible Features to Add & Recommended Fixes

### Possible Features to Add
- **Monthly Category Charts**: Visual donut and trend charts comparing monthly spending against budget caps.
- **Recurring Transactions**: Auto-schedule monthly rent, salary, and subscription entries.
- **Multi-Currency Support (ZAR / USD / EUR)**: Format ledger amounts with user-selectable locale and currency.

### Recommended Fixes & Hardening
- Add CSV/JSON import & export with schema validation so users can back up or migrate their ledger.
- Add inline editing for existing transactions without needing to delete and re-enter.

---

## License

MIT License — see [LICENSE](LICENSE) for details.
