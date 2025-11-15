export interface NotionDatabase {
  id: string;
  title: string;
  icon?: {
    type: 'emoji' | string;
    emoji?: string;
  };
  properties: Record<
    string,
    {
      id: string;
      name?: string;
      type: string;
    }
  >;
}

export interface NotionPage {
  id: string;
  url: string;
  last_edited_time: string;
  properties: Record<string, any>;
}

export interface GraphNode {
  data: {
    id: string;
    label: string;
    size: number;
    metadata: {
      url: string;
      title: string;
      lastEdited: string;
      properties: Record<string, any>;
    };
  };
}

export interface GraphEdge {
  data: {
    id: string;
    source: string;
    target: string;
  };
}

export interface GraphFilters {
  searchTerm: string;
  showUnconnected: boolean;
  dateRange: 'any' | '7days' | '30days' | '90days';
}

export interface StoredDatabase {
  id: string;
  name: string;
}

export interface GraphBuildResult {
  nodes: GraphNode[];
  edges: GraphEdge[];
  relationPropertyUsed?: string | null;
  totalPages: number;
  hasMore: boolean;
}
