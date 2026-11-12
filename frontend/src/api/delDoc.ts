import { adminRequest } from "./http.ts";
import type { ID } from "./types.ts";

const delDoc = async (id: ID): Promise<void> => {
    await adminRequest(`/admin/document/${encodeURIComponent(String(id))}`, {
        method: "DELETE",
        errorMessage: "Не удалось удалить документ",
    });
};

export default delDoc;
