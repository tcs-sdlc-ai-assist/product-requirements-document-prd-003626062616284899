import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import DataTable from '../components/shared/DataTable';
import Button from '../components/shared/Button';
import StatusBadge from '../components/shared/StatusBadge';
import Alert from '../components/shared/Alert';
import FormField from '../components/shared/FormField';
import { useToast } from '../components/shared/Toast';
import ExceptionReviewDrawer from '../components/exceptions/ExceptionReviewDrawer';
import clsx from 'clsx';

/**
 * Format an ISO date string to a short readable locale string.
 * @param {string|null} dateStr
 * @returns {string}
 */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Status filter options */
const STATUS_OPTIONS = [
  { value: '', label: 'All Statuses' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Overridden', label: 'Overridden' },
  { value: 'Rejected', label: 'Rejected' },
];

export default function ExceptionsPage() {
  const toast = useToast();

  /* ── State ── */
  const [exceptions, setExceptions] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /* Drawer state */
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedExceptionId, setSelectedExceptionId] = useState(null);

  /* ── Fetch exceptions ── */
  const fetchExceptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, pageSize };
      if (statusFilter) {
        params.status = statusFilter;
      }
      const response = await api.get('/api/v1/exceptions', { params });
      const data = response.data;
      setExceptions(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load exceptions.';
      setError(msg);
      toast.error(msg);
      setExceptions([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, statusFilter, toast]);

  useEffect(() => {
    fetchExceptions();
  }, [fetchExceptions]);

  /* ── Handlers ── */
  const handlePageChange = useCallback((newPage) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const handleStatusChange = useCallback((e) => {
    setStatusFilter(e.target.value);
    setPage(1);
  }, []);

  const handleReview = useCallback((exception) => {
    setSelectedExceptionId(exception.id);
    setDrawerOpen(true);
  }, []);

  const handleDrawerClose = useCallback(() => {
    setDrawerOpen(false);
    setSelectedExceptionId(null);
  }, []);

  const handleDrawerAction = useCallback(() => {
    fetchExceptions();
  }, [fetchExceptions]);

  /* ── Table columns ── */
  const columns = [
    {
      key: 'evidenceKey',
      label: 'Evidence Key',
      sortable: true,
      render: (value) => (
        <span className="font-mono text-sm">{String(value ?? '')}</span>
      ),
    },
    {
      key: 'exceptionType',
      label: 'Exception Type',
      sortable: true,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (value) => <StatusBadge status={String(value ?? '')} />,
    },
    {
      key: 'slaDeadline',
      label: 'SLA Deadline',
      sortable: true,
      render: (value) => formatDate(value),
    },
    {
      key: 'isOverdue',
      label: 'Is Overdue',
      render: (value) =>
        value ? (
          <span className="inline-flex items-center gap-1 text-error text-sm font-medium">
            <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            Overdue
          </span>
        ) : (
          <span className="text-foreground-muted text-sm">On Track</span>
        ),
    },
    {
      key: 'createdAt',
      label: 'Created At',
      sortable: true,
      render: (value) => formatDate(value),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold text-foreground">Exception Queue</h1>

        {/* Status filter */}
        <div className="w-full sm:w-48">
          <FormField
            name="status-filter"
            type="select"
            value={statusFilter}
            onChange={handleStatusChange}
            options={STATUS_OPTIONS}
            placeholder="Filter by status"
          />
        </div>
      </div>

      {/* Error alert */}
      {error && !loading && (
        <Alert variant="error" onDismiss={() => setError(null)}>
          <p>{error}</p>
          <button
            type="button"
            onClick={fetchExceptions}
            className="mt-1 text-sm font-medium underline hover:no-underline"
          >
            Retry
          </button>
        </Alert>
      )}

      {/* Data table */}
      <DataTable
        columns={columns}
        data={exceptions}
        loading={loading}
        emptyMessage="No exceptions found."
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: handlePageChange,
          onPageSizeChange: handlePageSizeChange,
        }}
        actions={(row) => (
          <Button
            variant="secondary"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleReview(row);
            }}
          >
            Review
          </Button>
        )}
        onRowClick={handleReview}
      />

      {/* Review drawer */}
      <ExceptionReviewDrawer
        isOpen={drawerOpen}
        onClose={handleDrawerClose}
        exceptionId={selectedExceptionId}
        onAction={handleDrawerAction}
      />
    </div>
  );
}
