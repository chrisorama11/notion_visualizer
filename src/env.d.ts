/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NOTION_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
