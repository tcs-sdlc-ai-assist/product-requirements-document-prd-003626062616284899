import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import DataTable from '../components/shared/DataTable';
import Alert from '../components/shared/Alert';

/* ── Entity filter options ── */
const ENTITY_OPTIONS = [
  { value: '', label: 'All Entities' },
  { value: 'Programs', label: 'Programs' },
  { value: 'Policies', label: 'Policies' },
  { value: 'Evidence', label: 'Evidence' },
  { value: 'Exceptions', label: 'Exceptions' },
];

/**
 * Truncate a string to a max length with an ellipsis.
 * @param {string} str
 * @param {number} max
 * @returns {string}
 */
function truncate(str, max = 60) {
  if (!str) return '—';
  if (typeof str === 'object') {
    try {
      const serialized = JSON.stringify(str);
      return serialized.length > max ? serialized.slice(0, max) + '…' : serialized;
    } catch {
      return '—';
    }
  }
  return str.length > max ? str.slice(0, max) + '…' : str;
}

/**
 * Format an ISO datetime to a readable locale datetime.
 * @param {string} isoString
 * @returns {string}
 */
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

/* ── Table columns ── */
const columns = [
  { key: 'entity', label: 'Entity', sortable: true },
  { key: 'entityId', label: 'Entity ID', sortable: false },
  { key: 'action', label: 'Action', sortable: true },
  { key: 'userId', label: 'User ID', sortable: false },
  {
    key: 'timestamp',
    label: 'Timestamp',
    sortable: true,
    render: (val) => (
      <span className="text-foreground-muted">{formatDateTime(val)}</span>
    ),
  },
  {
    key: 'details',
    label: 'Details',
    sortable: false,
    render: (val) => (
      <span className="text-foreground-muted" title={typeof val === 'string' ? val : ''}>
        {truncate(val, 50)}
      </span>
    ),
  },
];

export default function AuditLogPage() {
  /* ── State ── */
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [entityFilter, setEntityFilter] = useState('');

  /* ── Fetch audit logs ── */
  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, pageSize };
      if (entityFilter) {
        params.entity = entityFilter;
      }
      const res = await api.get('/api/v1/auditlogs', { params });
      const data = res.data;
      setLogs(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load audit logs.';
      setError(msg);
      setLogs([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, entityFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  /* ── Handlers ── */
  const handlePageChange = useCallback((p) => setPage(p), []);

  const handlePageSizeChange = useCallback((size) => {
    setPageSize(size);
    setPage(1);
  }, []);

  const handleEntityFilter = useCallback((e) => {
    setEntityFilter(e.target.value);
    setPage(1);
  }, []);

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-xl font-semibold text-foreground">Audit Log</h1>
        <p className="mt-1 text-sm text-foreground-muted">
          View a read-only log of all system actions.
        </p>
      </div>

      {/* Error alert */}
      {error && (
        <Alert variant="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Entity filter */}
      <div className="flex items-center gap-3">
        <label htmlFor="entity-filter" className="text-sm font-medium text-foreground">
          Filter by entity
        </label>
        <select
          id="entity-filter"
          value={entityFilter}
          onChange={handleEntityFilter}
          className="rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-colors duration-150 ease-out"
        >
          {ENTITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Data table */}
      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        emptyMessage="No audit log entries found."
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: handlePageChange,
          onPageSizeChange: handlePageSizeChange,
        }}
      />
    </div>
  );
}
