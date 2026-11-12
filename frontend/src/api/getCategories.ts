import { apiUrl } from "./http.ts";
import type { Category } from "./types.ts";

const getCategories = async (): Promise<Category[]> => {
    const result = await fetch(`${apiUrl}/catalog/categories`, {
        method: "GET",
        headers: { Accept: "application/json" },
    });

    if (!result.ok) {
        throw new Error("Не удалось получить категории");
    }
    return result.json();
};

export default getCategories;
