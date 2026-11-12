import { adminRequest } from "./http.ts";
import type { DocumentPublic, ID } from "./types.ts";

const getAdminDocument = (id: ID): Promise<DocumentPublic> =>
    adminRequest<DocumentPublic>(`/admin/document/${encodeURIComponent(String(id))}`, {
        errorMessage: "Не удалось загрузить документ",
    });

export default getAdminDocument;
