/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_TURNSTILE_SITE_KEY: string;
  readonly VITE_REPO_URL: string;
  readonly VITE_MAX_POST_LENGTH: string;
  readonly VITE_POLL_MS: string;
}
