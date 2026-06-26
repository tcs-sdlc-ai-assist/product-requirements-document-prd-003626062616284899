import { useState, useCallback } from 'react';
import api from '../services/api';
import { useToast } from '../components/shared/Toast';
import Card from '../components/shared/Card';
import FormField from '../components/shared/FormField';
import Button from '../components/shared/Button';

/* ── Entity options ── */
const ENTITY_OPTIONS = [
  { value: 'programs', label: 'Programs' },
  { value: 'policies', label: 'Policies' },
  { value: 'evidence', label: 'Evidence' },
  { value: 'exceptions', label: 'Exceptions' },
  { value: 'auditlogs', label: 'Audit Logs' },
];

/* ── Format options ── */
const FORMAT_OPTIONS = [
  { value: 'csv', label: 'CSV' },
  { value: 'json', label: 'JSON' },
];

/* ── MIME type lookup ── */
const MIME_MAP = {
  csv: 'text/csv',
  json: 'application/json',
};

export default function ExportPage() {
  const [entity, setEntity] = useState('programs');
  const [format, setFormat] = useState('csv');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  /**
   * Handle the export form submission.
   * Sends a POST to /api/v1/export with blob responseType,
   * then triggers a file download in the browser.
   */
  const handleExport = useCallback(
    async (e) => {
      e.preventDefault();
      setLoading(true);
      try {
        const res = await api.post(
          '/api/v1/export',
          { entity, format },
          { responseType: 'blob' }
        );

        /* Determine filename from Content-Disposition header or build a default */
        const disposition = res.headers?.['content-disposition'] ?? '';
        let filename = `${entity}-export.${format}`;
        const match = disposition.match(/filename[^;=\n]*=["']?([^"';\n]+)/);
        if (match?.[1]) {
          filename = match[1];
        }

        /* Create a blob URL and trigger download */
        const mimeType = MIME_MAP[format] ?? 'application/octet-stream';
        const blob = new Blob([res.data], { type: mimeType });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        toast.success(`${entity} exported as ${format.toUpperCase()} successfully.`);
      } catch (err) {
        const msg = err.response?.data?.message || 'Export failed. Please try again.';
        toast.error(msg);
      } finally {
        setLoading(false);
      }
    },
    [entity, format, toast]
  );

  return (
    <div className="space-y-6">
      {/* Page title */}
      <div>
        <h1 className="text-xl font-semibold text-foreground">Export Data</h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Download your compliance data in CSV or JSON format.
        </p>
      </div>

      {/* Export form card — centered, max-width constrained */}
      <div className="mx-auto max-w-lg">
        <Card>
          <form onSubmit={handleExport} className="space-y-5">
            {/* Entity select */}
            <FormField
              label="Entity"
              name="entity"
              type="select"
              value={entity}
              onChange={(e) => setEntity(e.target.value)}
              options={ENTITY_OPTIONS}
              required
            />

            {/* Format select */}
            <FormField
              label="Format"
              name="format"
              type="select"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              options={FORMAT_OPTIONS}
              required
            />

            {/* Export button */}
            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                loading={loading}
                disabled={loading}
                className="w-full"
              >
                {loading ? 'Exporting…' : 'Export'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
