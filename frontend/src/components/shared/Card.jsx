import PropTypes from 'prop-types';
import clsx from 'clsx';

export default function Card({
  children,
  className,
  header,
  footer,
  padding = true,
}) {
  return (
    <div
      className={clsx(
        'rounded border border-border bg-surface',
        className
      )}
    >
      {header && (
        <div className="border-b border-border px-6 py-4">
          {typeof header === 'string' ? (
            <h3 className="text-base font-medium text-foreground">{header}</h3>
          ) : (
            header
          )}
        </div>
      )}

      <div className={clsx(padding && 'px-6 py-5')}>{children}</div>

      {footer && (
        <div className="border-t border-border px-6 py-4">{footer}</div>
      )}
    </div>
  );
}

Card.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  header: PropTypes.node,
  footer: PropTypes.node,
  padding: PropTypes.bool,
};
