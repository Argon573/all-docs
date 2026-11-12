import { adminRequest } from "./http.ts";
import type { Category } from "./types.ts";

const getAdminCategories = async (): Promise<Category[]> => {
    return adminRequest<Category[]>("/admin/categories", {
        errorMessage: "Не удалось получить категории",
    });
};

export default getAdminCategories;
