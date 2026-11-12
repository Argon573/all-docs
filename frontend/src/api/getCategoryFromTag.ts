import { apiUrl } from "./http.ts";
import type { Category } from "./types.ts";

const getCategoryFromTag = async (tag: string): Promise<Category> => {
    const res = await fetch(`${apiUrl}/catalog/categoryfromtag?tag=${encodeURIComponent(tag)}`, {
        method: "GET",
        headers: { Accept: "application/json" },
    });

    if (!res.ok) {
        throw new Error("Категория не найдена");
    }
    return res.json();
};

export default getCategoryFromTag;
