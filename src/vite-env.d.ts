/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  /** URL del proyecto Supabase (sin slash final). Ej: https://xxx.supabase.co */
  readonly VITE_SUPABASE_URL: string
  /** Public anon key del proyecto Supabase. Empieza con `eyJ...`. */
  readonly VITE_SUPABASE_ANON_KEY: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
