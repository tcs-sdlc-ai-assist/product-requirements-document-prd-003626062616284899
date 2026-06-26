import { useState, useMemo, useCallback } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';
import Skeleton from './Skeleton';
import EmptyState from './EmptyState';
import Pagination from './Pagination';
import SearchBar from './SearchBar';

/* ── Sort direction icon ── */
function SortIcon({ direction }) {
  if (!direction) {
    return (
      <svg className="ml-1 inline-block h-3.5 w-3.5 text-foreground-muted/40" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 15L12 18.75 15.75 15m-7.5-6L12 5.25 15.75 9" />
      </svg>
    );
  }
  return direction === 'ascending' ? (
    <svg className="ml-1 inline-block h-3.5 w-3.5 text-foreground" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
    </svg>
  ) : (
    <svg className="ml-1 inline-block h-3.5 w-3.5 text-foreground" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  );
}

SortIcon.propTypes = {
  direction: PropTypes.oneOf(['ascending', 'descending']),
};

export default function DataTable({
  columns,
  data,
  loading = false,
  emptyMessage = 'No data available.',
  onRowClick,
  pagination,
  searchable = false,
  onSearch,
  actions,
}) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('ascending');
  const [searchValue, setSearchValue] = useState('');

  /* Toggle sort */
  const handleSort = useCallback(
    (key) => {
      if (sortKey === key) {
        setSortDir((prev) => (prev === 'ascending' ? 'descending' : 'ascending'));
      } else {
        setSortKey(key);
        setSortDir('ascending');
      }
    },
    [sortKey]
  );

  /* Client-side sort (only when no server pagination) */
  const sortedData = useMemo(() => {
    if (!sortKey || !data) return data ?? [];
    const sorted = [...data].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (aVal == null && bVal == null) return 0;
      if (aVal == null) return 1;
      if (bVal == null) return -1;
      if (typeof aVal === 'string') return aVal.localeCompare(bVal);
      return aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
    });
    return sortDir === 'descending' ? sorted.reverse() : sorted;
  }, [data, sortKey, sortDir]);

  /* Search handler */
  const handleSearch = useCallback(
    (val) => {
      setSearchValue(val);
      onSearch?.(val);
    },
    [onSearch]
  );

  /* Skeleton rows for loading state */
  const skeletonRowCount = pagination?.pageSize ?? 5;

  return (
    <div className="w-full">
      {/* Search bar */}
      {searchable && onSearch && (
        <div className="mb-4 max-w-sm">
          <SearchBar value={searchValue} onChange={handleSearch} placeholder="Search…" />
        </div>
      )}

      {/* Responsive wrapper */}
      <div className="overflow-x-auto scrollbar-thin rounded border border-border">
        <table className="w-full text-sm text-left">
          {/* Header */}
          <thead>
            <tr className="border-b border-border">
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                const ariaSort = isSorted ? sortDir : undefined;

                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={col.sortable ? (ariaSort ?? 'none') : undefined}
                    className={clsx(
                      'px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted whitespace-nowrap',
                      col.sortable && 'cursor-pointer select-none hover:text-foreground transition-colors duration-150 ease-out'
                    )}
                    onClick={col.sortable ? () => handleSort(col.key) : undefined}
                  >
                    <span className="inline-flex items-center">
                      {col.label}
                      {col.sortable && <SortIcon direction={isSorted ? sortDir : null} />}
                    </span>
                  </th>
                );
              })}
              {actions && (
                <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-foreground-muted">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>

          {/* Body */}
          <tbody>
            {loading &&
              Array.from({ length: skeletonRowCount }).map((_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`} className="border-b border-border last:border-b-0">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3">
                      <Skeleton height="1rem" width="75%" />
                    </td>
                  ))}
                  {actions && (
                    <td className="px-4 py-3">
                      <Skeleton height="1rem" width="3rem" />
                    </td>
                  )}
                </tr>
              ))}

            {!loading && sortedData.length === 0 && (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)}>
                  <EmptyState message={emptyMessage} />
                </td>
              </tr>
            )}

            {!loading &&
              sortedData.map((row, rowIdx) => (
                <tr
                  key={row.id ?? rowIdx}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={clsx(
                    'border-b border-border last:border-b-0 transition-colors duration-150 ease-out',
                    onRowClick && 'cursor-pointer hover:bg-surface-raised'
                  )}
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-foreground whitespace-nowrap">
                      {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                    </td>
                  ))}
                  {actions && (
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {actions(row)}
                    </td>
                  )}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && !loading && sortedData.length > 0 && (
        <Pagination
          page={pagination.page}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onPageChange={pagination.onPageChange}
          onPageSizeChange={pagination.onPageSizeChange}
        />
      )}
    </div>
  );
}

DataTable.propTypes = {
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      sortable: PropTypes.bool,
      render: PropTypes.func,
    })
  ).isRequired,
  data: PropTypes.array.isRequired,
  loading: PropTypes.bool,
  emptyMessage: PropTypes.string,
  onRowClick: PropTypes.func,
  pagination: PropTypes.shape({
    page: PropTypes.number.isRequired,
    pageSize: PropTypes.number.isRequired,
    total: PropTypes.number.isRequired,
    onPageChange: PropTypes.func.isRequired,
    onPageSizeChange: PropTypes.func,
  }),
  searchable: PropTypes.bool,
  onSearch: PropTypes.func,
  actions: PropTypes.func,
};
