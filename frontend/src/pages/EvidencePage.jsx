import { useState, useEffect, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import api from '../services/api';
import { useToast } from '../components/shared/Toast';
import DataTable from '../components/shared/DataTable';
import Button from '../components/shared/Button';
import Card from '../components/shared/Card';
import FormField from '../components/shared/FormField';
import StatusBadge from '../components/shared/StatusBadge';
import Alert from '../components/shared/Alert';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import EvidenceUploadModal from '../components/evidence/EvidenceUploadModal';

/* ── Checkbox column header ── */
function SelectAllCheckbox({ checked, indeterminate, onChange }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      ref={(el) => {
        if (el) el.indeterminate = indeterminate;
      }}
      onChange={onChange}
      className="h-4 w-4 rounded border-border text-primary-600 focus:ring-ring"
      aria-label="Select all rows"
    />
  );
}

SelectAllCheckbox.propTypes = {
  checked: PropTypes.bool.isRequired,
  indeterminate: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
};

/* ── Row checkbox ── */
function RowCheckbox({ checked, onChange, label }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="h-4 w-4 rounded border-border text-primary-600 focus:ring-ring"
      aria-label={label}
    />
  );
}

RowCheckbox.propTypes = {
  checked: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
  label: PropTypes.string.isRequired,
};

export default function EvidencePage() {
  const toast = useToast();

  /* ── Pagination state ── */
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  /* ── Data state ── */
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /* ── Filter state ── */
  const [programFilter, setProgramFilter] = useState('');
  const [policyFilter, setPolicyFilter] = useState('');
  const [validatedFilter, setValidatedFilter] = useState('');

  /* ── Dropdown data ── */
  const [programs, setPrograms] = useState([]);
  const [policies, setPolicies] = useState([]);

  /* ── Selection state ── */
  const [selectedIds, setSelectedIds] = useState(new Set());

  /* ── Validation state ── */
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);

  /* ── Upload modal ── */
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  /* ── Fetch programs for filter dropdown ── */
  useEffect(() => {
    let cancelled = false;
    async function fetchPrograms() {
      try {
        const res = await api.get('/api/v1/programs', { params: { page: 1, pageSize: 50 } });
        if (!cancelled) {
          setPrograms(res.data?.items ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error('Failed to load programs for filter.');
        }
      }
    }
    fetchPrograms();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Fetch policies for filter dropdown (filtered by selected program) ── */
  useEffect(() => {
    let cancelled = false;
    async function fetchPolicies() {
      try {
        const params = { page: 1, pageSize: 50 };
        if (programFilter) {
          params.programId = Number(programFilter);
        }
        const res = await api.get('/api/v1/policies', { params });
        if (!cancelled) {
          setPolicies(res.data?.items ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error('Failed to load policies for filter.');
        }
      }
    }
    fetchPolicies();
    return () => { cancelled = true; };
  }, [programFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Fetch evidence ── */
  const fetchEvidence = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, pageSize };
      if (programFilter) params.programId = Number(programFilter);
      if (policyFilter) params.policyId = Number(policyFilter);
      if (validatedFilter !== '') params.validated = validatedFilter === 'true';

      const res = await api.get('/api/v1/evidence', { params });
      const data = res.data ?? {};
      setEvidence(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load evidence.';
      setError(msg);
      setEvidence([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, programFilter, policyFilter, validatedFilter]);

  useEffect(() => {
    fetchEvidence();
  }, [fetchEvidence]);

  /* ── Clear selection when filters or page change ── */
  useEffect(() => {
    setSelectedIds(new Set());
  }, [page, pageSize, programFilter, policyFilter, validatedFilter]);

  /* ── Selection helpers ── */
  const allSelected = evidence.length > 0 && evidence.every((e) => selectedIds.has(e.id));
  const someSelected = evidence.some((e) => selectedIds.has(e.id));

  const handleSelectAll = useCallback(() => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(evidence.map((e) => e.id)));
    }
  }, [allSelected, evidence]);

  const handleSelectRow = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  /* ── Validate selected ── */
  const handleValidate = useCallback(async () => {
    if (selectedIds.size === 0) return;
    setValidating(true);
    setValidationResult(null);
    try {
      const res = await api.post('/api/v1/evidence/validate', {
        evidenceIds: Array.from(selectedIds),
      });
      const result = res.data ?? {};
      setValidationResult(result);
      toast.success(
        `Validated ${result.validated ?? 0} evidence item(s). ${result.exceptionsCreated ?? 0} exception(s) created.`
      );
      setSelectedIds(new Set());
      fetchEvidence();
    } catch (err) {
      const msg = err.response?.data?.message || 'Validation failed.';
      toast.error(msg);
    } finally {
      setValidating(false);
    }
  }, [selectedIds, fetchEvidence, toast]);

  /* ── Upload success callback ── */
  const handleUploadSuccess = useCallback(() => {
    setUploadModalOpen(false);
    setPage(1);
    fetchEvidence();
  }, [fetchEvidence]);

  /* ── Filter change handlers ── */
  const handleProgramFilterChange = useCallback((e) => {
    setProgramFilter(e.target.value);
    setPolicyFilter('');
    setPage(1);
  }, []);

  const handlePolicyFilterChange = useCallback((e) => {
    setPolicyFilter(e.target.value);
    setPage(1);
  }, []);

  const handleValidatedFilterChange = useCallback((e) => {
    setValidatedFilter(e.target.value);
    setPage(1);
  }, []);

  /* ── Page change handlers ── */
  const handlePageChange = useCallback((newPage) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  /* ── Format date ── */
  const formatDate = useCallback((dateStr) => {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  }, []);

  /* ── Build program name lookup ── */
  const programNameMap = useMemo(() => {
    const map = {};
    programs.forEach((p) => { map[p.id] = p.name; });
    return map;
  }, [programs]);

  /* ── Table columns ── */
  const columns = useMemo(
    () => [
      {
        key: '_select',
        label: '',
        render: (_val, row) => (
          <RowCheckbox
            checked={selectedIds.has(row.id)}
            onChange={() => handleSelectRow(row.id)}
            label={`Select evidence ${row.evidenceKey || row.id}`}
          />
        ),
      },
      {
        key: 'evidenceKey',
        label: 'Evidence Key',
        sortable: true,
      },
      {
        key: 'programId',
        label: 'Program',
        render: (val) => programNameMap[val] || String(val ?? ''),
      },
      {
        key: 'policyId',
        label: 'Policy',
        render: (val) => {
          const policy = policies.find((p) => p.id === val);
          return policy ? policy.name : String(val ?? '');
        },
      },
      {
        key: 'validated',
        label: 'Validated',
        render: (val) => (
          <StatusBadge status={val ? 'Approved' : 'Pending'} className={val ? '' : ''} />
        ),
      },
      {
        key: 'validationScore',
        label: 'Validation Score',
        sortable: true,
        render: (val) => (val != null ? `${(val * 100).toFixed(1)}%` : '—'),
      },
      {
        key: 'uploadedBy',
        label: 'Uploaded By',
      },
      {
        key: 'uploadedAt',
        label: 'Uploaded At',
        sortable: true,
        render: (val) => formatDate(val),
      },
    ],
    [selectedIds, handleSelectRow, programNameMap, policies, formatDate]
  );

  /* ── Filter dropdown options ── */
  const programOptions = useMemo(
    () => programs.map((p) => ({ value: String(p.id), label: p.name })),
    [programs]
  );

  const policyOptions = useMemo(
    () => policies.map((p) => ({ value: String(p.id), label: p.name })),
    [policies]
  );

  const validatedOptions = useMemo(
    () => [
      { value: 'true', label: 'Yes' },
      { value: 'false', label: 'No' },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-semibold text-foreground">Evidence</h1>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={handleValidate}
            disabled={selectedIds.size === 0}
            loading={validating}
          >
            Validate Selected
            {selectedIds.size > 0 && (
              <span className="ml-1 inline-flex items-center justify-center rounded-full bg-primary-600 px-2 py-0.5 text-xs font-medium text-white">
                {selectedIds.size}
              </span>
            )}
          </Button>
          <Button variant="primary" onClick={() => setUploadModalOpen(true)}>
            <svg
              className="h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            Upload Evidence
          </Button>
        </div>
      </div>

      {/* ── Validation result alert ── */}
      {validationResult && (
        <Alert
          variant="success"
          onDismiss={() => setValidationResult(null)}
        >
          <p>
            <span className="font-medium">{validationResult.validated ?? 0}</span> evidence item(s) validated.{' '}
            <span className="font-medium">{validationResult.exceptionsCreated ?? 0}</span> exception(s) created.
          </p>
        </Alert>
      )}

      {/* ── Error alert ── */}
      {error && (
        <Alert variant="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* ── Filters ── */}
      <Card padding={true}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField
            label="Program"
            name="programFilter"
            type="select"
            value={programFilter}
            onChange={handleProgramFilterChange}
            placeholder="All Programs"
            options={programOptions}
          />
          <FormField
            label="Policy"
            name="policyFilter"
            type="select"
            value={policyFilter}
            onChange={handlePolicyFilterChange}
            placeholder="All Policies"
            options={policyOptions}
          />
          <FormField
            label="Validated"
            name="validatedFilter"
            type="select"
            value={validatedFilter}
            onChange={handleValidatedFilterChange}
            placeholder="All"
            options={validatedOptions}
          />
        </div>
      </Card>

      {/* ── Select-all header row ── */}
      {evidence.length > 0 && !loading && (
        <div className="flex items-center gap-3 text-sm text-foreground-muted">
          <SelectAllCheckbox
            checked={allSelected}
            indeterminate={someSelected && !allSelected}
            onChange={handleSelectAll}
          />
          <span>
            {selectedIds.size > 0
              ? `${selectedIds.size} of ${evidence.length} selected`
              : 'Select all on this page'}
          </span>
        </div>
      )}

      {/* ── Data table ── */}
      <DataTable
        columns={columns}
        data={evidence}
        loading={loading}
        emptyMessage="No evidence records found."
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: handlePageChange,
          onPageSizeChange: handlePageSizeChange,
        }}
      />

      {/* ── Upload modal ── */}
      <EvidenceUploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onSuccess={handleUploadSuccess}
      />
    </div>
  );
}
