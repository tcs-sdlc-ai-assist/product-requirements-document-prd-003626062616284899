import PropTypes from 'prop-types';
import clsx from 'clsx';

const statusVariants = {
  Pending: 'bg-warning/10 text-warning',
  Approved: 'bg-success/10 text-success',
  Overridden: 'bg-info/10 text-info',
  Rejected: 'bg-error/10 text-error',
};

const defaultVariant = 'bg-foreground-muted/10 text-foreground-muted';

export default function StatusBadge({ status, className }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        statusVariants[status] || defaultVariant,
        className
      )}
      role="status"
    >
      {status}
    </span>
  );
}

StatusBadge.propTypes = {
  status: PropTypes.string.isRequired,
  className: PropTypes.string,
};
