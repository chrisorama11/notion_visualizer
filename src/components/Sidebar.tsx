import type { GraphFilters, NotionDatabase } from '../types';
import DatabaseSelector from './DatabaseSelector';
import FiltersPanel from './FiltersPanel';

interface SidebarProps {
  databases: NotionDatabase[];
  selectedDatabaseId: string | null;
  selectedDatabaseName?: string | null;
  onSelectDatabase: (id: string) => void;
  filters: GraphFilters;
  onChangeFilters: (next: Partial<GraphFilters>) => void;
  stats: { nodes: number; edges: number };
  loadingDatabases: boolean;
  loadingGraph: boolean;
  relationHint?: boolean;
  hasMore?: boolean;
  onSignOut: () => void;
  statusMessage?: string;
}

const Legend = () => (
  <div className="legend">
    <h3>Legend</h3>
    <ul>
      <li>Node size = number of connections</li>
      <li>Blue outline = hovered or selected</li>
      <li>Click node to open in Notion</li>
    </ul>
  </div>
);

const Sidebar = ({
  databases,
  selectedDatabaseId,
  selectedDatabaseName,
  onSelectDatabase,
  filters,
  onChangeFilters,
  stats,
  loadingDatabases,
  loadingGraph,
  relationHint,
  hasMore,
  onSignOut,
  statusMessage,
}: SidebarProps) => {
  const headline = selectedDatabaseName || 'Select a database';

  const metaText = loadingGraph
    ? 'Building graph...'
    : `${stats.nodes} nodes · ${stats.edges} edges`;

  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <p className="eyebrow small">NOTION GRAPH</p>
        <h2>{headline}</h2>
        <p className="meta">{metaText}</p>
        {hasMore && <p className="banner">Showing first 100 pages (demo limitation).</p>}
        {statusMessage && <p className="status">{statusMessage}</p>}
      </div>

      <div className="sidebar-section">
        <DatabaseSelector
          databases={databases}
          value={selectedDatabaseId}
          onChange={onSelectDatabase}
          loading={loadingDatabases}
        />
      </div>

      <div className="sidebar-section">
        <FiltersPanel
          filters={filters}
          onChange={onChangeFilters}
          disabled={!selectedDatabaseId || loadingGraph}
        />
      </div>

      {relationHint && (
        <div className="sidebar-section hint">
          This database has no Relation-type properties with data. Add one in Notion to see
          connections between pages.
        </div>
      )}

      <div className="sidebar-section">
        <Legend />
      </div>

      <div className="sidebar-footer">
        <button className="text-link" onClick={onSignOut}>
          Disconnect
        </button>
        <p>
          Built by Chris George ·{' '}
          <a href="https://github.com/" target="_blank" rel="noreferrer">
            View on GitHub →
          </a>
        </p>
      </div>
    </aside>
  );
};

export default Sidebar;
