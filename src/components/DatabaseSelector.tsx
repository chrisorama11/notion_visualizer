import type { ChangeEvent } from 'react';
import type { NotionDatabase } from '../types';

interface DatabaseSelectorProps {
  databases: NotionDatabase[];
  value: string | null;
  loading?: boolean;
  onChange: (databaseId: string) => void;
}

const formatLabel = (database: NotionDatabase) => {
  const emoji = database.icon?.emoji ? `${database.icon.emoji} ` : '';
  return `${emoji}${database.title}`;
};

const DatabaseSelector = ({ databases, value, loading, onChange }: DatabaseSelectorProps) => {
  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onChange(event.target.value);
  };

  return (
    <div className="field">
      <label htmlFor="database-select">Database</label>
      {loading ? (
        <p className="muted">Loading databases...</p>
      ) : (
        <select
          id="database-select"
          value={value ?? ''}
          onChange={handleChange}
          disabled={databases.length === 0}
        >
          <option value="">{databases.length ? 'Select...' : 'No databases found'}</option>
          {databases.map((db) => (
            <option key={db.id} value={db.id}>
              {formatLabel(db)}
            </option>
          ))}
        </select>
      )}
    </div>
  );
};

export default DatabaseSelector;
