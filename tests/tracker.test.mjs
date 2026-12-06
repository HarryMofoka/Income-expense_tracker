import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { AuthService } from "../src/auth.js";
import {
  TransactionStore,
  calculateSummary,
  exportTransactionsCSV,
  filterTransactions,
  formatCurrency,
  getCategoryBreakdown,
} from "../src/store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("add, edit, delete, decimal cents accuracy, and validation", () => {
  const storage = createMemoryStorage();
  const store = new TransactionStore(storage, "guest");

  const t1 = store.addTransaction({ description: "Salary", amount: 1000.5, type: "income", category: "Salary", date: "2026-05-01" });
  const t2 = store.addTransaction({ description: "Coffee", amount: 45.25, type: "expense", category: "Food", date: "2026-05-02" });
  assert.equal(t2.amount, -45.25);

  assert.throws(() => store.addTransaction({ description: "Zero", amount: 0 }), /non-zero/i);
  assert.throws(() => store.addTransaction({ description: "   ", amount: 10 }), /description/i);

  store.updateTransaction(t2.id, { description: "Specialty Coffee", amount: 50.25, type: "expense" });
  const summary = calculateSummary(store.transactions);
  assert.equal(summary.income, 1000.5);
  assert.equal(summary.expenses, -50.25);
  assert.equal(summary.balance, 950.25);

  assert.match(formatCurrency(1234.5), /R/);
  assert.equal(store.removeTransaction(t1.id), true);
  assert.equal(store.transactions.length, 1);
});

test("corrupt localStorage recovers safely and filters/charts/CSV work", () => {
  const storage = createMemoryStorage({ budgetcheck_transactions_v2_guest: "{corrupt" });
  const store = new TransactionStore(storage, "guest");
  assert.deepEqual(store.transactions, []);

  store.seedDemoData();
  const foodOnly = filterTransactions(store.transactions, { category: "Food", type: "expense" });
  assert.equal(foodOnly.length, 1);

  const breakdown = getCategoryBreakdown(store.transactions);
  assert.equal(breakdown[0].category, "Housing");

  const csv = exportTransactionsCSV(store.transactions);
  assert.match(csv, /^Date,Type,Category,Description,Amount \(ZAR\)/);
  assert.match(csv, /Monthly Salary/);
});

test("per-user auth isolation works across accounts", () => {
  const storage = createMemoryStorage();
  const auth = new AuthService(storage);
  const alice = auth.register("Alice", "alice@example.com");
  const bob = auth.register("Bob", "bob@example.com");

  const store = new TransactionStore(storage, alice.id);
  store.addTransaction({ description: "Alice Bonus", amount: 500, type: "income" });
  assert.equal(store.transactions.length, 1);

  store.setUser(bob.id);
  assert.equal(store.transactions.length, 0);
});

test("HTML & CSS hygiene: no XSS innerHTML, no Decription typo, valid .transaction.expense", () => {
  const html = fs.readFileSync(path.join(repoRoot, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(repoRoot, "styles.css"), "utf8");
  const js = fs.readFileSync(path.join(repoRoot, "src/app.js"), "utf8");

  assert.equal(html.includes("Decription"), false);
  assert.equal(js.includes("innerHTML"), false);
  assert.ok(css.includes(".transaction.expense"));
});
