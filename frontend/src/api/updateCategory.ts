import { adminRequest } from "./http.ts";
import type { Category } from "./types.ts";

export interface UpdateCategoryPayload {
    category: string;
    route: string;
    description: string;
    published?: boolean;
    sortOrder?: number;
}

const updateCategory = (id: string, payload: UpdateCategoryPayload): Promise<Category> =>
    adminRequest<Category>(`/admin/category/${encodeURIComponent(id)}`, {
        method: "PUT",
        json: payload,
        errorMessage: "Не удалось сохранить категорию",
    });

export default updateCategory;
