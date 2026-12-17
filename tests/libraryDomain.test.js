import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSeed } from '../src/data/seedData.js';
import {
  computeDashboardMetrics,
  deleteBookFromState,
  issueBookInState,
  renewLoanInState,
  returnLoanInState,
  upsertBookInState,
  upsertMemberInState,
} from '../src/services/libraryDomain.js';
import { calculateLateFee, daysFromDate, getDaysOverdue } from '../src/utils/dateUtils.js';

test('upsertBookInState adds a new book and prevents duplicate ISBN', () => {
  const initial = createInitialSeed();
  const { state, book } = upsertBookInState(initial, {
    title: 'Structure and Interpretation of Computer Programs',
    author: 'Harold Abelson',
    isbn: '978-0-262-51087-5',
    category: 'Computer Science',
    shelf: 'CS-S1',
    publishedYear: 1996,
    totalCopies: 3,
  });

  assert.equal(state.books.length, initial.books.length + 1);
  assert.equal(book.availableCopies, 3);

  assert.throws(
    () =>
      upsertBookInState(state, {
        title: 'Duplicate',
        author: 'Someone',
        isbn: '978-0-262-51087-5',
        totalCopies: 1,
      }),
    /already exists/
  );
});

test('deleteBookFromState blocks deleting books with active loans', () => {
  const initial = createInitialSeed();
  assert.throws(() => deleteBookFromState(initial, 'bk-101'), /active loans/);

  const afterDelete = deleteBookFromState(initial, 'bk-106');
  assert.equal(afterDelete.books.length, initial.books.length - 1);
});

test('issueBookInState and returnLoanInState synchronize availableCopies', () => {
  const initial = createInitialSeed();
  const beforeBook = initial.books.find((b) => b.id === 'bk-104');
  assert.equal(beforeBook.availableCopies, 5);

  const { state: afterIssue, loan } = issueBookInState(initial, {
    bookId: 'bk-104',
    memberId: 'mem-201',
    dueAt: daysFromDate(14),
  });

  assert.equal(
    afterIssue.books.find((b) => b.id === 'bk-104').availableCopies,
    4
  );

  const afterReturn = returnLoanInState(afterIssue, loan.id);
  assert.equal(
    afterReturn.books.find((b) => b.id === 'bk-104').availableCopies,
    5
  );
  assert.ok(afterReturn.loans.find((l) => l.id === loan.id).returnedAt);
});

test('issueBookInState rejects out-of-stock books and inactive members', () => {
  const initial = createInitialSeed();

  assert.throws(
    () =>
      issueBookInState(initial, {
        bookId: 'bk-105',
        memberId: 'mem-201',
        dueAt: daysFromDate(14),
      }),
    /no available copies/
  );

  assert.throws(
    () =>
      issueBookInState(initial, {
        bookId: 'bk-104',
        memberId: 'mem-204',
        dueAt: daysFromDate(14),
      }),
    /inactive membership/
  );
});

test('renewLoanInState extends due date and dateUtils calculates overdue fees', () => {
  const initial = createInitialSeed();
  const overdueLoan = initial.loans.find((l) => l.id === 'ln-301');
  assert.ok(getDaysOverdue(overdueLoan.dueAt) >= 4);
  assert.equal(calculateLateFee(daysFromDate(-4)), 6);

  const renewedState = renewLoanInState(initial, 'ln-302', 7);
  const renewedLoan = renewedState.loans.find((l) => l.id === 'ln-302');
  assert.equal(renewedLoan.dueAt, daysFromDate(16));
});

test('upsertMemberInState creates member and computeDashboardMetrics summarizes counts', () => {
  const initial = createInitialSeed();
  const { state } = upsertMemberInState(initial, {
    name: 'Samira Patel',
    email: 'samira@example.com',
    phone: '+1 555-0199',
  });

  const metrics = computeDashboardMetrics(state);
  assert.equal(metrics.totalTitles, 6);
  assert.equal(metrics.activeMembers, 4);
  assert.equal(metrics.activeLoansCount, 6);
  assert.equal(metrics.overdueCount, 2);
});
