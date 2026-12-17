import { useMemo, useState } from 'react';
import { ArrowLeftRight, CalendarPlus, Check, Plus, Search } from 'lucide-react';
import { IssueBookModal } from '../components/IssueBookModal.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { calculateLateFee, formatDisplayDate, getDaysOverdue } from '../utils/dateUtils.js';

export function CirculationPage() {
  const { books, members, loans, returnLoan, renewLoan } = useLibrary();

  const [tab, setTab] = useState('active');
  const [query, setQuery] = useState('');
  const [showIssueModal, setShowIssueModal] = useState(false);

  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const filteredLoans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return loans.filter((loan) => {
      const book = bookMap.get(loan.bookId);
      const member = memberMap.get(loan.memberId);
      const isReturned = Boolean(loan.returnedAt);
      const overdueDays = isReturned ? 0 : getDaysOverdue(loan.dueAt);

      if (tab === 'active' && isReturned) return false;
      if (tab === 'overdue' && (isReturned || overdueDays === 0)) return false;
      if (tab === 'returned' && !isReturned) return false;

      if (!q) return true;
      return (
        book?.title.toLowerCase().includes(q) ||
        book?.isbn.toLowerCase().includes(q) ||
        member?.name.toLowerCase().includes(q) ||
        member?.memberCode.toLowerCase().includes(q)
      );
    });
  }, [loans, bookMap, memberMap, tab, query]);

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="tabs" role="tablist" aria-label="Filter loans">
            {[
              { id: 'active', label: 'Active Loans' },
              { id: 'overdue', label: 'Overdue' },
              { id: 'returned', label: 'Returned' },
              { id: 'all', label: 'All History' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`tab-btn ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="search-box">
            <Search size={16} />
            <input
              type="search"
              className="input"
              placeholder="Search book, ISBN, or member..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowIssueModal(true)}
        >
          <Plus size={16} />
          <span>Issue Book</span>
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Member</th>
                <th>Issued</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Late Fee</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLoans.map((loan) => {
                const book = bookMap.get(loan.bookId);
                const member = memberMap.get(loan.memberId);
                const overdueDays = getDaysOverdue(loan.dueAt, loan.returnedAt);
                const fee = calculateLateFee(loan.dueAt, loan.returnedAt);

                return (
                  <tr key={loan.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{book?.title || 'Unknown book'}</div>
                      <div className="mono" style={{ color: 'var(--ink-muted)' }}>
                        {book?.isbn || '—'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{member?.name || 'Unknown member'}</div>
                      <div className="mono" style={{ color: 'var(--ink-muted)' }}>
                        {member?.memberCode || '—'}
                      </div>
                    </td>
                    <td>{formatDisplayDate(loan.issuedAt)}</td>
                    <td>{formatDisplayDate(loan.dueAt)}</td>
                    <td>
                      {loan.returnedAt ? (
                        <span className="badge badge-neutral">
                          Returned {formatDisplayDate(loan.returnedAt)}
                        </span>
                      ) : overdueDays > 0 ? (
                        <span className="badge badge-danger">{overdueDays}d overdue</span>
                      ) : (
                        <span className="badge badge-success">On time</span>
                      )}
                    </td>
                    <td className="mono">{fee > 0 ? `$${fee.toFixed(2)}` : '—'}</td>
                    <td>
                      {!loan.returnedAt ? (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => renewLoan(loan.id, 7)}
                            title="Extend due date by 7 days"
                          >
                            <CalendarPlus size={14} />
                            <span>+7d</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => returnLoan(loan.id)}
                          >
                            <Check size={14} />
                            <span>Return</span>
                          </button>
                        </div>
                      ) : (
                        <div style={{ textAlign: 'right', color: 'var(--ink-muted)', fontSize: '0.8rem' }}>
                          Closed
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredLoans.length === 0 && (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      <ArrowLeftRight size={28} />
                      <div style={{ fontWeight: 500 }}>No circulation records in this view</div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                        Issue a book or switch tabs to inspect other loans.
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showIssueModal && <IssueBookModal onClose={() => setShowIssueModal(false)} />}
    </>
  );
}
