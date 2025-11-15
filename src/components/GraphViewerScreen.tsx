import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GraphFilters, GraphBuildResult, NotionDatabase } from '../types';
import { fetchDatabasePages, getDatabase, listDatabases } from '../utils/notionApi';
import { buildGraph, filterGraph } from '../utils/graphUtils';
import { clearAuth, getSavedDatabase, saveDatabase } from '../utils/storage';
import Sidebar from './Sidebar';
import GraphCanvas from './GraphCanvas';

interface GraphViewerScreenProps {
  token: string;
  onTokenInvalid: (message?: string) => void;
  onSignOut: () => void;
}

const defaultFilters: GraphFilters = {
  searchTerm: '',
  showUnconnected: true,
  dateRange: 'any',
};

const GraphViewerScreen = ({ token, onTokenInvalid, onSignOut }: GraphViewerScreenProps) => {
  const [databases, setDatabases] = useState<NotionDatabase[]>([]);
  const [loadingDatabases, setLoadingDatabases] = useState(false);
  const [selectedDatabaseId, setSelectedDatabaseId] = useState<string | null>(null);
  const [graph, setGraph] = useState<GraphBuildResult | null>(null);
  const [graphLoading, setGraphLoading] = useState(false);
  const [graphError, setGraphError] = useState<string | null>(null);
  const [filters, setFilters] = useState<GraphFilters>(defaultFilters);
  const [statusMessage, setStatusMessage] = useState<string>('Select a database to begin');

  useEffect(() => {
    let cancelled = false;
    const loadDatabases = async () => {
      setLoadingDatabases(true);
      setStatusMessage('Loading databases...');
      try {
        const list = await listDatabases(token);
        if (cancelled) return;
        setDatabases(list);
        if (list.length === 0) {
          setStatusMessage('No databases found for this integration.');
          return;
        }
        const saved = getSavedDatabase();
        if (saved && list.some((db) => db.id === saved.id)) {
          setSelectedDatabaseId(saved.id);
          setStatusMessage('Building graph...');
        } else {
          setSelectedDatabaseId(null);
          setStatusMessage('Select a database to begin');
        }
      } catch (err: any) {
        if (err?.message === 'unauthorized') {
          clearAuth();
          onTokenInvalid('Session expired. Please reconnect.');
        } else {
          setStatusMessage('Unable to load databases.');
        }
      } finally {
        if (!cancelled) {
          setLoadingDatabases(false);
        }
      }
    };

    loadDatabases();
    return () => {
      cancelled = true;
    };
  }, [token, onTokenInvalid]);

  useEffect(() => {
    let cancelled = false;
    const fetchGraph = async () => {
      if (!selectedDatabaseId) {
        setGraph(null);
        setGraphLoading(false);
        setGraphError(null);
        return;
      }
      setGraphLoading(true);
      setGraphError(null);
      setStatusMessage('Building graph...');
      try {
        const [databaseSchema, pagesResponse] = await Promise.all([
          getDatabase(token, selectedDatabaseId),
          fetchDatabasePages(token, selectedDatabaseId),
        ]);
        if (cancelled) return;
        if (pagesResponse.pages.length === 0) {
          setGraph(buildGraph([], databaseSchema, pagesResponse.hasMore));
          setStatusMessage('This database has no pages to display.');
        } else {
          setGraph(buildGraph(pagesResponse.pages, databaseSchema, pagesResponse.hasMore));
          setStatusMessage('');
        }
        const dbName = databaseSchema.title;
        saveDatabase(databaseSchema.id, dbName);
        setFilters((prev) => ({ ...prev, searchTerm: '' }));
      } catch (err: any) {
        setGraph(null);
        if (err?.message === 'unauthorized') {
          clearAuth();
          onTokenInvalid('Session expired. Please reconnect.');
        } else {
          setGraphError('Unable to build graph. Please try another database.');
          setStatusMessage('Unable to build graph.');
        }
      } finally {
        if (!cancelled) {
          setGraphLoading(false);
        }
      }
    };

    fetchGraph();

    return () => {
      cancelled = true;
    };
  }, [selectedDatabaseId, token, onTokenInvalid]);

  const filteredGraph = useMemo(() => {
    if (!graph) return { nodes: [], edges: [] };
    return filterGraph(graph, filters);
  }, [graph, filters]);

  const handleFiltersChange = useCallback((next: Partial<GraphFilters>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  }, []);

  let canvasMessage: string | null = null;
  if (!selectedDatabaseId) {
    canvasMessage = statusMessage;
  } else if (graphLoading) {
    canvasMessage = 'Building graph...';
  } else if (graphError) {
    canvasMessage = graphError;
  } else if (graph && graph.nodes.length === 0) {
    canvasMessage = 'This database has no pages to display.';
  } else if (graph && filteredGraph.nodes.length === 0) {
    canvasMessage = 'No nodes match your filters.';
  }

  const selectedDatabase = databases.find((db) => db.id === selectedDatabaseId) || null;
  const relationHint = graph ? graph.edges.length === 0 && !graph.relationPropertyUsed : false;

  return (
    <div className="viewer-shell">
      <Sidebar
        databases={databases}
        selectedDatabaseId={selectedDatabaseId}
        onSelectDatabase={(id) => {
          if (!id) {
            setSelectedDatabaseId(null);
            setGraph(null);
            setStatusMessage('Select a database to begin');
            return;
          }
          setGraph(null);
          setSelectedDatabaseId(id);
          setFilters(defaultFilters);
          setStatusMessage('Building graph...');
        }}
        filters={filters}
        onChangeFilters={handleFiltersChange}
        stats={{
          nodes: filteredGraph.nodes.length,
          edges: filteredGraph.edges.length,
        }}
        selectedDatabaseName={selectedDatabase?.title}
        loadingDatabases={loadingDatabases}
        loadingGraph={graphLoading}
        relationHint={relationHint}
      hasMore={Boolean(graph?.hasMore)}
      onSignOut={() => {
        clearAuth();
        onSignOut();
      }}
      statusMessage={statusMessage || undefined}
    />
      <GraphCanvas
        nodes={filteredGraph.nodes}
        edges={filteredGraph.edges}
        isLoading={graphLoading && Boolean(selectedDatabaseId)}
        statusMessage={canvasMessage || undefined}
      />
    </div>
  );
};

export default GraphViewerScreen;
