import { APPLICATION_STATUSES, SORT_OPTIONS } from '../utils/applicationHelpers';

/**
 * Toolbar for searching by company/role, filtering by status, sorting by deadline,
 * and switching between List and Kanban Board views.
 */
export default function FilterBar({
  searchInput,
  onSearchChange,
  statusFilter,
  onStatusChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  hasActiveFilters,
  onClearFilters,
}) {
  return (
    <div className="filter-bar" role="region" aria-label="Filter and sort applications">
      <div className="filter-search">
        <label htmlFor="app-search" className="sr-only">
          Search by company or role
        </label>
        <input
          id="app-search"
          type="search"
          placeholder="Search company or role..."
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-controls">
        <label htmlFor="app-status-filter" className="sr-only">
          Filter by status
        </label>
        <select
          id="app-status-filter"
          value={statusFilter}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="All">All statuses</option>
          {APPLICATION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <label htmlFor="app-sort" className="sr-only">
          Sort applications
        </label>
        <select
          id="app-sort"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div className="view-toggle" role="group" aria-label="View mode">
          <button
            type="button"
            className={viewMode === 'list' ? 'toggle-btn active' : 'toggle-btn'}
            onClick={() => onViewModeChange('list')}
            aria-pressed={viewMode === 'list'}
          >
            List
          </button>
          <button
            type="button"
            className={viewMode === 'board' ? 'toggle-btn active' : 'toggle-btn'}
            onClick={() => onViewModeChange('board')}
            aria-pressed={viewMode === 'board'}
          >
            Board
          </button>
        </div>

        {hasActiveFilters && (
          <button type="button" className="btn-ghost" onClick={onClearFilters}>
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
