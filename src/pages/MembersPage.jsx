import { useMemo, useState } from 'react';
import { AlertCircle, Edit3, Plus, Search, Users } from 'lucide-react';
import { Modal } from '../components/Modal.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { formatDisplayDate } from '../utils/dateUtils.js';

const EMPTY_MEMBER = {
  name: '',
  email: '',
  phone: '',
  status: 'active',
};

export function MembersPage() {
  const { members, loans, saveMember } = useLibrary();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [editingMember, setEditingMember] = useState(null);
  const [formState, setFormState] = useState(EMPTY_MEMBER);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const activeLoanCounts = useMemo(() => {
    const counts = new Map();
    for (const loan of loans) {
      if (!loan.returnedAt) {
        counts.set(loan.memberId, (counts.get(loan.memberId) || 0) + 1);
      }
    }
    return counts;
  }, [loans]);

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter((member) => {
      const matchesQuery =
        !q ||
        member.name.toLowerCase().includes(q) ||
        member.email.toLowerCase().includes(q) ||
        member.memberCode.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || member.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [members, query, statusFilter]);

  function openCreateModal() {
    setEditingMember({ isNew: true });
    setFormState(EMPTY_MEMBER);
    setFormError('');
  }

  function openEditModal(member) {
    setEditingMember(member);
    setFormState({
      id: member.id,
      name: member.name,
      email: member.email,
      phone: member.phone,
      status: member.status,
    });
    setFormError('');
  }

  async function handleSave(event) {
    event.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await saveMember(formState);
      setEditingMember(null);
    } catch (err) {
      setFormError(err.message || 'Unable to save member.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={16} />
            <input
              type="search"
              className="input"
              placeholder="Search member name, email, or code..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            className="select"
            style={{ width: 'auto', minWidth: 150 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter members by status"
          >
            <option value="all">All Members</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          <span>Register Member</span>
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Member Code</th>
                <th>Name & Email</th>
                <th>Phone</th>
                <th>Joined</th>
                <th>Active Loans</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member) => {
                const activeCount = activeLoanCounts.get(member.id) || 0;
                return (
                  <tr key={member.id}>
                    <td className="mono">{member.memberCode}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{member.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                        {member.email}
                      </div>
                    </td>
                    <td>{member.phone}</td>
                    <td>{formatDisplayDate(member.joinedAt)}</td>
                    <td>{activeCount}</td>
                    <td>
                      <span
                        className={`badge ${
                          member.status === 'active' ? 'badge-success' : 'badge-neutral'
                        }`}
                      >
                        {member.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Edit ${member.name}`}
                        onClick={() => openEditModal(member)}
                      >
                        <Edit3 size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredMembers.length === 0 && (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      <Users size={28} />
                      <div style={{ fontWeight: 500 }}>No matching members</div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                        Register a new library member or adjust your filters.
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingMember && (
        <Modal
          title={editingMember.isNew ? 'Register Member' : 'Edit Member'}
          onClose={() => setEditingMember(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditingMember(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="member-form"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? 'Saving...' : editingMember.isNew ? 'Create Member' : 'Save Changes'}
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

          <form id="member-form" onSubmit={handleSave} className="form-grid">
            <div className="form-field full">
              <label className="form-label" htmlFor="member-name">
                Full Name
              </label>
              <input
                id="member-name"
                className="input"
                value={formState.name}
                onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                required
              />
            </div>

            <div className="form-field full">
              <label className="form-label" htmlFor="member-email">
                Email Address
              </label>
              <input
                id="member-email"
                type="email"
                className="input"
                value={formState.email}
                onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="member-phone">
                Phone Number
              </label>
              <input
                id="member-phone"
                className="input"
                placeholder="+1 555-0100"
                value={formState.phone}
                onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="member-status">
                Membership Status
              </label>
              <select
                id="member-status"
                className="select"
                value={formState.status}
                onChange={(e) => setFormState({ ...formState, status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
