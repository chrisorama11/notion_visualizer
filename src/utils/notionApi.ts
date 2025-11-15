import type { NotionDatabase, NotionPage } from '../types';

const resolveBaseUrl = () => {
  if (import.meta.env.VITE_NOTION_API_BASE) {
    return import.meta.env.VITE_NOTION_API_BASE.replace(/\/$/, '');
  }
  if (import.meta.env.DEV) {
    return '/notion/v1';
  }
  return 'https://api.notion.com/v1';
};

const NOTION_BASE_URL = resolveBaseUrl();
const NOTION_VERSION = '2022-06-28';

const notionHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Notion-Version': NOTION_VERSION,
  'Content-Type': 'application/json',
});

const handleResponse = async (response: Response) => {
  if (response.status === 401) {
    throw new Error('unauthorized');
  }
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || 'Request failed');
  }
  return response.json();
};

const titlePlainText = (title: any[]): string => {
  if (!Array.isArray(title)) return '';
  return title.map((segment) => segment?.plain_text ?? '').join('').trim();
};

const mapDatabase = (db: any): NotionDatabase => {
  const properties: NotionDatabase['properties'] = {};
  Object.entries(db.properties || {}).forEach(([name, value]) => {
    properties[name] = {
      id: (value as any)?.id || '',
      name,
      type: (value as any)?.type || 'unknown',
    };
  });

  return {
    id: db.id,
    title: titlePlainText(db.title) || 'Untitled database',
    icon: db.icon?.emoji
      ? {
          type: 'emoji',
          emoji: db.icon.emoji,
        }
      : undefined,
    properties,
  };
};

const mapPage = (page: any): NotionPage => ({
  id: page.id,
  url: page.url,
  last_edited_time: page.last_edited_time,
  properties: page.properties ?? {},
});

export const validateToken = async (token: string) => {
  const response = await fetch(`${NOTION_BASE_URL}/users/me`, {
    method: 'GET',
    headers: notionHeaders(token),
  });
  await handleResponse(response);
  return true;
};

export const listDatabases = async (token: string): Promise<NotionDatabase[]> => {
  const response = await fetch(`${NOTION_BASE_URL}/search`, {
    method: 'POST',
    headers: notionHeaders(token),
    body: JSON.stringify({
      filter: {
        property: 'object',
        value: 'database',
      },
      page_size: 100,
    }),
  });
  const data = await handleResponse(response);
  return (data.results || []).map(mapDatabase);
};

export const getDatabase = async (
  token: string,
  databaseId: string,
): Promise<NotionDatabase> => {
  const response = await fetch(`${NOTION_BASE_URL}/databases/${databaseId}`, {
    method: 'GET',
    headers: notionHeaders(token),
  });
  const data = await handleResponse(response);
  return mapDatabase(data);
};

export const fetchDatabasePages = async (
  token: string,
  databaseId: string,
): Promise<{ pages: NotionPage[]; hasMore: boolean }> => {
  const response = await fetch(`${NOTION_BASE_URL}/databases/${databaseId}/query`, {
    method: 'POST',
    headers: notionHeaders(token),
    body: JSON.stringify({
      page_size: 100,
    }),
  });
  const data = await handleResponse(response);
  return {
    pages: (data.results || []).map(mapPage),
    hasMore: Boolean(data.has_more),
  };
};
