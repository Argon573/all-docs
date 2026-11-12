export type ID = number | string;

export interface Category {
    /** Тег категории (используется в URL /catalog/:id и в API) */
    id: string;
    category: string;
    route: string;
    description?: string | null;
    published?: boolean;
    sortOrder?: number;
    docCount?: number;
}

export interface DocLink {
    id: ID;
    document: string;
    route: string;
    slug?: string;
}

export interface DocumentPublic {
    id: ID;
    document: string;
    route: string;
    slug?: string;
    categoryTag?: string;
    categoryName?: string;
    categoryRoute?: string;
    about?: string | null;
    shortDescription?: string | null;
    instruction?: string | null;
    tip?: string | null;
    seoTitle?: string | null;
    metaDescription?: string | null;
    h1?: string | null;
    formats?: string[];
    hasDocx?: boolean;
    hasPdf?: boolean;
    published?: boolean;
    updatedAt?: string;
    createdAt?: string;
    aliases?: string[];
    related?: DocLink[];
    relatedIDs?: number[];
    viewsCount?: number;
    downloadsDocx?: number;
    downloadsPdf?: number;
}

/** Документ в публичных/админских списках */
export type DocumentItem = DocumentPublic;

export type DownloadFormat = "docx" | "pdf";

export const getAvailableFormats = (doc: Pick<DocumentPublic, "formats" | "hasDocx" | "hasPdf">): DownloadFormat[] => {
    const result: DownloadFormat[] = [];
    const formats = (doc.formats ?? []).map((f) => f.toLowerCase());
    if (doc.hasDocx || formats.includes("docx") || formats.includes("doc")) result.push("docx");
    if (doc.hasPdf || formats.includes("pdf")) result.push("pdf");
    return result;
};

export const formatDate = (value?: string | null): string | null => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime()) || date.getFullYear() < 2000) return null;
    return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
};
