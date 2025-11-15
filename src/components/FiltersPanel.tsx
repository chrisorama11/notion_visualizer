import { useEffect, useState } from 'react';
import type { GraphFilters } from '../types';

interface FiltersPanelProps {
  filters: GraphFilters;
  onChange: (next: Partial<GraphFilters>) => void;
  disabled?: boolean;
}

const dateOptions: { label: string; value: GraphFilters['dateRange'] }[] = [
  { label: 'Any time', value: 'any' },
  { label: 'Last 7 days', value: '7days' },
  { label: 'Last 30 days', value: '30days' },
  { label: 'Last 90 days', value: '90days' },
];

const FiltersPanel = ({ filters, onChange, disabled }: FiltersPanelProps) => {
  const [searchValue, setSearchValue] = useState(filters.searchTerm);

  useEffect(() => {
    setSearchValue(filters.searchTerm);
  }, [filters.searchTerm]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchValue !== filters.searchTerm) {
        onChange({ searchTerm: searchValue });
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [searchValue, filters.searchTerm, onChange]);

  return (
    <div className={`filters-panel ${disabled ? 'disabled' : ''}`}>
      <label htmlFor="search">Search</label>
      <input
        id="search"
        type="text"
        placeholder="Search nodes..."
        value={searchValue}
        onChange={(event) => setSearchValue(event.target.value)}
        disabled={disabled}
      />

      <label className="checkbox">
        <input
          type="checkbox"
          checked={filters.showUnconnected}
          onChange={(event) => onChange({ showUnconnected: event.target.checked })}
          disabled={disabled}
        />
        Show unconnected nodes
      </label>

      <label htmlFor="date-filter">Last Edited</label>
      <select
        id="date-filter"
        value={filters.dateRange}
        onChange={(event) => onChange({ dateRange: event.target.value as GraphFilters['dateRange'] })}
        disabled={disabled}
      >
        {dateOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default FiltersPanel;
