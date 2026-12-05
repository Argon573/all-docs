/** Бренд задаётся через env при сборке — без хардкода названия продукта. */
export const SITE_NAME = import.meta.env.VITE_SITE_NAME?.trim() || "DocCatalog";
export const SITE_TAGLINE =
    import.meta.env.VITE_SITE_TAGLINE?.trim() || "Каталог шаблонов документов";
export const PUBLIC_BASE_URL =
    import.meta.env.VITE_PUBLIC_BASE_URL?.trim() ||
    (typeof window !== "undefined" ? window.location.origin : "http://localhost:5174");

export const DEFAULT_TITLE = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const DEFAULT_DESCRIPTION =
    import.meta.env.VITE_SITE_DESCRIPTION?.trim() ||
    "Каталог шаблонов документов: поиск, категории, скачивание DOCX и PDF.";
