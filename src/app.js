import { TransactionStore, calculateSummary, formatCurrency } from "./store.js";

/**
 * BudgetCheck UI Controller — Iteration 1:
 * Safe DOM creation (textContent + addEventListener, zero innerHTML XSS),
 * decimal/non-zero validation feedback, and resilient localStorage persistence.
 */

const store = new TransactionStore();

const balanceEl = document.getElementById("balance");
const incomeAmountEl = document.getElementById("income-amount");
const expenseAmountEl = document.getElementById("expense-amount");
const transactionListEl = document.getElementById("transaction-list");
const transactionFormEl = document.getElementById("transaction-form");
const descriptionEl = document.getElementById("description");
const amountEl = document.getElementById("amount");
const formErrorEl = document.getElementById("form-error");
const srStatusEl = document.getElementById("sr-status");

function announce(msg) {
  if (!srStatusEl) return;
  srStatusEl.textContent = "";
  window.requestAnimationFrame(() => {
    srStatusEl.textContent = msg;
  });
}

function setFormError(message) {
  if (!message) {
    formErrorEl.textContent = "";
    formErrorEl.hidden = true;
    return;
  }
  formErrorEl.textContent = message;
  formErrorEl.hidden = false;
}

function createTransactionElement(tx) {
  const li = document.createElement("li");
  li.className = `transaction ${tx.type}`;

  const descSpan = document.createElement("span");
  descSpan.className = "tx-desc";
  descSpan.textContent = tx.description;

  const right = document.createElement("span");
  right.className = "tx-right";

  const amtSpan = document.createElement("span");
  amtSpan.className = "tx-amount";
  amtSpan.textContent = formatCurrency(tx.amount);

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.setAttribute("aria-label", `Delete ${tx.description}`);
  deleteBtn.textContent = "✕";
  deleteBtn.addEventListener("click", () => {
    store.removeTransaction(tx.id);
    render();
  });

  right.append(amtSpan, deleteBtn);
  li.append(descSpan, right);
  return li;
}

function render() {
  const summary = calculateSummary(store.transactions);
  balanceEl.textContent = formatCurrency(summary.balance);
  incomeAmountEl.textContent = formatCurrency(summary.income);
  expenseAmountEl.textContent = formatCurrency(summary.expenses);

  transactionListEl.replaceChildren();
  if (store.transactions.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No transactions yet. Add your first income or expense.";
    transactionListEl.appendChild(empty);
    return;
  }

  [...store.transactions].reverse().forEach((tx) => {
    transactionListEl.appendChild(createTransactionElement(tx));
  });
}

transactionFormEl.addEventListener("submit", (e) => {
  e.preventDefault();
  setFormError("");
  try {
    store.addTransaction({
      description: descriptionEl.value,
      amount: parseFloat(amountEl.value),
    });
    transactionFormEl.reset();
    render();
  } catch (err) {
    setFormError(err.message);
  }
});

render();
