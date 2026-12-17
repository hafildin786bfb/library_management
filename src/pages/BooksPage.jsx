import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Edit3,
  Plus,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { IssueBookModal } from '../components/IssueBookModal.jsx';
import { Modal } from '../components/Modal.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { BOOK_CATEGORIES } from '../data/seedData.js';

const EMPTY_BOOK = {
  title: '',
  author: '',
  isbn: '',
  category: BOOK_CATEGORIES[0],
  shelf: '',
  publishedYear: new Date().getFullYear(),
  totalCopies: 1,
};

export function BooksPage() {
  const { books, saveBook, deleteBook } = useLibrary();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');

  const [editingBook, setEditingBook] = useState(null);
  const [formState, setFormState] = useState(EMPTY_BOOK);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [issueBookId, setIssueBookId] = useState('');
  const [actionError, setActionError] = useState('');

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((book) => {
      const matchesQuery =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q) ||
        book.shelf.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'all' || book.category === categoryFilter;
      const matchesAvailability =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'available' && book.availableCopies > 0) ||
        (availabilityFilter === 'out' && book.availableCopies === 0);
      return matchesQuery && matchesCategory && matchesAvailability;
    });
  }, [books, query, categoryFilter, availabilityFilter]);

  function openCreateModal() {
    setEditingBook({ isNew: true });
    setFormState(EMPTY_BOOK);
    setFormError('');
  }

  function openEditModal(book) {
    setEditingBook(book);
    setFormState({
      id: book.id,
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      category: book.category,
      shelf: book.shelf,
      publishedYear: book.publishedYear,
      totalCopies: book.totalCopies,
    });
    setFormError('');
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await saveBook(formState);
      setEditingBook(null);
    } catch (err) {
      setFormError(err.message || 'Could not save book.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(book) {
    setActionError('');
    if (!window.confirm(`Remove "${book.title}" from the catalog?`)) return;
    try {
      await deleteBook(book.id);
    } catch (err) {
      setActionError(err.message || 'Could not delete book.');
    }
  }

  return (
    <>
      {actionError && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{actionError}</span>
        </div>
      )}

      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={16} />
            <input
              type="search"
              className="input"
              placeholder="Search title, author, ISBN, or shelf..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 170 }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {BOOK_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 150 }}
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter by availability"
          >
            <option value="all">All Stock</option>
            <option value="available">Available Now</option>
            <option value="out">Checked Out</option>
          </select>
        </div>

        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          <span>Add Book</span>
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title & Author</th>
                <th>ISBN</th>
                <th>Category</th>
                <th>Shelf</th>
                <th>Stock</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBooks.map((book) => (
                <tr key={book.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{book.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                      {book.author} &middot; {book.publishedYear}
                    </div>
                  </td>
                  <td className="mono">{book.isbn}</td>
                  <td>
                    <span className="badge badge-neutral">{book.category}</span>
                  </td>
                  <td className="mono">{book.shelf}</td>
                  <td>
                    {book.availableCopies > 0 ? (
                      <span className="badge badge-success">
                        {book.availableCopies} / {book.totalCopies} available
                      </span>
                    ) : (
                      <span className="badge badge-warning">0 / {book.totalCopies} available</span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={book.availableCopies === 0}
                        onClick={() => setIssueBookId(book.id)}
                        title="Issue this book"
                      >
                        <Send size={13} />
                        <span>Issue</span>
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Edit ${book.title}`}
                        onClick={() => openEditModal(book)}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label={`Delete ${book.title}`}
                        onClick={() => handleDelete(book)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredBooks.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div className="empty-state">
                      <BookOpen size={28} />
                      <div style={{ fontWeight: 500 }}>No matching books found</div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                        Try adjusting your search or add a new book to the catalog.
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingBook && (
        <Modal
          title={editingBook.isNew ? 'Add New Book' : 'Edit Book'}
          onClose={() => setEditingBook(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditingBook(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="book-form"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? 'Saving...' : editingBook.isNew ? 'Add to Catalog' : 'Save Changes'}
              </button>
            </>
          }
        >
          {formError && (
            <div className="alert alert-error">
              <AlertCircle size={18} />
              <span>{formError}</span>
            </div>
          )}

          <form id="book-form" onSubmit={handleSave} className="form-grid">
            <div className="form-field full">
              <label className="form-label" htmlFor="book-title">
                Title
              </label>
              <input
                id="book-title"
                className="input"
                value={formState.title}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-author">
                Author
              </label>
              <input
                id="book-author"
                className="input"
                value={formState.author}
                onChange={(e) => setFormState({ ...formState, author: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-isbn">
                ISBN
              </label>
              <input
                id="book-isbn"
                className="input mono"
                placeholder="978-0-00-000000-0"
                value={formState.isbn}
                onChange={(e) => setFormState({ ...formState, isbn: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-category">
                Category
              </label>
              <select
                id="book-category"
                className="select"
                value={formState.category}
                onChange={(e) => setFormState({ ...formState, category: e.target.value })}
              >
                {BOOK_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-shelf">
                Shelf Location
              </label>
              <input
                id="book-shelf"
                className="input mono"
                placeholder="CS-A2"
                value={formState.shelf}
                onChange={(e) => setFormState({ ...formState, shelf: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-year">
                Published Year
              </label>
              <input
                id="book-year"
                type="number"
                className="input"
                min="1450"
                max={new Date().getFullYear() + 1}
                value={formState.publishedYear}
                onChange={(e) => setFormState({ ...formState, publishedYear: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="book-copies">
                Total Copies
              </label>
              <input
                id="book-copies"
                type="number"
                className="input"
                min="1"
                value={formState.totalCopies}
                onChange={(e) => setFormState({ ...formState, totalCopies: e.target.value })}
                required
              />
            </div>
          </form>
        </Modal>
      )}

      {issueBookId && (
        <IssueBookModal initialBookId={issueBookId} onClose={() => setIssueBookId('')} />
      )}
    </>
  );
}
