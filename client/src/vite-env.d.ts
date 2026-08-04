/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_CONVEX_URL?: string;
  readonly VITE_CONVEX_SITE_URL?: string;
  readonly VITE_APP_ENV?: string;
  readonly VITE_IS_PR?: string;
  readonly VITE_PR_NUMBER?: string;
  readonly VITE_APP_TITLE_PREFIX?: string;
  readonly VITE_E2E?: string;
  readonly VITE_GT_PROJECT_ID?: string;
  readonly VITE_GT_DEV_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
