import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext.jsx';
import { daysFromDate } from '../utils/dateUtils.js';
import { Modal } from './Modal.jsx';

export function IssueBookModal({ initialBookId = '', onClose }) {
  const { books, members, issueBook } = useLibrary();

  const availableBooks = books.filter((book) => book.availableCopies > 0);
  const activeMembers = members.filter((member) => member.status === 'active');

  const [bookId, setBookId] = useState(
    initialBookId || availableBooks[0]?.id || ''
  );
  const [memberId, setMemberId] = useState(activeMembers[0]?.id || '');
  const [dueAt, setDueAt] = useState(daysFromDate(14));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await issueBook({ bookId, memberId, dueAt });
      onClose();
    } catch (err) {
      setError(err.message || 'Unable to issue book.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      title="Issue Book"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="issue-book-form"
            className="btn btn-primary"
            disabled={submitting || !bookId || !memberId}
          >
            {submitting ? 'Issuing...' : 'Confirm Issue'}
          </button>
        </>
      }
    >
      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {availableBooks.length === 0 ? (
        <div className="alert alert-info">
          No books currently have available copies to issue.
        </div>
      ) : activeMembers.length === 0 ? (
        <div className="alert alert-info">
          No active members found. Activate or register a member first.
        </div>
      ) : (
        <form id="issue-book-form" onSubmit={handleSubmit} className="form-grid">
          <div className="form-field full">
            <label className="form-label" htmlFor="issue-book-select">
              Book title
            </label>
            <select
              id="issue-book-select"
              className="select"
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
              required
            >
              {availableBooks.map((book) => (
                <option key={book.id} value={book.id}>
                  {book.title} — {book.author} ({book.availableCopies} available)
                </option>
              ))}
            </select>
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="issue-member-select">
              Borrowing member
            </label>
            <select
              id="issue-member-select"
              className="select"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              required
            >
              {activeMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.memberCode})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field full">
            <label className="form-label" htmlFor="issue-due-date">
              Due date
            </label>
            <input
              id="issue-due-date"
              type="date"
              className="input"
              min={daysFromDate(1)}
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              required
            />
          </div>
        </form>
      )}
    </Modal>
  );
}
