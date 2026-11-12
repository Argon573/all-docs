import { apiUrl } from "./http.ts";
import type { DocumentPublic } from "./types.ts";

export type { DocumentItem } from "./types.ts";

const getDocuments = async (tag: string, page?: number, pageSize?: number): Promise<DocumentPublic[]> => {
    const result = await fetch(`${apiUrl}/catalog/getDocuments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag, ...(page ? { page } : {}), ...(pageSize ? { pageSize } : {}) }),
    });

    if (!result.ok) {
        throw new Error("Не удалось получить документы");
    }
    return result.json();
};

export default getDocuments;
