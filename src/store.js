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

  removeTransaction(id) {
    const before = this.transactions.length;
    this.transactions = this.transactions.filter((t) => t.id !== id);
    if (this.transactions.length === before) return false;
    this._save();
    return true;
  }
}
