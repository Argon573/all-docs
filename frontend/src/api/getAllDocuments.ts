import { adminRequest } from "./http.ts";
import type { DocumentPublic } from "./types.ts";

export interface GetAllDocumentsParams {
    q?: string;
    page?: number;
    pageSize?: number;
    published?: boolean;
}

export interface AllDocumentsResult {
    items: DocumentPublic[];
    /** undefined — бэкенд не вернул общее количество */
    total?: number;
}

const getAllDocuments = async ({ q, page = 1, pageSize = 20, published }: GetAllDocumentsParams = {}): Promise<AllDocumentsResult> => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("pageSize", String(pageSize));
    if (q && q.trim()) params.set("q", q.trim());
    if (published !== undefined) params.set("published", String(published));

    const data = await adminRequest<DocumentPublic[] | { items?: DocumentPublic[]; total?: number }>(
        `/admin/getAllDocuments?${params.toString()}`,
        { errorMessage: "Не удалось получить список документов" },
    );

    if (Array.isArray(data)) return { items: data };
    return { items: data?.items ?? [], total: data?.total };
};

export default getAllDocuments;
