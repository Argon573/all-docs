import { apiUrl } from "./http.ts";
import type { DocumentPublic, ID } from "./types.ts";

const getDocFromId = async (id: ID): Promise<DocumentPublic> => {
    const result = await fetch(`${apiUrl}/catalog/docfromid?id=${encodeURIComponent(String(id))}`, {
        method: "GET",
        headers: { Accept: "application/json" },
    });

    if (!result.ok) {
        throw new Error("Документ не найден");
    }

    return result.json();
};

export default getDocFromId;
