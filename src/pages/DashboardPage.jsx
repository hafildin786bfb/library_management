import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookCheck,
  BookOpen,
  CheckCircle2,
  Plus,
  Users,
} from 'lucide-react';
import { IssueBookModal } from '../components/IssueBookModal.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { computeDashboardMetrics } from '../services/libraryDomain.js';
import { calculateLateFee, formatDisplayDate, getDaysOverdue } from '../utils/dateUtils.js';

export function DashboardPage() {
  const { books, members, loans, returnLoan } = useLibrary();
  const [showIssueModal, setShowIssueModal] = useState(false);

  const metrics = useMemo(
    () => computeDashboardMetrics({ books, members, loans }),
    [books, members, loans]
  );

  const bookMap = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);
  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  const overdueLoans = useMemo(
    () =>
      loans
        .filter((loan) => !loan.returnedAt && getDaysOverdue(loan.dueAt) > 0)
        .sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
    [loans]
  );

  const recentLoans = useMemo(() => loans.slice(0, 6), [loans]);

  return (
    <>
      <div className="toolbar">
        <div>
          <span style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
            Quick librarian actions for today&apos;s circulation desk
          </span>
        </div>
        <div className="toolbar-group" style={{ flex: 'none' }}>
          <Link to="/books" className="btn btn-secondary">
            <BookOpen size={16} />
            <span>Manage Catalog</span>
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowIssueModal(true)}
          >
            <Plus size={16} />
            <span>Issue Book</span>
          </button>
        </div>
      </div>

      <section className="kpi-grid" aria-label="Library summary metrics">
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Catalog Titles</span>
            <span className="kpi-icon">
              <BookOpen size={18} />
            </span>
          </div>
          <div className="kpi-value">{metrics.totalTitles}</div>
          <div className="kpi-meta">{metrics.totalCopies} total physical copies</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Available on Shelf</span>
            <span className="kpi-icon">
              <BookCheck size={18} />
            </span>
          </div>
          <div className="kpi-value">{metrics.availableCopies}</div>
          <div className="kpi-meta">Ready for immediate checkout</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active Loans</span>
            <span className="kpi-icon brass">
              <Users size={18} />
            </span>
          </div>
          <div className="kpi-value">{metrics.activeLoansCount}</div>
          <div className="kpi-meta">{metrics.activeMembers} active registered members</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Overdue Returns</span>
            <span className="kpi-icon danger">
              <AlertTriangle size={18} />
            </span>
          </div>
          <div className="kpi-value">{metrics.overdueCount}</div>
          <div className="kpi-meta">
            {metrics.overdueCount > 0 ? 'Requires follow-up' : 'All loans on schedule'}
          </div>
        </div>
      </section>

      <section className="dashboard-split">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Circulation</h2>
            <Link to="/circulation" className="btn btn-ghost btn-sm">
              <span>View all</span>
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Member</th>
                  <th>Due Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentLoans.map((loan) => {
                  const book = bookMap.get(loan.bookId);
                  const member = memberMap.get(loan.memberId);
                  const overdueDays = loan.returnedAt ? 0 : getDaysOverdue(loan.dueAt);

                  return (
                    <tr key={loan.id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>{book?.title || 'Removed book'}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                          {book?.author || '—'}
                        </div>
                      </td>
                      <td>{member?.name || 'Unknown member'}</td>
                      <td>{formatDisplayDate(loan.dueAt)}</td>
                      <td>
                        {loan.returnedAt ? (
                          <span className="badge badge-neutral">Returned</span>
                        ) : overdueDays > 0 ? (
                          <span className="badge badge-danger">{overdueDays}d overdue</span>
                        ) : (
                          <span className="badge badge-success">Checked out</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {recentLoans.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
                      No circulation records yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Overdue Alerts</h2>
            <span className="badge badge-danger">{overdueLoans.length} overdue</span>
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {overdueLoans.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 12px' }}>
                <CheckCircle2 size={28} color="var(--success)" />
                <div style={{ fontWeight: 500 }}>No overdue books</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                  Every active loan is within its due window.
                </div>
              </div>
            ) : (
              overdueLoans.map((loan) => {
                const book = bookMap.get(loan.bookId);
                const member = memberMap.get(loan.memberId);
                const days = getDaysOverdue(loan.dueAt);
                const fee = calculateLateFee(loan.dueAt);

                return (
                  <div
                    key={loan.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      padding: 14,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                        {book?.title || 'Book'}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                        {member?.name || 'Member'} &middot; {days}d late (${fee.toFixed(2)})
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => returnLoan(loan.id)}
                    >
                      Mark Returned
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {showIssueModal && <IssueBookModal onClose={() => setShowIssueModal(false)} />}
    </>
  );
}
