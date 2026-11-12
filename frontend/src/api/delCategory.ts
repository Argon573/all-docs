import { adminRequest } from "./http.ts";

/** Бросает ошибку с сообщением сервера (например, если к категории привязаны документы) */
const delCategory = async (id: string): Promise<void> => {
    await adminRequest(`/admin/category/${encodeURIComponent(id)}`, {
        method: "DELETE",
        errorMessage: "Не удалось удалить категорию",
    });
};

export default delCategory;
