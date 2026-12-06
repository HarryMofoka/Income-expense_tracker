import { AuthService } from "./auth.js";
import {
  CATEGORIES,
  TransactionStore,
  calculateSummary,
  exportTransactionsCSV,
  filterTransactions,
  formatCurrency,
  getCategoryBreakdown,
} from "./store.js";

/**
 * BudgetCheck UI Controller — Iteration 3:
 * Explicit Income/Expense types, categories, dates, inline editing,
 * search & date/category filtering, spending breakdown chart, CSV export,
 * and per-user offline authentication workspace.
 */

const auth = new AuthService();
const activeUser = auth.getCurrentUser();
const store = new TransactionStore(undefined, activeUser ? activeUser.id : "guest");

const balanceEl = document.getElementById("balance");
const incomeAmountEl = document.getElementById("income-amount");
const expenseAmountEl = document.getElementById("expense-amount");
const transactionListEl = document.getElementById("transaction-list");
const txCountEl = document.getElementById("tx-count");
const categoryChartEl = document.getElementById("category-chart");

const transactionFormEl = document.getElementById("transaction-form");
const formHeadingEl = document.getElementById("form-heading");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const typeEl = document.getElementById("tx-type");
const categoryEl = document.getElementById("tx-category");
const descriptionEl = document.getElementById("description");
const amountEl = document.getElementById("amount");
const dateEl = document.getElementById("tx-date");
const formErrorEl = document.getElementById("form-error");
const srStatusEl = document.getElementById("sr-status");

const filterSearchEl = document.getElementById("filter-search");
const filterTypeEl = document.getElementById("filter-type");
const filterCategoryEl = document.getElementById("filter-category");
const filterFromEl = document.getElementById("filter-from");
const filterToEl = document.getElementById("filter-to");

const userBadgeEl = document.getElementById("user-badge");
const authOpenBtn = document.getElementById("auth-open-btn");
const signoutBtn = document.getElementById("signout-btn");
const seedDemoBtn = document.getElementById("seed-demo-btn");
const exportCsvBtn = document.getElementById("export-csv-btn");

const authDialog = document.getElementById("auth-dialog");
const authForm = document.getElementById("auth-form");
const authNameEl = document.getElementById("auth-name");
const authEmailEl = document.getElementById("auth-email");
const authErrorEl = document.getElementById("auth-error");
const authSigninBtn = document.getElementById("auth-signin-btn");
const closeAuthBtn = document.getElementById("close-auth-btn");

let editingId = null;

function announce(msg) {
  if (!srStatusEl) return;
  srStatusEl.textContent = "";
  window.requestAnimationFrame(() => {
    srStatusEl.textContent = msg;
  });
}

function setFormError(message) {
  formErrorEl.textContent = message || "";
  formErrorEl.hidden = !message;
}

function populateCategories() {
  categoryEl.replaceChildren();
  filterCategoryEl.replaceChildren();

  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All Categories";
  filterCategoryEl.appendChild(allOpt);

  CATEGORIES.forEach((cat) => {
    const opt1 = document.createElement("option");
    opt1.value = cat;
    opt1.textContent = cat;
    categoryEl.appendChild(opt1);

    const opt2 = document.createElement("option");
    opt2.value = cat;
    opt2.textContent = cat;
    filterCategoryEl.appendChild(opt2);
  });
}

function resetFormMode() {
  editingId = null;
  formHeadingEl.textContent = "Add Transaction";
  submitBtn.textContent = "Add Transaction";
  cancelEditBtn.hidden = true;
  transactionFormEl.reset();
  dateEl.value = new Date().toISOString().slice(0, 10);
  setFormError("");
}

function startEdit(tx) {
  editingId = tx.id;
  formHeadingEl.textContent = "Edit Transaction";
  submitBtn.textContent = "Save Changes";
  cancelEditBtn.hidden = false;
  typeEl.value = tx.type;
  categoryEl.value = tx.category;
  descriptionEl.value = tx.description;
  amountEl.value = String(Math.abs(tx.amount));
  dateEl.value = tx.date;
  descriptionEl.focus();
}

function syncAccountUI() {
  const user = auth.getCurrentUser();
  if (user) {
    userBadgeEl.textContent = `${user.name} (${user.email})`;
    authOpenBtn.hidden = true;
    signoutBtn.hidden = false;
  } else {
    userBadgeEl.textContent = "Guest Workspace";
    authOpenBtn.hidden = false;
    signoutBtn.hidden = true;
  }
}

function getFilteredTransactions() {
  return filterTransactions(store.transactions, {
    query: filterSearchEl.value,
    type: filterTypeEl.value,
    category: filterCategoryEl.value,
    fromDate: filterFromEl.value,
    toDate: filterToEl.value,
  });
}

function renderCategoryChart(transactions) {
  categoryChartEl.replaceChildren();
  const breakdown = getCategoryBreakdown(transactions);
  if (breakdown.length === 0) {
    const empty = document.createElement("p");
    empty.className = "subtitle";
    empty.textContent = "Add expenses to see your category spending breakdown.";
    categoryChartEl.appendChild(empty);
    return;
  }

  breakdown.forEach((item) => {
    const row = document.createElement("div");
    row.className = "chart-row";

    const label = document.createElement("span");
    label.className = "chart-label";
    label.textContent = item.category;

    const track = document.createElement("div");
    track.className = "chart-track";
    const fill = document.createElement("div");
    fill.className = "chart-fill";
    fill.style.width = `${item.percent}%`;
    track.appendChild(fill);

    const val = document.createElement("span");
    val.className = "chart-val";
    val.textContent = `${formatCurrency(item.amount)} (${item.percent}%)`;

    row.append(label, track, val);
    categoryChartEl.appendChild(row);
  });
}

function createTransactionElement(tx) {
  const li = document.createElement("li");
  li.className = `transaction ${tx.type}`;

  const left = document.createElement("div");
  left.className = "tx-left";

  const desc = document.createElement("span");
  desc.className = "tx-desc";
  desc.textContent = tx.description;

  const meta = document.createElement("span");
  meta.className = "tx-meta";
  meta.textContent = `${tx.category} · ${tx.date}`;
  left.append(desc, meta);

  const right = document.createElement("div");
  right.className = "tx-right";

  const amt = document.createElement("span");
  amt.className = "tx-amount";
  amt.textContent = formatCurrency(tx.amount);

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "icon-btn";
  editBtn.setAttribute("aria-label", `Edit ${tx.description}`);
  editBtn.textContent = "✎";
  editBtn.addEventListener("click", () => startEdit(tx));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.setAttribute("aria-label", `Delete ${tx.description}`);
  deleteBtn.textContent = "✕";
  deleteBtn.addEventListener("click", () => {
    store.removeTransaction(tx.id);
    if (editingId === tx.id) resetFormMode();
    announce(`Deleted ${tx.description}`);
    render();
  });

  right.append(amt, editBtn, deleteBtn);
  li.append(left, right);
  return li;
}

function render() {
  syncAccountUI();
  const filtered = getFilteredTransactions();
  const summary = calculateSummary(filtered);

  balanceEl.textContent = formatCurrency(summary.balance);
  incomeAmountEl.textContent = formatCurrency(summary.income);
  expenseAmountEl.textContent = formatCurrency(summary.expenses);
  txCountEl.textContent = `${filtered.length} item${filtered.length === 1 ? "" : "s"}`;

  renderCategoryChart(filtered);

  transactionListEl.replaceChildren();
  if (filtered.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent =
      store.transactions.length === 0
        ? "No transactions yet. Add your first income or expense, or click Load Sample."
        : "No transactions match your current filters.";
    transactionListEl.appendChild(empty);
    return;
  }

  [...filtered]
    .sort((a, b) => b.date.localeCompare(a.date))
    .forEach((tx) => transactionListEl.appendChild(createTransactionElement(tx)));
}

transactionFormEl.addEventListener("submit", (e) => {
  e.preventDefault();
  setFormError("");
  try {
    const payload = {
      description: descriptionEl.value,
      amount: parseFloat(amountEl.value),
      type: typeEl.value,
      category: categoryEl.value,
      date: dateEl.value,
    };
    if (editingId) {
      store.updateTransaction(editingId, payload);
      announce(`Updated ${payload.description}`);
    } else {
      store.addTransaction(payload);
      announce(`Added ${payload.description}`);
    }
    resetFormMode();
    render();
  } catch (err) {
    setFormError(err.message);
  }
});

cancelEditBtn.addEventListener("click", resetFormMode);

[filterSearchEl, filterTypeEl, filterCategoryEl, filterFromEl, filterToEl].forEach((el) => {
  el.addEventListener("input", render);
  el.addEventListener("change", render);
});

seedDemoBtn.addEventListener("click", () => {
  store.seedDemoData();
  announce("Loaded sample transactions");
  render();
});

exportCsvBtn.addEventListener("click", () => {
  const csv = exportTransactionsCSV(getFilteredTransactions());
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `budgetcheck-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

authOpenBtn.addEventListener("click", () => {
  authErrorEl.hidden = true;
  if (typeof authDialog.showModal === "function") authDialog.showModal();
});

closeAuthBtn.addEventListener("click", () => authDialog.close());

authForm.addEventListener("submit", (e) => {
  e.preventDefault();
  authErrorEl.hidden = true;
  try {
    const user = auth.register(authNameEl.value, authEmailEl.value);
    store.setUser(user.id);
    authDialog.close();
    render();
  } catch (err) {
    authErrorEl.textContent = err.message;
    authErrorEl.hidden = false;
  }
});

authSigninBtn.addEventListener("click", () => {
  authErrorEl.hidden = true;
  try {
    const user = auth.signIn(authEmailEl.value);
    store.setUser(user.id);
    authDialog.close();
    render();
  } catch (err) {
    authErrorEl.textContent = err.message;
    authErrorEl.hidden = false;
  }
});

signoutBtn.addEventListener("click", () => {
  auth.signOut();
  store.setUser("guest");
  resetFormMode();
  render();
});

populateCategories();
resetFormMode();
render();
