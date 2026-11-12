import { adminRequest } from "./http.ts";
import { appendDocumentFields, type DocumentFields } from "./uploadDocument.ts";
import type { DocumentPublic, ID } from "./types.ts";

export interface UpdateDocumentParams extends DocumentFields {
    /** Если передан — файл заменяется */
    file?: File | null;
}

/**
 * Сначала сохраняет поля через JSON (так можно очистить связанные документы),
 * затем, если выбран файл, отправляет multipart с заменой файла.
 */
const updateDocument = async (id: ID, { file, ...f }: UpdateDocumentParams): Promise<DocumentPublic> => {
    const path = `/admin/document/${encodeURIComponent(String(id))}`;

    let result = await adminRequest<DocumentPublic>(path, {
        method: "PUT",
        json: {
            document: f.fileName,
            categoryTag: f.categoryTag,
            route: f.route ?? "",
            about: f.about ?? "",
            shortDescription: f.shortDescription ?? "",
            instruction: f.instruction ?? "",
            tip: f.tip ?? "",
            seoTitle: f.seoTitle ?? "",
            metaDescription: f.metaDescription ?? "",
            h1: f.h1 ?? "",
            published: f.published ?? true,
            relatedIDs: f.relatedIds ?? [],
        },
        errorMessage: "Не удалось сохранить документ",
    });

    if (file) {
        const formData = new FormData();
        formData.append("file", file);
        // Маршрут уже обновлён на предыдущем шаге — берём актуальный
        appendDocumentFields(formData, { ...f, route: result?.route ?? f.route });
        result = await adminRequest<DocumentPublic>(path, {
            method: "PUT",
            body: formData,
            errorMessage: "Не удалось заменить файл",
        });
    }

    return result;
};

export default updateDocument;
