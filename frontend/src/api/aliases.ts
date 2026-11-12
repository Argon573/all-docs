import { adminRequest } from "./http.ts";
import type { ID } from "./types.ts";

export interface AliasItem {
    id: number;
    alias: string;
}

export const listAliases = async (docId: ID): Promise<AliasItem[]> => {
    const data = await adminRequest<AliasItem[] | null>(`/admin/document/${encodeURIComponent(String(docId))}/aliases`, {
        errorMessage: "Не удалось загрузить алиасы",
    });
    return data ?? [];
};

export const addAlias = (docId: ID, alias: string): Promise<AliasItem> =>
    adminRequest<AliasItem>(`/admin/document/${encodeURIComponent(String(docId))}/aliases`, {
        method: "POST",
        json: { alias },
        errorMessage: "Не удалось добавить алиас",
    });

export const deleteAlias = async (aliasId: number): Promise<void> => {
    await adminRequest(`/admin/alias/${aliasId}`, { method: "DELETE", errorMessage: "Не удалось удалить алиас" });
};
