import { adminRequest } from "./http.ts";

export interface CategoryPayload {
    category: string;
    tag: string;
    route?: string;
    description?: string;
    sortOrder?: number;
}

const addCategory = async (payload: CategoryPayload): Promise<void> => {
    await adminRequest("/admin/newCategory", {
        method: "POST",
        json: payload,
        errorMessage: "Не удалось создать категорию",
    });
};

export default addCategory;
