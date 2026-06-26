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

/** Truncate a string to a max length with an ellipsis. */
function truncate(str, max = 60) {
  if (!str) return '—';
  return str.length > max ? str.slice(0, max) + '…' : str;
}

/** Convert an ISO datetime to an input[type=date] value (YYYY-MM-DD). */
function toInputDate(isoString) {
  if (!isoString) return '';
  return isoString.slice(0, 10);
}

/* ── Initial form state ── */
const EMPTY_FORM = {
  name: '',
  description: '',
  startDate: '',
  endDate: '',
};

/* ── Table columns ── */
const columns = [
  { key: 'name', label: 'Name', sortable: true },
  {
    key: 'description',
    label: 'Description',
    render: (val) => truncate(val),
  },
  {
    key: 'startDate',
    label: 'Start Date',
    sortable: true,
    render: (val) => formatDate(val),
  },
  {
    key: 'endDate',
    label: 'End Date',
    sortable: true,
    render: (val) => formatDate(val),
  },
  { key: 'createdBy', label: 'Created By' },
];

export default function ProgramsPage() {
  /* ── State ── */
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');

  /* Modal state */
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  /* Delete confirmation */
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const toast = useToast();

  /* ── Fetch programs ── */
  const fetchPrograms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, pageSize };
      if (search) params.search = search;
      const res = await api.get('/api/v1/programs', { params });
      const data = res.data;
      setPrograms(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load programs.';
      setError(msg);
      setPrograms([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]);

  useEffect(() => {
    fetchPrograms();
  }, [fetchPrograms]);

  /* ── Search handler ── */
  const handleSearch = useCallback((val) => {
    setSearch(val);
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
  const openEditModal = useCallback((program) => {
    setEditing(program);
    setForm({
      name: program.name ?? '',
      description: program.description ?? '',
      startDate: toInputDate(program.startDate),
      endDate: toInputDate(program.endDate),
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
    if (!form.startDate) errs.startDate = 'Start date is required.';
    if (!form.endDate) errs.endDate = 'End date is required.';
    if (form.startDate && form.endDate && form.startDate > form.endDate) {
      errs.endDate = 'End date must be on or after start date.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [form]);

  /* ── Submit (create / update) ── */
  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (!validate()) return;
      setSubmitting(true);
      try {
        const payload = {
          name: form.name.trim(),
          description: form.description.trim(),
          startDate: form.startDate,
          endDate: form.endDate,
        };
        if (editing) {
          await api.put(`/api/v1/programs/${editing.id}`, payload);
          toast.success('Program updated successfully.');
        } else {
          await api.post('/api/v1/programs', payload);
          toast.success('Program created successfully.');
        }
        closeModal();
        fetchPrograms();
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to save program.';
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [validate, form, editing, closeModal, fetchPrograms, toast]
  );

  /* ── Delete ── */
  const confirmDelete = useCallback((program) => {
    setDeleteTarget(program);
  }, []);

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/v1/programs/${deleteTarget.id}`);
      toast.success('Program deleted successfully.');
      setDeleteTarget(null);
      fetchPrograms();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete program.';
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, fetchPrograms, toast]);

  /* ── Row actions ── */
  const renderActions = useCallback(
    (row) => (
      <div className="flex items-center gap-2 justify-end">
        <Button variant="ghost" size="sm" onClick={() => openEditModal(row)}>
          Edit
        </Button>
        <Button variant="danger" size="sm" onClick={() => confirmDelete(row)}>
          Delete
        </Button>
      </div>
    ),
    [openEditModal, confirmDelete]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-semibold text-foreground">Programs</h1>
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
          Add Program
        </Button>
      </div>

      {/* Error alert */}
      {error && (
        <Alert variant="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Data table */}
      <DataTable
        columns={columns}
        data={programs}
        loading={loading}
        emptyMessage="No programs found."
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
        title={editing ? 'Edit Program' : 'Add Program'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            label="Name"
            name="name"
            value={form.name}
            onChange={handleFormChange}
            error={formErrors.name}
            required
            placeholder="Program name"
          />
          <FormField
            label="Description"
            name="description"
            type="textarea"
            value={form.description}
            onChange={handleFormChange}
            placeholder="Optional description"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField
              label="Start Date"
              name="startDate"
              type="date"
              value={form.startDate}
              onChange={handleFormChange}
              error={formErrors.startDate}
              required
            />
            <FormField
              label="End Date"
              name="endDate"
              type="date"
              value={form.endDate}
              onChange={handleFormChange}
              error={formErrors.endDate}
              required
            />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={closeModal} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" loading={submitting} disabled={submitting}>
              {editing ? 'Save Changes' : 'Create Program'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Program"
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
    </div>
  );
}

ProgramsPage.propTypes = {};
