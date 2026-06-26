import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import api from '../services/api';
import { useToast } from '../components/shared/Toast';
import DataTable from '../components/shared/DataTable';
import Button from '../components/shared/Button';
import Modal from '../components/shared/Modal';
import FormField from '../components/shared/FormField';
import Alert from '../components/shared/Alert';

/* ── Helpers ── */

/** Truncate a string to a max length with an ellipsis. */
function truncate(str, max = 60) {
  if (!str) return '—';
  return str.length > max ? str.slice(0, max) + '…' : str;
}

/** Format an ISO date string to a readable locale date. */
function formatDate(isoString) {
  if (!isoString) return '—';
  try {
    return new Date(isoString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}

/** Format an ISO datetime to a readable locale datetime. */
function formatDateTime(isoString) {
  if (!isoString) return '—';
  try {
    return new Date(isoString).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

/* ── Initial form state ── */
const EMPTY_FORM = {
  name: '',
  description: '',
  programId: '',
  content: '',
};

/* ── Table columns ── */
const columns = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'programName', label: 'Program', sortable: true },
  {
    key: 'description',
    label: 'Description',
    render: (val) => truncate(val),
  },
  { key: 'currentVersion', label: 'Current Version', sortable: true },
  { key: 'createdBy', label: 'Created By' },
];

export default function PoliciesPage() {
  /* ── State ── */
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState('');

  /* Programs list for dropdown */
  const [programsList, setProgramsList] = useState([]);

  /* Modal state */
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  /* Delete confirmation */
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  /* Version history */
  const [versionsPolicy, setVersionsPolicy] = useState(null);
  const [versions, setVersions] = useState([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [versionsError, setVersionsError] = useState(null);

  const toast = useToast();

  /* ── Fetch programs list (for filter + form) ── */
  const fetchProgramsList = useCallback(async () => {
    try {
      const res = await api.get('/api/v1/programs', { params: { page: 1, pageSize: 50 } });
      setProgramsList(res.data.items ?? []);
    } catch {
      setProgramsList([]);
    }
  }, []);

  useEffect(() => {
    fetchProgramsList();
  }, [fetchProgramsList]);

  /* ── Fetch policies ── */
  const fetchPolicies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, pageSize };
      if (search) params.search = search;
      if (programFilter) params.programId = programFilter;
      const res = await api.get('/api/v1/policies', { params });
      const data = res.data;
      setPolicies(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load policies.';
      setError(msg);
      setPolicies([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, programFilter]);

  useEffect(() => {
    fetchPolicies();
  }, [fetchPolicies]);

  /* ── Search handler ── */
  const handleSearch = useCallback((val) => {
    setSearch(val);
    setPage(1);
  }, []);

  /* ── Program filter handler ── */
  const handleProgramFilter = useCallback((e) => {
    setProgramFilter(e.target.value);
    setPage(1);
  }, []);

  /* ── Page change ── */
  const handlePageChange = useCallback((p) => setPage(p), []);
  const handlePageSizeChange = useCallback((size) => {
    setPageSize(size);
    setPage(1);
  }, []);

  /* ── Open add modal ── */
  const openAddModal = useCallback(() => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }, []);

  /* ── Open edit modal ── */
  const openEditModal = useCallback((policy) => {
    setEditing(policy);
    setForm({
      name: policy.name ?? '',
      description: policy.description ?? '',
      programId: String(policy.programId ?? ''),
      content: '',
    });
    setFormErrors({});
    setModalOpen(true);
  }, []);

  /* ── Close modal ── */
  const closeModal = useCallback(() => {
    setModalOpen(false);
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
  }, []);

  /* ── Form change ── */
  const handleFormChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: undefined }));
  }, []);

  /* ── Validate form ── */
  const validate = useCallback(() => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required.';
    if (!editing && !form.programId) errs.programId = 'Program is required.';
    if (!form.content.trim()) errs.content = 'Content is required.';
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [form, editing]);

  /* ── Submit (create / update) ── */
  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (!validate()) return;
      setSubmitting(true);
      try {
        if (editing) {
          const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
            content: form.content.trim(),
          };
          await api.put(`/api/v1/policies/${editing.id}`, payload);
          toast.success('Policy updated successfully.');
        } else {
          const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
            programId: Number(form.programId),
            content: form.content.trim(),
          };
          await api.post('/api/v1/policies', payload);
          toast.success('Policy created successfully.');
        }
        closeModal();
        fetchPolicies();
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to save policy.';
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [validate, form, editing, closeModal, fetchPolicies, toast]
  );

  /* ── Delete ── */
  const confirmDelete = useCallback((policy) => {
    setDeleteTarget(policy);
  }, []);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/v1/policies/${deleteTarget.id}`);
      toast.success('Policy deleted successfully.');
      setDeleteTarget(null);
      fetchPolicies();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete policy.';
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, fetchPolicies, toast]);

  /* ── Version history ── */
  const openVersions = useCallback(async (policy) => {
    setVersionsPolicy(policy);
    setVersions([]);
    setVersionsError(null);
    setVersionsLoading(true);
    try {
      const res = await api.get(`/api/v1/policies/${policy.id}/versions`);
      setVersions(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load version history.';
      setVersionsError(msg);
    } finally {
      setVersionsLoading(false);
    }
  }, []);

  const closeVersions = useCallback(() => {
    setVersionsPolicy(null);
    setVersions([]);
    setVersionsError(null);
  }, []);

  /* ── Row actions ── */
  const renderActions = useCallback(
    (row) => (
      <div className="flex items-center gap-2 justify-end">
        <Button variant="ghost" size="sm" onClick={() => openVersions(row)}>
          Versions
        </Button>
        <Button variant="ghost" size="sm" onClick={() => openEditModal(row)}>
          Edit
        </Button>
        <Button variant="danger" size="sm" onClick={() => confirmDelete(row)}>
          Delete
        </Button>
      </div>
    ),
    [openVersions, openEditModal, confirmDelete]
  );

  /* ── Program options for selects ── */
  const programOptions = programsList.map((p) => ({
    value: String(p.id),
    label: p.name,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-semibold text-foreground">Policies</h1>
        <Button variant="primary" onClick={openAddModal}>
          <svg
            className="h-5 w-5"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Policy
        </Button>
      </div>

      {/* Error alert */}
      {error && (
        <Alert variant="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Program filter */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-4">
        <div className="w-full sm:w-64">
          <label
            htmlFor="program-filter"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Filter by Program
          </label>
          <select
            id="program-filter"
            value={programFilter}
            onChange={handleProgramFilter}
            className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-colors duration-150 ease-out"
          >
            <option value="">All Programs</option>
            {programOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Data table */}
      <DataTable
        columns={columns}
        data={policies}
        loading={loading}
        emptyMessage="No policies found."
        searchable
        onSearch={handleSearch}
        actions={renderActions}
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: handlePageChange,
          onPageSizeChange: handlePageSizeChange,
        }}
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editing ? 'Edit Policy' : 'Add Policy'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="Name"
            name="name"
            value={form.name}
            onChange={handleFormChange}
            error={formErrors.name}
            required
            placeholder="Policy name"
          />
          {!editing && (
            <FormField
              label="Program"
              name="programId"
              type="select"
              value={form.programId}
              onChange={handleFormChange}
              error={formErrors.programId}
              required
              placeholder="Select a program"
              options={programOptions}
            />
          )}
          <FormField
            label="Description"
            name="description"
            type="textarea"
            value={form.description}
            onChange={handleFormChange}
            placeholder="Optional description"
          />
          <FormField
            label="Content"
            name="content"
            type="textarea"
            value={form.content}
            onChange={handleFormChange}
            error={formErrors.content}
            required
            placeholder={editing ? 'Enter updated content (creates a new version)' : 'Policy content'}
          />
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={closeModal} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={submitting} disabled={submitting}>
              {editing ? 'Save Changes' : 'Create Policy'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Policy"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-foreground">
            Are you sure you want to delete{' '}
            <span className="font-medium">{deleteTarget?.name}</span>? This action cannot be
            undone.
          </p>
          <div className="flex items-center justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} loading={deleting} disabled={deleting}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* Version History Modal */}
      <Modal
        isOpen={!!versionsPolicy}
        onClose={closeVersions}
        title={`Version History — ${versionsPolicy?.name ?? ''}`}
        size="lg"
      >
        <div className="space-y-4">
          {versionsLoading && (
            <div className="flex items-center justify-center py-8">
              <svg
                className="h-6 w-6 animate-spin text-primary-600"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            </div>
          )}

          {versionsError && (
            <Alert variant="error">{versionsError}</Alert>
          )}

          {!versionsLoading && !versionsError && versions.length === 0 && (
            <p className="text-sm text-foreground-muted text-center py-6">
              No version history available.
            </p>
          )}

          {!versionsLoading && versions.length > 0 && (
            <div className="divide-y divide-border max-h-96 overflow-y-auto">
              {versions.map((v) => (
                <div key={v.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-foreground">
                      Version {v.version}
                    </span>
                    <span className="text-xs text-foreground-muted">
                      {formatDateTime(v.createdAt)} by {v.createdBy ?? '—'}
                    </span>
                  </div>
                  <pre className="whitespace-pre-wrap text-sm text-foreground bg-surface-raised rounded border border-border p-3 max-h-40 overflow-y-auto">
                    {v.content}
                  </pre>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button variant="secondary" onClick={closeVersions}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

PoliciesPage.propTypes = {};
