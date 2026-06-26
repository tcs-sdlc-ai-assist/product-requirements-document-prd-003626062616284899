import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import api from '../../services/api';
import { useToast } from '../shared/Toast';
import Modal from '../shared/Modal';
import Button from '../shared/Button';
import FormField from '../shared/FormField';
import Alert from '../shared/Alert';

/**
 * Parse raw CSV text into an array of row objects.
 * Uses the first line as headers.
 * @param {string} text - Raw CSV content
 * @returns {{ headers: string[], rows: Record<string, string>[] }}
 */
function parseCsv(text) {
  if (!text || !text.trim()) return { headers: [], rows: [] };
  const lines = text.trim().split(/\r?\n/);
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = lines[0].split(',').map((h) => h.trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim());
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] ?? '';
    });
    rows.push(row);
  }
  return { headers, rows };
}

export default function EvidenceUploadModal({ isOpen, onClose, onSuccess }) {
  const toast = useToast();
  const fileInputRef = useRef(null);

  /* ── Form state ── */
  const [programId, setProgramId] = useState('');
  const [policyId, setPolicyId] = useState('');
  const [csvData, setCsvData] = useState('');
  const [errors, setErrors] = useState({});

  /* ── Dropdown data ── */
  const [programs, setPrograms] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loadingDropdowns, setLoadingDropdowns] = useState(false);

  /* ── Submission state ── */
  const [submitting, setSubmitting] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  /* ── Drag state ── */
  const [dragging, setDragging] = useState(false);

  /* ── Reset form when modal opens/closes ── */
  useEffect(() => {
    if (isOpen) {
      setProgramId('');
      setPolicyId('');
      setCsvData('');
      setErrors({});
      setUploadResult(null);
      setDragging(false);
    }
  }, [isOpen]);

  /* ── Fetch programs ── */
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    async function fetchPrograms() {
      setLoadingDropdowns(true);
      try {
        const res = await api.get('/api/v1/programs', { params: { page: 1, pageSize: 50 } });
        if (!cancelled) {
          setPrograms(res.data?.items ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error('Failed to load programs.');
        }
      } finally {
        if (!cancelled) setLoadingDropdowns(false);
      }
    }
    fetchPrograms();
    return () => { cancelled = true; };
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Fetch policies filtered by selected program ── */
  useEffect(() => {
    if (!isOpen || !programId) {
      setPolicies([]);
      return;
    }
    let cancelled = false;
    async function fetchPolicies() {
      try {
        const res = await api.get('/api/v1/policies', {
          params: { page: 1, pageSize: 50, programId: Number(programId) },
        });
        if (!cancelled) {
          setPolicies(res.data?.items ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error('Failed to load policies.');
        }
      }
    }
    fetchPolicies();
    return () => { cancelled = true; };
  }, [isOpen, programId]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Clear policy when program changes ── */
  useEffect(() => {
    setPolicyId('');
  }, [programId]);

  /* ── CSV preview ── */
  const preview = useMemo(() => {
    const { headers, rows } = parseCsv(csvData);
    return { headers, rows: rows.slice(0, 5), totalRows: rows.length };
  }, [csvData]);

  /* ── File read handler ── */
  const handleFileRead = useCallback((file) => {
    if (!file) return;
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      toast.warning('Please upload a CSV file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === 'string') {
        setCsvData(text);
      }
    };
    reader.onerror = () => {
      toast.error('Failed to read file.');
    };
    reader.readAsText(file);
  }, [toast]);

  /* ── File input change ── */
  const handleFileChange = useCallback(
    (e) => {
      const file = e.target?.files?.[0];
      handleFileRead(file);
      if (e.target) e.target.value = '';
    },
    [handleFileRead]
  );

  /* ── Drag & drop handlers ── */
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDragging(false);
      const file = e.dataTransfer?.files?.[0];
      handleFileRead(file);
    },
    [handleFileRead]
  );

  /* ── Validation ── */
  const validate = useCallback(() => {
    const newErrors = {};
    if (!programId) newErrors.programId = 'Program is required.';
    if (!policyId) newErrors.policyId = 'Policy is required.';
    if (!csvData.trim()) newErrors.csvData = 'CSV data is required.';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [programId, policyId, csvData]);

  /* ── Submit ── */
  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (!validate()) return;

      setSubmitting(true);
      setUploadResult(null);
      try {
        const res = await api.post('/api/v1/evidence/upload', {
          programId: Number(programId),
          policyId: Number(policyId),
          csvData,
        });
        const result = res.data ?? {};
        setUploadResult(result);
        toast.success(
          `Uploaded ${result.uploaded ?? 0} evidence item(s). ${result.duplicates ?? 0} duplicate(s) skipped.`
        );
        if (onSuccess) {
          onSuccess();
        }
      } catch (err) {
        const msg = err.response?.data?.message || 'Upload failed. Please try again.';
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [validate, programId, policyId, csvData, onSuccess, toast]
  );

  /* ── Dropdown options ── */
  const programOptions = useMemo(
    () => programs.map((p) => ({ value: String(p.id), label: p.name })),
    [programs]
  );

  const policyOptions = useMemo(
    () => policies.map((p) => ({ value: String(p.id), label: p.name })),
    [policies]
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Upload Evidence" size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* ── Upload result ── */}
        {uploadResult && (
          <Alert variant="success" onDismiss={() => setUploadResult(null)}>
            <p>
              <span className="font-medium">{uploadResult.uploaded ?? 0}</span> evidence item(s) uploaded.{' '}
              <span className="font-medium">{uploadResult.duplicates ?? 0}</span> duplicate(s) skipped.
            </p>
          </Alert>
        )}

        {/* ── Program select ── */}
        <FormField
          label="Program"
          name="uploadProgram"
          type="select"
          value={programId}
          onChange={(e) => setProgramId(e.target.value)}
          placeholder="Select a program"
          options={programOptions}
          required
          error={errors.programId}
          disabled={loadingDropdowns}
        />

        {/* ── Policy select ── */}
        <FormField
          label="Policy"
          name="uploadPolicy"
          type="select"
          value={policyId}
          onChange={(e) => setPolicyId(e.target.value)}
          placeholder={programId ? 'Select a policy' : 'Select a program first'}
          options={policyOptions}
          required
          error={errors.policyId}
          disabled={!programId || loadingDropdowns}
        />

        {/* ── CSV data textarea ── */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="csvData" className="text-sm font-medium text-foreground">
            CSV Data
            <span className="ml-1 text-error" aria-hidden="true">*</span>
          </label>
          <textarea
            id="csvData"
            name="csvData"
            value={csvData}
            onChange={(e) => setCsvData(e.target.value)}
            placeholder={"evidenceKey,field1,field2,field3\nEV-001,value1,value2,value3\nEV-002,value1,value2,value3"}
            rows={6}
            aria-required="true"
            aria-invalid={errors.csvData ? true : undefined}
            aria-describedby={errors.csvData ? 'csvData-error' : undefined}
            className={clsx(
              'w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground font-mono',
              'placeholder:text-foreground-muted transition-colors duration-150 ease-out',
              'focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent',
              'disabled:cursor-not-allowed disabled:opacity-50',
              errors.csvData && 'border-error focus:ring-error'
            )}
          />
          {errors.csvData && (
            <p id="csvData-error" role="alert" className="text-xs text-error">
              {errors.csvData}
            </p>
          )}
        </div>

        {/* ── Drag & drop area ── */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className={clsx(
            'flex flex-col items-center justify-center gap-2 rounded border-2 border-dashed px-4 py-6 cursor-pointer',
            'transition-colors duration-150 ease-out text-center',
            dragging
              ? 'border-primary-500 bg-primary-600/5'
              : 'border-border hover:border-foreground-muted hover:bg-surface-raised'
          )}
        >
          <svg
            className="h-8 w-8 text-foreground-muted"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
          </svg>
          <p className="text-sm text-foreground-muted">
            <span className="font-medium text-primary-600">Click to upload</span> or drag and drop a CSV file
          </p>
          <p className="text-xs text-foreground-muted">CSV files only</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="sr-only"
            tabIndex={-1}
            aria-label="Upload CSV file"
          />
        </div>

        {/* ── CSV preview ── */}
        {preview.headers.length > 0 && preview.rows.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">
              Preview{' '}
              <span className="font-normal text-foreground-muted">
                (showing {preview.rows.length} of {preview.totalRows} row{preview.totalRows !== 1 ? 's' : ''})
              </span>
            </p>
            <div className="overflow-x-auto rounded border border-border">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-border">
                    {preview.headers.map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-3 py-2 font-medium uppercase tracking-wider text-foreground-muted whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row, idx) => (
                    <tr key={idx} className="border-b border-border last:border-b-0">
                      {preview.headers.map((h) => (
                        <td key={h} className="px-3 py-2 text-foreground whitespace-nowrap">
                          {String(row[h] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Actions ── */}
        <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting} disabled={submitting}>
            Upload
          </Button>
        </div>
      </form>
    </Modal>
  );
}

EvidenceUploadModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSuccess: PropTypes.func,
};
