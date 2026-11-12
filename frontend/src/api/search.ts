import { apiUrl } from "./http.ts";
import type { DocumentPublic } from "./types.ts";

const search = async (query: string): Promise<DocumentPublic[]> => {
    const res = await fetch(`${apiUrl}/catalog/search?str=${encodeURIComponent(query)}`, {
        method: "GET",
        headers: { Accept: "application/json" },
    });

    if (!res.ok) {
        throw new Error(res.statusText || "Ошибка поиска");
    }

    const data: DocumentPublic[] | null = await res.json();
    return data ?? [];
};

export default search;
