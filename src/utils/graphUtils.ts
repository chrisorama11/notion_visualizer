import { differenceInCalendarDays, formatDistanceToNowStrict } from 'date-fns';
import type {
  GraphBuildResult,
  GraphEdge,
  GraphFilters,
  GraphNode,
  NotionDatabase,
  NotionPage,
} from '../types';

const MIN_RADIUS = 24;
const MAX_RADIUS = 60;

const truncateLabel = (label: string, limit = 50) => {
  if (label.length <= limit) return label;
  const ellipsis = '...';
  return `${label.slice(0, limit - ellipsis.length)}${ellipsis}`;
};

const extractTitle = (page: NotionPage): string => {
  const entry = Object.entries(page.properties).find(
    ([, value]: [string, any]) => value?.type === 'title',
  );
  if (!entry) return 'Untitled';
  const propertyValue = entry[1];
  const pieces = propertyValue?.title ?? [];
  const title = pieces.map((part: any) => part?.plain_text ?? '').join('').trim();
  return title || 'Untitled';
};

const computeRelationProperty = (
  pages: NotionPage[],
  database: NotionDatabase,
): string | null => {
  const relationEntries = Object.entries(database.properties || {}).filter(
    ([, value]) => value?.type === 'relation',
  );

  relationEntries.sort(([a], [b]) => a.localeCompare(b));

  for (const [name] of relationEntries) {
    const hasRelation = pages.some((page) => {
      const property = (page.properties as any)[name];
      if (!property || property.type !== 'relation') return false;
      return Array.isArray(property.relation) && property.relation.length > 0;
    });
    if (hasRelation) {
      return name;
    }
  }

  return null;
};

const buildEdges = (
  pages: NotionPage[],
  propertyName: string,
  nodeIds: Set<string>,
): GraphEdge[] => {
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();

  pages.forEach((page) => {
    const sourceId = page.id;
    const relationProperty = (page.properties as any)[propertyName];
    if (!relationProperty || relationProperty.type !== 'relation') return;

    const relations: any[] = relationProperty.relation || [];
    relations.forEach((relation) => {
      const targetId = relation.id;
      if (!nodeIds.has(targetId)) return;
      const keyParts = [sourceId, targetId].sort();
      const key = keyParts.join('::');
      if (seen.has(key)) return;
      seen.add(key);
      edges.push({
        data: {
          id: key,
          source: sourceId,
          target: targetId,
        },
      });
    });
  });

  return edges;
};

const applyNodeSizing = (nodes: GraphNode[], edges: GraphEdge[]): GraphNode[] => {
  const degreeMap = new Map<string, number>();

  edges.forEach((edge) => {
    degreeMap.set(edge.data.source, (degreeMap.get(edge.data.source) || 0) + 1);
    degreeMap.set(edge.data.target, (degreeMap.get(edge.data.target) || 0) + 1);
  });

  return nodes.map((node) => {
    const degree = degreeMap.get(node.data.id) || 0;
    const size = Math.min(MAX_RADIUS, MIN_RADIUS + Math.sqrt(degree) * 8);
    return {
      ...node,
      data: {
        ...node.data,
        size,
      },
    };
  });
};

export const buildGraph = (
  pages: NotionPage[],
  database: NotionDatabase,
  hasMore = false,
): GraphBuildResult => {
  const nodes: GraphNode[] = pages.map((page) => {
    const title = extractTitle(page);
    return {
      data: {
        id: page.id,
        label: truncateLabel(title),
        size: MIN_RADIUS,
        metadata: {
          url: page.url,
          title,
          lastEdited: page.last_edited_time,
          properties: page.properties,
        },
      },
    };
  });

  const nodeIds = new Set(nodes.map((node) => node.data.id));
  const relationProperty = computeRelationProperty(pages, database);
  const edges =
    relationProperty && nodeIds.size > 0 ? buildEdges(pages, relationProperty, nodeIds) : [];

  return {
    nodes: applyNodeSizing(nodes, edges),
    edges,
    relationPropertyUsed: relationProperty,
    totalPages: pages.length,
    hasMore,
  };
};

const DAYS_LOOKUP: Record<Exclude<GraphFilters['dateRange'], 'any'>, number> = {
  '7days': 7,
  '30days': 30,
  '90days': 90,
};

const matchesDateRange = (isoDate: string, range: GraphFilters['dateRange']) => {
  if (range === 'any') return true;
  const targetDate = new Date(isoDate);
  if (Number.isNaN(targetDate.getTime())) return false;
  const days = DAYS_LOOKUP[range];
  const diff = differenceInCalendarDays(new Date(), targetDate);
  return diff <= days;
};

export const filterGraph = (
  graph: GraphBuildResult,
  filters: GraphFilters,
): { nodes: GraphNode[]; edges: GraphEdge[] } => {
  const search = filters.searchTerm.trim().toLowerCase();
  const initialNodes = graph.nodes.filter((node) => {
    const matchesSearch = !search || node.data.label.toLowerCase().includes(search);
    const matchesDate = matchesDateRange(node.data.metadata.lastEdited, filters.dateRange);
    return matchesSearch && matchesDate;
  });
  const allowedIds = new Set(initialNodes.map((node) => node.data.id));

  let filteredEdges = graph.edges.filter(
    (edge) => allowedIds.has(edge.data.source) && allowedIds.has(edge.data.target),
  );

  if (!filters.showUnconnected) {
    const connectedIds = new Set<string>();
    filteredEdges.forEach((edge) => {
      connectedIds.add(edge.data.source);
      connectedIds.add(edge.data.target);
    });
    const connectedNodes = initialNodes.filter((node) => connectedIds.has(node.data.id));
    const connectedIdsArray = new Set(connectedNodes.map((node) => node.data.id));
    filteredEdges = filteredEdges.filter(
      (edge) => connectedIdsArray.has(edge.data.source) && connectedIdsArray.has(edge.data.target),
    );
    return {
      nodes: connectedNodes,
      edges: filteredEdges,
    };
  }

  return {
    nodes: initialNodes,
    edges: filteredEdges,
  };
};

export const formatRelativeEdited = (isoDate: string) => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'unknown';
  return formatDistanceToNowStrict(date, { addSuffix: true });
};
