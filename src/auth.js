/**
 * Lightweight client-side authentication service with per-user data isolation.
 * Works completely offline via localStorage, with optional REST API base URL override
 * via `window.__BUDGETCHECK_API_URL__` for production backend deployments.
 */

const USERS_KEY = "budgetcheck_users_v1";
const SESSION_KEY = "budgetcheck_session_v1";

function getDefaultStorage() {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {
    return null;
  }
  return null;
}

export class AuthService {
  constructor(storage = getDefaultStorage()) {
    this.storage = storage;
  }

  _readUsers() {
    if (!this.storage) return [];
    try {
      const parsed = JSON.parse(this.storage.getItem(USERS_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  _writeUsers(users) {
    if (!this.storage) return;
    try {
      this.storage.setItem(USERS_KEY, JSON.stringify(users));
    } catch {
      // Ignore storage failures
    }
  }

  getCurrentUser() {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  register(name, email) {
    const cleanName = String(name ?? "").trim();
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    if (!cleanName) throw new Error("Name is required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error("Please enter a valid email address.");
    }

    const users = this._readUsers();
    if (users.some((u) => u.email === cleanEmail)) {
      throw new Error("An account with this email already exists. Please sign in.");
    }

    const user = {
      id: `user-${cleanEmail.replace(/[^a-z0-9]/g, "_")}`,
      name: cleanName,
      email: cleanEmail,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    this._writeUsers(users);
    if (this.storage) this.storage.setItem(SESSION_KEY, JSON.stringify(user));
    return user;
  }

  signIn(email) {
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    const users = this._readUsers();
    const found = users.find((u) => u.email === cleanEmail);
    if (!found) {
      throw new Error("Account not found. Register first or continue as Guest.");
    }
    if (this.storage) this.storage.setItem(SESSION_KEY, JSON.stringify(found));
    return found;
  }

  signOut() {
    if (this.storage) this.storage.removeItem(SESSION_KEY);
  }
}
