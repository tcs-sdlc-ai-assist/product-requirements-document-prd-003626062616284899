import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import api from '../../services/api';
import Button from '../shared/Button';
import StatusBadge from '../shared/StatusBadge';
import Skeleton from '../shared/Skeleton';
import Alert from '../shared/Alert';
import { useToast } from '../shared/Toast';

/**
 * Format an ISO date string to a readable locale string.
 * @param {string|null} dateStr
 * @returns {string}
 */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString();
}

/**
 * Compute the human-readable time remaining until a deadline.
 * @param {string} deadline - ISO 8601 date string
 * @returns {{ label: string, isOverdue: boolean }}
 */
function computeCountdown(deadline) {
  if (!deadline) return { label: '—', isOverdue: false };
  const now = Date.now();
  const target = new Date(deadline).getTime();
  const diff = target - now;

  if (diff <= 0) {
    return { label: 'Overdue', isOverdue: true };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);

  return { label: parts.join(' '), isOverdue: false };
}

export default function ExceptionReviewDrawer({ isOpen, onClose, exceptionId, onAction }) {
  const toast = useToast();
  const drawerRef = useRef(null);
  const previousFocusRef = useRef(null);

  const [exception, setException] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [justification, setJustification] = useState('');
  const [reason, setReason] = useState('');
  const [justificationError, setJustificationError] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [countdown, setCountdown] = useState({ label: '—', isOverdue: false });

  const titleId = 'exception-review-drawer-title';

  /* ── Fetch exception details ── */
  const fetchException = useCallback(async () => {
    if (!exceptionId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/api/v1/exceptions/${exceptionId}`);
      setException(response.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load exception details.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [exceptionId]);

  useEffect(() => {
    if (isOpen && exceptionId) {
      fetchException();
      setShowOverrideForm(false);
      setShowRejectForm(false);
      setJustification('');
      setReason('');
      setJustificationError('');
      setReasonError('');
    }
    if (!isOpen) {
      setException(null);
      setError(null);
    }
  }, [isOpen, exceptionId, fetchException]);

  /* ── SLA countdown timer ── */
  useEffect(() => {
    if (!exception?.slaDeadline) return;
    setCountdown(computeCountdown(exception.slaDeadline));
    const interval = setInterval(() => {
      setCountdown(computeCountdown(exception.slaDeadline));
    }, 60000);
    return () => clearInterval(interval);
  }, [exception?.slaDeadline]);

  /* ── Body scroll lock ── */
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  /* ── Focus trap & ESC close ── */
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    },
    [onClose]
  );

  /* ── Save / restore focus ── */
  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement;
      const timer = setTimeout(() => {
        if (drawerRef.current) {
          const firstFocusable = drawerRef.current.querySelector(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          );
          if (firstFocusable) {
            firstFocusable.focus();
          } else {
            drawerRef.current.focus();
          }
        }
      }, 0);
      return () => clearTimeout(timer);
    } else if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  /* ── Action handlers ── */
  const handleApprove = async () => {
    setActionLoading('approve');
    try {
      await api.put(`/api/v1/exceptions/${exceptionId}/approve`);
      toast.success('Exception approved successfully.');
      onAction?.();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to approve exception.';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleOverride = async () => {
    if (justification.length < 10) {
      setJustificationError('Justification must be at least 10 characters.');
      return;
    }
    setJustificationError('');
    setActionLoading('override');
    try {
      await api.put(`/api/v1/exceptions/${exceptionId}/override`, { justification });
      toast.success('Exception overridden successfully.');
      onAction?.();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to override exception.';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (reason.length < 10) {
      setReasonError('Reason must be at least 10 characters.');
      return;
    }
    setReasonError('');
    setActionLoading('reject');
    try {
      await api.put(`/api/v1/exceptions/${exceptionId}/reject`, { reason });
      toast.success('Exception rejected successfully.');
      onAction?.();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to reject exception.';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  if (!isOpen) return null;

  const isPending = exception?.status === 'Pending';

  return (
    <div className="fixed inset-0 z-50" role="presentation">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity duration-150 ease-out"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="fixed inset-y-0 right-0 z-10 flex w-full max-w-md flex-col border-l border-border bg-surface shadow-overlay focus:outline-none animate-slide-in-right"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 id={titleId} className="text-lg font-semibold text-foreground">
            Review Exception
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-foreground-muted hover:bg-surface-raised hover:text-foreground transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Close drawer"
          >
            <svg
              className="h-5 w-5"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading && (
            <div className="space-y-4">
              <Skeleton height="1.25rem" width="60%" />
              <Skeleton height="1rem" width="80%" />
              <Skeleton height="1rem" width="70%" />
              <Skeleton height="1rem" width="50%" />
              <Skeleton height="1rem" width="90%" />
              <Skeleton height="1rem" width="40%" />
            </div>
          )}

          {!loading && error && (
            <Alert variant="error">
              <p>{error}</p>
              <button
                type="button"
                onClick={fetchException}
                className="mt-2 text-sm font-medium underline hover:no-underline"
              >
                Retry
              </button>
            </Alert>
          )}

          {!loading && !error && exception && (
            <div className="space-y-6">
              {/* Detail fields */}
              <dl className="space-y-4">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">Evidence Key</dt>
                  <dd className="mt-1 text-sm text-foreground font-mono">{exception.evidenceKey}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">Exception Type</dt>
                  <dd className="mt-1 text-sm text-foreground">{exception.exceptionType}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">Status</dt>
                  <dd className="mt-1">
                    <StatusBadge status={exception.status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">SLA Deadline</dt>
                  <dd className="mt-1 text-sm text-foreground">{formatDate(exception.slaDeadline)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">SLA Countdown</dt>
                  <dd className={clsx('mt-1 text-sm font-medium', countdown.isOverdue ? 'text-error' : 'text-foreground')}>
                    {countdown.label}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">Created At</dt>
                  <dd className="mt-1 text-sm text-foreground">{formatDate(exception.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">Is Overdue</dt>
                  <dd className="mt-1">
                    {exception.isOverdue ? (
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-error">
                        <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                        </svg>
                        Yes
                      </span>
                    ) : (
                      <span className="text-sm text-foreground-muted">No</span>
                    )}
                  </dd>
                </div>
                {exception.resolvedAt && (
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">Resolved At</dt>
                    <dd className="mt-1 text-sm text-foreground">{formatDate(exception.resolvedAt)}</dd>
                  </div>
                )}
                {exception.justification && (
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">Justification</dt>
                    <dd className="mt-1 text-sm text-foreground">{exception.justification}</dd>
                  </div>
                )}
                {exception.reason && (
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wider text-foreground-muted">Reason</dt>
                    <dd className="mt-1 text-sm text-foreground">{exception.reason}</dd>
                  </div>
                )}
              </dl>

              {/* Action buttons — only when Pending */}
              {isPending && (
                <div className="space-y-4 border-t border-border pt-4">
                  <h3 className="text-sm font-medium text-foreground">Actions</h3>

                  {/* Approve */}
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full bg-success hover:bg-green-700 focus-visible:ring-success"
                    loading={actionLoading === 'approve'}
                    disabled={actionLoading !== null}
                    onClick={handleApprove}
                  >
                    Approve
                  </Button>

                  {/* Override toggle */}
                  {!showOverrideForm ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full border-info text-info hover:bg-info/10"
                      disabled={actionLoading !== null}
                      onClick={() => {
                        setShowOverrideForm(true);
                        setShowRejectForm(false);
                      }}
                    >
                      Override
                    </Button>
                  ) : (
                    <div className="space-y-2 rounded border border-border p-3">
                      <label htmlFor="override-justification" className="text-sm font-medium text-foreground">
                        Justification <span className="text-error" aria-hidden="true">*</span>
                      </label>
                      <textarea
                        id="override-justification"
                        value={justification}
                        onChange={(e) => {
                          setJustification(e.target.value);
                          if (e.target.value.length >= 10) setJustificationError('');
                        }}
                        rows={3}
                        placeholder="Enter justification (min 10 characters)…"
                        aria-required="true"
                        aria-invalid={justificationError ? true : undefined}
                        aria-describedby={justificationError ? 'override-justification-error' : undefined}
                        className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted transition-colors duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                      />
                      {justificationError && (
                        <p id="override-justification-error" role="alert" className="text-xs text-error">
                          {justificationError}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          className="bg-info hover:bg-blue-700 focus-visible:ring-info"
                          loading={actionLoading === 'override'}
                          disabled={actionLoading !== null}
                          onClick={handleOverride}
                        >
                          Submit Override
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={actionLoading !== null}
                          onClick={() => {
                            setShowOverrideForm(false);
                            setJustification('');
                            setJustificationError('');
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Reject toggle */}
                  {!showRejectForm ? (
                    <Button
                      variant="danger"
                      size="sm"
                      className="w-full"
                      disabled={actionLoading !== null}
                      onClick={() => {
                        setShowRejectForm(true);
                        setShowOverrideForm(false);
                      }}
                    >
                      Reject
                    </Button>
                  ) : (
                    <div className="space-y-2 rounded border border-border p-3">
                      <label htmlFor="reject-reason" className="text-sm font-medium text-foreground">
                        Reason <span className="text-error" aria-hidden="true">*</span>
                      </label>
                      <textarea
                        id="reject-reason"
                        value={reason}
                        onChange={(e) => {
                          setReason(e.target.value);
                          if (e.target.value.length >= 10) setReasonError('');
                        }}
                        rows={3}
                        placeholder="Enter reason for rejection (min 10 characters)…"
                        aria-required="true"
                        aria-invalid={reasonError ? true : undefined}
                        aria-describedby={reasonError ? 'reject-reason-error' : undefined}
                        className="w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted transition-colors duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
                      />
                      {reasonError && (
                        <p id="reject-reason-error" role="alert" className="text-xs text-error">
                          {reasonError}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant="danger"
                          size="sm"
                          loading={actionLoading === 'reject'}
                          disabled={actionLoading !== null}
                          onClick={handleReject}
                        >
                          Submit Rejection
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={actionLoading !== null}
                          onClick={() => {
                            setShowRejectForm(false);
                            setReason('');
                            setReasonError('');
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Slide-in animation style (injected once) */}
      <style>{`
        @keyframes slide-in-right {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
        .animate-slide-in-right {
          animation: slide-in-right 180ms ease-out;
        }
        @media (prefers-reduced-motion: reduce) {
          .animate-slide-in-right {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}

ExceptionReviewDrawer.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  exceptionId: PropTypes.number,
  onAction: PropTypes.func,
};
