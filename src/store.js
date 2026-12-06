/**
 * Pure state and currency formatting module for BudgetCheck (Income/Expense Tracker).
 * Handles schema validation, safe localStorage persistence, and collision-free IDs.
 */

export const STORAGE_PREFIX = "budgetcheck_transactions_v2_";
export const CATEGORIES = [
  "Salary",
  "Freelance",
  "Investments",
  "Housing",
  "Food",
  "Transport",
  "Utilities",
  "Health",
  "Entertainment",
  "Other",
];

/**
 * Generate a collision-free transaction ID.
 */
export function createId(prefix = "tx") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Format numeric amounts consistently in South African Rand (ZAR / R).
 */
export function formatCurrency(amount) {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

/**
 * Safely parse and validate stored transaction records.
 */
export function sanitizeTransactions(raw) {
  if (!Array.isArray(raw)) return [];
  const today = new Date().toISOString().slice(0, 10);
  const valid = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const description = String(item.description ?? "").trim();
    const amount = Number(item.amount);
    if (!description || !Number.isFinite(amount) || amount === 0) continue;
    const type = item.type === "income" || item.type === "expense"
      ? item.type
      : amount > 0
      ? "income"
      : "expense";
    const signedAmount = type === "income" ? Math.abs(amount) : -Math.abs(amount);
    valid.push({
      id: typeof item.id === "string" && item.id.trim() ? item.id : createId("tx"),
      description,
      amount: Math.round(signedAmount * 100) / 100,
      type,
      category: CATEGORIES.includes(item.category) ? item.category : "Other",
      date: typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : today,
    });
  }
  return valid;
}

/**
 * Compute total balance, income, and expenses using integer cents to avoid float drift.
 */
export function calculateSummary(transactions) {
  let incomeCents = 0;
  let expenseCents = 0;

  for (const tx of transactions) {
    const cents = Math.round(tx.amount * 100);
    if (cents > 0) incomeCents += cents;
    else expenseCents += Math.abs(cents);
  }

  return {
    balance: (incomeCents - expenseCents) / 100,
    income: incomeCents / 100,
    expenses: -expenseCents / 100,
    expenseMagnitude: expenseCents / 100,
  };
}

/**
 * Filter transactions by search query, type, category, and optional date range.
 */
export function filterTransactions(transactions, filters = {}) {
  const query = String(filters.query ?? "").trim().toLowerCase();
  const type = filters.type || "all";
  const category = filters.category || "all";
  const fromDate = filters.fromDate || "";
  const toDate = filters.toDate || "";

  return transactions.filter((tx) => {
    if (query && !`${tx.description} ${tx.category}`.toLowerCase().includes(query)) return false;
    if (type !== "all" && tx.type !== type) return false;
    if (category !== "all" && tx.category !== category) return false;
    if (fromDate && tx.date < fromDate) return false;
    if (toDate && tx.date > toDate) return false;
    return true;
  });
}

/**
 * Group expense totals by category for visual breakdown bars.
 */
export function getCategoryBreakdown(transactions) {
  const totals = new Map();
  let totalExpenseCents = 0;

  for (const tx of transactions) {
    if (tx.amount >= 0) continue;
    const cents = Math.round(Math.abs(tx.amount) * 100);
    totalExpenseCents += cents;
    totals.set(tx.category, (totals.get(tx.category) || 0) + cents);
  }

  return [...totals.entries()]
    .map(([category, cents]) => ({
      category,
      amount: cents / 100,
      percent: totalExpenseCents > 0 ? Math.round((cents / totalExpenseCents) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Serialize transactions into RFC-4180 CSV.
 */
export function exportTransactionsCSV(transactions) {
  const esc = (v) => {
    const s = String(v ?? "");
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ["Date", "Type", "Category", "Description", "Amount (ZAR)"].join(",");
  const rows = transactions.map((tx) =>
    [tx.date, tx.type, tx.category, tx.description, tx.amount.toFixed(2)].map(esc).join(",")
  );
  return [header, ...rows].join("\n") + "\n";
}

function getDefaultStorage() {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {
    return null;
  }
  return null;
}

export class TransactionStore {
  constructor(storage = getDefaultStorage(), userId = "guest") {
    this.storage = storage;
    this.userId = userId;
    this.transactions = this._load();
  }

  _storageKey() {
    return `${STORAGE_PREFIX}${this.userId}`;
  }

  _load() {
    if (!this.storage) return [];
    try {
      const raw = this.storage.getItem(this._storageKey());
      if (!raw) return [];
      return sanitizeTransactions(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  _save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(this._storageKey(), JSON.stringify(this.transactions));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  setUser(userId) {
    this.userId = userId || "guest";
    this.transactions = this._load();
    return this.transactions;
  }

  addTransaction({ description, amount, type, category = "Other", date }) {
    const cleanedDesc = String(description ?? "").trim();
    if (!cleanedDesc) {
      throw new Error("Please enter a transaction description.");
    }
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric === 0) {
      throw new Error("Please enter a valid non-zero amount.");
    }

    const resolvedType =
      type === "income" || type === "expense" ? type : numeric > 0 ? "income" : "expense";
    const signed = resolvedType === "income" ? Math.abs(numeric) : -Math.abs(numeric);
    const rounded = Math.round(signed * 100) / 100;
    const txDate =
      typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? date
        : new Date().toISOString().slice(0, 10);

    const tx = {
      id: createId("tx"),
      description: cleanedDesc,
      amount: rounded,
      type: resolvedType,
      category: CATEGORIES.includes(category) ? category : "Other",
      date: txDate,
    };

    this.transactions.push(tx);
    this._save();
    return tx;
  }

  updateTransaction(id, updates) {
    const tx = this.transactions.find((t) => t.id === id);
    if (!tx) return null;

    const cleanedDesc =
      updates.description !== undefined ? String(updates.description).trim() : tx.description;
    if (!cleanedDesc) throw new Error("Please enter a transaction description.");

    const rawAmount = updates.amount !== undefined ? Number(updates.amount) : tx.amount;
    if (!Number.isFinite(rawAmount) || rawAmount === 0) {
      throw new Error("Please enter a valid non-zero amount.");
    }

    const resolvedType =
      updates.type === "income" || updates.type === "expense"
        ? updates.type
        : rawAmount > 0
        ? "income"
        : "expense";
    const signed = resolvedType === "income" ? Math.abs(rawAmount) : -Math.abs(rawAmount);

    tx.description = cleanedDesc;
    tx.type = resolvedType;
    tx.amount = Math.round(signed * 100) / 100;
    if (updates.category && CATEGORIES.includes(updates.category)) {
      tx.category = updates.category;
    }
    if (typeof updates.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(updates.date)) {
      tx.date = updates.date;
    }
    this._save();
    return tx;
  }

  seedDemoData() {
    const today = new Date().toISOString().slice(0, 10);
    const samples = [
      { description: "Monthly Salary", amount: 18500, type: "income", category: "Salary", date: today },
      { description: "Freelance UI Audit", amount: 3200, type: "income", category: "Freelance", date: today },
      { description: "Apartment Rent", amount: 7500, type: "expense", category: "Housing", date: today },
      { description: "Weekly Groceries", amount: 1450.5, type: "expense", category: "Food", date: today },
      { description: "Fiber Internet & Electricity", amount: 1120, type: "expense", category: "Utilities", date: today },
    ];
    samples.forEach((s) => this.addTransaction(s));
    return this.transactions;
  }

  removeTransaction(id) {
    const before = this.transactions.length;
    this.transactions = this.transactions.filter((t) => t.id !== id);
    if (this.transactions.length === before) return false;
    this._save();
    return true;
  }
}
