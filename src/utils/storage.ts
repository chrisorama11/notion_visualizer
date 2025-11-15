const TOKEN_KEY = 'notion_graph_token';
const DATABASE_ID_KEY = 'notion_graph_database_id';
const DATABASE_NAME_KEY = 'notion_graph_database_name';

const isBrowser = typeof window !== 'undefined';

export const saveToken = (token: string) => {
  if (!isBrowser) return;
  localStorage.setItem(TOKEN_KEY, token);
};

export const getToken = (): string | null => {
  if (!isBrowser) return null;
  return localStorage.getItem(TOKEN_KEY);
};

export const clearAuth = () => {
  if (!isBrowser) return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(DATABASE_ID_KEY);
  localStorage.removeItem(DATABASE_NAME_KEY);
};

export const saveDatabase = (id: string, name: string) => {
  if (!isBrowser) return;
  localStorage.setItem(DATABASE_ID_KEY, id);
  localStorage.setItem(DATABASE_NAME_KEY, name);
};

export const getSavedDatabase = () => {
  if (!isBrowser) return null;
  const id = localStorage.getItem(DATABASE_ID_KEY);
  const name = localStorage.getItem(DATABASE_NAME_KEY);
  if (!id || !name) return null;
  return { id, name };
};
