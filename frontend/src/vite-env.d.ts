/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_API_ADDRESS: string;
    readonly VITE_SITE_NAME?: string;
    readonly VITE_SITE_TAGLINE?: string;
    readonly VITE_SITE_DESCRIPTION?: string;
    readonly VITE_PUBLIC_BASE_URL?: string;
    readonly VITE_YANDEX_METRIKA_ID?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
