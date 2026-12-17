import {
  createInitialSeed,
  DEMO_LIBRARIAN,
  DEMO_PASSWORD,
} from '../data/seedData.js';
import { apiRequest, getStoredToken, isRemoteApiEnabled, setStoredToken } from './apiClient.js';
import {
  deleteBookFromState,
  issueBookInState,
  renewLoanInState,
  returnLoanInState,
  upsertBookInState,
  upsertMemberInState,
} from './libraryDomain.js';

const STORAGE_KEY = 'athenaeum_library_state_v1';
const USER_KEY = 'athenaeum_auth_user_v1';

function readLocalState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const seed = createInitialSeed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const seed = createInitialSeed();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    return seed;
  }
}

function writeLocalState(nextState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  return nextState;
}

export const authService = {
  getSavedSession() {
    const token = getStoredToken();
    const rawUser = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    if (!token || !rawUser) return null;
    try {
      return { token, user: JSON.parse(rawUser) };
    } catch {
      return null;
    }
  },

  async login({ identifier, password, remember = true }) {
    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId || !password) {
      throw new Error('Please enter both your email/username and password.');
    }

    if (isRemoteApiEnabled()) {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { identifier: cleanId, password },
      });
      setStoredToken(data.token, remember);
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(USER_KEY, JSON.stringify(data.user));
      return data.user;
    }

    const matchesAccount =
      cleanId === DEMO_LIBRARIAN.email.toLowerCase() ||
      cleanId === DEMO_LIBRARIAN.username.toLowerCase();

    if (!matchesAccount || password !== DEMO_PASSWORD) {
      throw new Error('Invalid credentials. Use the librarian demo account below.');
    }

    const token = `demo-token-${Date.now()}`;
    setStoredToken(token, remember);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    const storage = remember ? localStorage : sessionStorage;
    storage.setItem(USER_KEY, JSON.stringify(DEMO_LIBRARIAN));
    return DEMO_LIBRARIAN;
  },

  logout() {
    setStoredToken(null);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
  },
};

export const libraryService = {
  async fetchAll() {
    if (isRemoteApiEnabled()) {
      const [books, members, loans] = await Promise.all([
        apiRequest('/books'),
        apiRequest('/members'),
        apiRequest('/loans'),
      ]);
      return { books, members, loans };
    }
    return readLocalState();
  },

  async saveBook(payload) {
    if (isRemoteApiEnabled()) {
      if (payload.id) {
        await apiRequest(`/books/${payload.id}`, { method: 'PUT', body: payload });
      } else {
        await apiRequest('/books', { method: 'POST', body: payload });
      }
      return this.fetchAll();
    }
    const { state } = upsertBookInState(readLocalState(), payload);
    return writeLocalState(state);
  },

  async deleteBook(bookId) {
    if (isRemoteApiEnabled()) {
      await apiRequest(`/books/${bookId}`, { method: 'DELETE' });
      return this.fetchAll();
    }
    const nextState = deleteBookFromState(readLocalState(), bookId);
    return writeLocalState(nextState);
  },

  async saveMember(payload) {
    if (isRemoteApiEnabled()) {
      if (payload.id) {
        await apiRequest(`/members/${payload.id}`, { method: 'PUT', body: payload });
      } else {
        await apiRequest('/members', { method: 'POST', body: payload });
      }
      return this.fetchAll();
    }
    const { state } = upsertMemberInState(readLocalState(), payload);
    return writeLocalState(state);
  },

  async issueBook(payload) {
    if (isRemoteApiEnabled()) {
      await apiRequest('/loans', { method: 'POST', body: payload });
      return this.fetchAll();
    }
    const { state } = issueBookInState(readLocalState(), payload);
    return writeLocalState(state);
  },

  async returnLoan(loanId) {
    if (isRemoteApiEnabled()) {
      await apiRequest(`/loans/${loanId}/return`, { method: 'POST' });
      return this.fetchAll();
    }
    const nextState = returnLoanInState(readLocalState(), loanId);
    return writeLocalState(nextState);
  },

  async renewLoan(loanId, extraDays = 7) {
    if (isRemoteApiEnabled()) {
      await apiRequest(`/loans/${loanId}/renew`, { method: 'POST', body: { extraDays } });
      return this.fetchAll();
    }
    const nextState = renewLoanInState(readLocalState(), loanId, extraDays);
    return writeLocalState(nextState);
  },

  resetDemoData() {
    const seed = createInitialSeed();
    return writeLocalState(seed);
  },
};
