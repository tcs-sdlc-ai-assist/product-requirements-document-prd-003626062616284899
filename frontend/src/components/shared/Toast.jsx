import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';

/* ── Context ── */
const ToastContext = createContext(null);

/* ── Variant styles (desaturated, small tonal) ── */
const variantStyles = {
  success: 'border-success/40 bg-success-background text-success-foreground',
  error: 'border-error/40 bg-error-background text-error-foreground',
  warning: 'border-warning/40 bg-warning-background text-warning-foreground',
  info: 'border-info/40 bg-info-background text-info-foreground',
};

const variantIcons = {
  success: (
    <svg className="h-5 w-5 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  error: (
    <svg className="h-5 w-5 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
  ),
  warning: (
    <svg className="h-5 w-5 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  ),
  info: (
    <svg className="h-5 w-5 shrink-0" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
    </svg>
  ),
};

let toastIdCounter = 0;

/* ── Single toast item ── */
function ToastItem({ toast, onDismiss }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    /* Trigger slide-in on mount */
    const frame = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const handleDismiss = useCallback(() => {
    setVisible(false);
    setTimeout(() => onDismiss(toast.id), 180);
  }, [onDismiss, toast.id]);

  /* Auto-dismiss */
  useEffect(() => {
    const timer = setTimeout(handleDismiss, toast.duration ?? 5000);
    return () => clearTimeout(timer);
  }, [handleDismiss, toast.duration]);

  return (
    <div
      role="status"
      className={clsx(
        'flex items-start gap-3 rounded border px-4 py-3 shadow-overlay text-sm',
        'transition-all duration-180 ease-out',
        visible ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0',
        variantStyles[toast.variant] ?? variantStyles.info
      )}
    >
      {variantIcons[toast.variant] ?? variantIcons.info}
      <p className="flex-1 leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={handleDismiss}
        className="shrink-0 p-0.5 opacity-60 hover:opacity-100 transition-opacity duration-150 ease-out"
        aria-label="Dismiss notification"
      >
        <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

ToastItem.propTypes = {
  toast: PropTypes.shape({
    id: PropTypes.number.isRequired,
    variant: PropTypes.oneOf(['success', 'error', 'warning', 'info']),
    message: PropTypes.string.isRequired,
    duration: PropTypes.number,
  }).isRequired,
  onDismiss: PropTypes.func.isRequired,
};

/* ── Provider ── */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const toastsRef = useRef(toasts);
  toastsRef.current = toasts;

  const addToast = useCallback((variant, message, duration) => {
    const id = ++toastIdCounter;
    setToasts((prev) => [...prev, { id, variant, message, duration }]);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const contextValue = useRef({ addToast, removeToast });
  contextValue.current = { addToast, removeToast };

  return (
    <ToastContext.Provider value={contextValue.current}>
      {children}
      {/* Toast container */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} onDismiss={removeToast} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

ToastProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/* ── Hook ── */
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }

  return {
    success: (message, duration) => ctx.addToast('success', message, duration),
    error: (message, duration) => ctx.addToast('error', message, duration),
    warning: (message, duration) => ctx.addToast('warning', message, duration),
    info: (message, duration) => ctx.addToast('info', message, duration),
    dismiss: ctx.removeToast,
  };
}
