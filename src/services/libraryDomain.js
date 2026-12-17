import { daysFromDate, getDaysOverdue } from '../utils/dateUtils.js';

function createId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function upsertBookInState(state, payload) {
  const title = payload.title?.trim();
  const author = payload.author?.trim();
  const isbn = payload.isbn?.trim();
  const totalCopies = Number(payload.totalCopies);

  if (!title || !author || !isbn) {
    throw new Error('Title, author, and ISBN are required.');
  }
  if (!Number.isInteger(totalCopies) || totalCopies < 1) {
    throw new Error('Total copies must be a whole number of at least 1.');
  }

  if (payload.id) {
    const existing = state.books.find((book) => book.id === payload.id);
    if (!existing) throw new Error('Book not found.');

    const checkedOutCount = existing.totalCopies - existing.availableCopies;
    if (totalCopies < checkedOutCount) {
      throw new Error(
        `Cannot reduce total copies below ${checkedOutCount} currently loaned copies.`
      );
    }

    const updatedBook = {
      ...existing,
      title,
      author,
      isbn,
      category: payload.category || existing.category,
      shelf: payload.shelf?.trim() || existing.shelf,
      publishedYear: Number(payload.publishedYear) || existing.publishedYear,
      totalCopies,
      availableCopies: totalCopies - checkedOutCount,
    };

    return {
      state: {
        ...state,
        books: state.books.map((book) => (book.id === payload.id ? updatedBook : book)),
      },
      book: updatedBook,
    };
  }

  const duplicateIsbn = state.books.some(
    (book) => book.isbn.toLowerCase() === isbn.toLowerCase()
  );
  if (duplicateIsbn) {
    throw new Error(`A book with ISBN ${isbn} already exists in the catalog.`);
  }

  const newBook = {
    id: createId('bk'),
    title,
    author,
    isbn,
    category: payload.category || 'Fiction',
    shelf: payload.shelf?.trim() || 'GEN-A1',
    publishedYear: Number(payload.publishedYear) || new Date().getFullYear(),
    totalCopies,
    availableCopies: totalCopies,
  };

  return {
    state: {
      ...state,
      books: [newBook, ...state.books],
    },
    book: newBook,
  };
}

export function deleteBookFromState(state, bookId) {
  const hasActiveLoan = state.loans.some((loan) => loan.bookId === bookId && !loan.returnedAt);
  if (hasActiveLoan) {
    throw new Error('Cannot delete a book that currently has active loans.');
  }
  return {
    ...state,
    books: state.books.filter((book) => book.id !== bookId),
  };
}

export function upsertMemberInState(state, payload) {
  const name = payload.name?.trim();
  const email = payload.email?.trim();
  if (!name || !email) {
    throw new Error('Member name and email are required.');
  }

  if (payload.id) {
    const existing = state.members.find((member) => member.id === payload.id);
    if (!existing) throw new Error('Member not found.');

    const updatedMember = {
      ...existing,
      name,
      email,
      phone: payload.phone?.trim() || existing.phone,
      status: payload.status || existing.status,
    };

    return {
      state: {
        ...state,
        members: state.members.map((member) =>
          member.id === payload.id ? updatedMember : member
        ),
      },
      member: updatedMember,
    };
  }

  const duplicateEmail = state.members.some(
    (member) => member.email.toLowerCase() === email.toLowerCase()
  );
  if (duplicateEmail) {
    throw new Error(`A member with email ${email} already exists.`);
  }

  const nextNum = 1000 + state.members.length * 37 + 15;
  const newMember = {
    id: createId('mem'),
    memberCode: payload.memberCode?.trim() || `LIB-${nextNum}`,
    name,
    email,
    phone: payload.phone?.trim() || '—',
    status: payload.status || 'active',
    joinedAt: daysFromDate(0),
  };

  return {
    state: {
      ...state,
      members: [newMember, ...state.members],
    },
    member: newMember,
  };
}

export function issueBookInState(state, { bookId, memberId, dueAt }) {
  const book = state.books.find((item) => item.id === bookId);
  if (!book) throw new Error('Selected book was not found.');
  if (book.availableCopies < 1) {
    throw new Error(`"${book.title}" has no available copies.`);
  }

  const member = state.members.find((item) => item.id === memberId);
  if (!member) throw new Error('Selected member was not found.');
  if (member.status !== 'active') {
    throw new Error(`${member.name} has an inactive membership and cannot borrow books.`);
  }

  const loan = {
    id: createId('ln'),
    bookId,
    memberId,
    issuedAt: daysFromDate(0),
    dueAt: dueAt || daysFromDate(14),
    returnedAt: null,
  };

  return {
    state: {
      ...state,
      books: state.books.map((item) =>
        item.id === bookId ? { ...item, availableCopies: item.availableCopies - 1 } : item
      ),
      loans: [loan, ...state.loans],
    },
    loan,
  };
}

export function returnLoanInState(state, loanId) {
  const loan = state.loans.find((item) => item.id === loanId);
  if (!loan) throw new Error('Loan record not found.');
  if (loan.returnedAt) throw new Error('This book has already been returned.');

  const returnedAt = daysFromDate(0);

  return {
    ...state,
    books: state.books.map((book) =>
      book.id === loan.bookId
        ? { ...book, availableCopies: Math.min(book.totalCopies, book.availableCopies + 1) }
        : book
    ),
    loans: state.loans.map((item) => (item.id === loanId ? { ...item, returnedAt } : item)),
  };
}

export function renewLoanInState(state, loanId, extraDays = 7) {
  const loan = state.loans.find((item) => item.id === loanId);
  if (!loan) throw new Error('Loan record not found.');
  if (loan.returnedAt) throw new Error('Returned loans cannot be renewed.');

  const currentDue = new Date(`${loan.dueAt}T00:00:00`);
  const today = new Date(`${daysFromDate(0)}T00:00:00`);
  const baseDate = currentDue > today ? currentDue : today;
  const newDueAt = daysFromDate(extraDays, baseDate);

  return {
    ...state,
    loans: state.loans.map((item) => (item.id === loanId ? { ...item, dueAt: newDueAt } : item)),
  };
}

export function computeDashboardMetrics(state) {
  const totalTitles = state.books.length;
  const totalCopies = state.books.reduce((sum, book) => sum + book.totalCopies, 0);
  const availableCopies = state.books.reduce((sum, book) => sum + book.availableCopies, 0);
  const activeLoans = state.loans.filter((loan) => !loan.returnedAt);
  const overdueLoans = activeLoans.filter((loan) => getDaysOverdue(loan.dueAt) > 0);
  const activeMembers = state.members.filter((member) => member.status === 'active').length;

  return {
    totalTitles,
    totalCopies,
    availableCopies,
    activeLoansCount: activeLoans.length,
    overdueCount: overdueLoans.length,
    activeMembers,
  };
}
