import { useState, useEffect, useCallback, useRef } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import clsx from 'clsx';
import api from '../services/api';
import Card from '../components/shared/Card';
import StatusBadge from '../components/shared/StatusBadge';
import Skeleton from '../components/shared/Skeleton';
import DataTable from '../components/shared/DataTable';
import Alert from '../components/shared/Alert';

/* ── Refresh interval (ms) ── */
const REFRESH_INTERVAL = 60_000;

/* ── Metric card icons (outline, 1.5px stroke, currentColor) ── */
const icons = {
  compliance: (
    <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  evidence: (
    <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  ),
  pending: (
    <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  breach: (
    <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  ),
};

/* ── Compliance rate color helper ── */
function complianceColor(rate) {
  if (rate > 80) return 'text-success';
  if (rate >= 50) return 'text-warning';
  return 'text-error';
}

/* ── Format month label (2025-01 → Jan) ── */
function formatMonth(monthStr) {
  const [year, month] = monthStr.split('-');
  const date = new Date(Number(year), Number(month) - 1);
  return date.toLocaleString('default', { month: 'short' });
}

/* ── Format date for table display ── */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/* ── Backlog table columns ── */
const backlogColumns = [
  { key: 'evidenceKey', label: 'Evidence Key', sortable: true },
  { key: 'exceptionType', label: 'Exception Type', sortable: true },
  {
    key: 'status',
    label: 'Status',
    sortable: true,
    render: (value) => <StatusBadge status={value} />,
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
    sortable: true,
    render: (value) => (
      <span className={clsx('text-xs font-medium', value ? 'text-error' : 'text-foreground-muted')}>
        {value ? 'Yes' : 'No'}
      </span>
    ),
  },
];

/* ── Custom recharts tooltip ── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded border border-border bg-surface px-3 py-2 text-xs shadow-overlay">
      <p className="font-medium text-foreground">{label}</p>
      <p className="text-foreground-muted">
        Exceptions: <span className="font-medium text-foreground">{payload[0].value}</span>
      </p>
    </div>
  );
}

/* ── Metric card skeleton ── */
function MetricCardSkeleton() {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton width="5rem" height="0.75rem" />
          <Skeleton width="4rem" height="2rem" />
        </div>
        <Skeleton width="2.5rem" height="2.5rem" rounded />
      </div>
    </Card>
  );
}

/* ── Chart skeleton ── */
function ChartSkeleton() {
  return (
    <Card header="Exception Trends">
      <div className="flex items-end gap-3 h-64">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex-1 flex flex-col justify-end h-full">
            <Skeleton
              height={`${30 + Math.random() * 50}%`}
              className="w-full"
            />
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ── Single metric card ── */
function MetricCard({ label, value, icon, valueClassName }) {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-foreground-muted">
            {label}
          </p>
          <p className={clsx('mt-1 text-3xl font-semibold', valueClassName || 'text-foreground')}>
            {value}
          </p>
        </div>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-raised text-foreground-muted">
          {icon}
        </div>
      </div>
    </Card>
  );
}

/* ══════════════════════════════════════════════════════════════════
   DashboardPage
   ══════════════════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const [metrics, setMetrics] = useState(null);
  const [backlog, setBacklog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  /* ── Fetch dashboard data ── */
  const fetchData = useCallback(async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      setError(null);

      const [metricsRes, backlogRes] = await Promise.all([
        api.get('/api/v1/dashboard/metrics'),
        api.get('/api/v1/dashboard/backlog'),
      ]);

      setMetrics(metricsRes.data);
      setBacklog(backlogRes.data?.items ?? []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load dashboard data.');
    } finally {
      if (isInitial) setLoading(false);
    }
  }, []);

  /* ── Mount + auto-refresh ── */
  useEffect(() => {
    fetchData(true);

    intervalRef.current = setInterval(() => {
      fetchData(false);
    }, REFRESH_INTERVAL);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchData]);

  /* ── Chart data with formatted labels ── */
  const chartData = (metrics?.exceptionTrends ?? []).map((item) => ({
    name: formatMonth(item.month),
    count: item.count,
  }));

  return (
    <div className="space-y-8">
      {/* Page title */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Compliance overview and exception backlog
        </p>
      </div>

      {/* Error alert */}
      {error && (
        <Alert variant="error" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* ── Top row: metric cards ── */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
        </div>
      ) : metrics ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Compliance Rate"
            value={`${metrics.complianceRate.toFixed(1)}%`}
            icon={icons.compliance}
            valueClassName={complianceColor(metrics.complianceRate)}
          />
          <MetricCard
            label="Total Evidence"
            value={metrics.totalEvidence}
            icon={icons.evidence}
          />
          <MetricCard
            label="Pending Exceptions"
            value={metrics.pendingExceptions}
            icon={icons.pending}
          />
          <MetricCard
            label="SLA Breaches"
            value={metrics.slaBreaches}
            icon={icons.breach}
            valueClassName={metrics.slaBreaches > 0 ? 'text-error' : 'text-foreground'}
          />
        </div>
      ) : null}

      {/* ── Middle section: Exception Trends chart ── */}
      {loading ? (
        <ChartSkeleton />
      ) : chartData.length > 0 ? (
        <Card header="Exception Trends">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="none" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'var(--tw-foreground-muted, #6b7280)' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: 'var(--tw-foreground-muted, #6b7280)' }}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
                <Bar
                  dataKey="count"
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      ) : null}

      {/* ── Bottom section: Exception Backlog table ── */}
      <Card header="Exception Backlog" padding={false}>
        <DataTable
          columns={backlogColumns}
          data={backlog}
          loading={loading}
          emptyMessage="No pending exceptions in the backlog."
        />
      </Card>
    </div>
  );
}
