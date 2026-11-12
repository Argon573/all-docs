import { adminRequest } from "./http.ts";
import type { DocumentPublic } from "./types.ts";

export interface DocumentFields {
    fileName: string;
    categoryTag: string;
    about?: string;
    shortDescription?: string;
    instruction?: string;
    tip?: string;
    seoTitle?: string;
    metaDescription?: string;
    h1?: string;
    route?: string;
    published?: boolean;
    relatedIds?: number[];
}

export interface UploadDocumentParams extends DocumentFields {
    file: File;
    aliases?: string[];
}

export interface UploadDocumentResponse {
    message: string;
    document: DocumentPublic;
    aliases: { id?: number; alias: string }[];
}

/** Заполняет FormData полями документа в формате, который ожидает бэкенд */
export const appendDocumentFields = (formData: FormData, f: DocumentFields) => {
    formData.append("fileName", f.fileName);
    formData.append("category_tag", f.categoryTag);
    formData.append("about", f.about ?? "");
    formData.append("short_description", f.shortDescription ?? "");
    formData.append("instruction", f.instruction ?? "");
    formData.append("tip", f.tip ?? "");
    formData.append("seo_title", f.seoTitle ?? "");
    formData.append("meta_description", f.metaDescription ?? "");
    formData.append("h1", f.h1 ?? "");
    if (f.route && f.route.trim()) formData.append("route", f.route.trim());
    formData.append("published", String(f.published ?? true));
    if (f.relatedIds && f.relatedIds.length > 0) formData.append("related_ids", f.relatedIds.join(","));
};

const uploadDocument = async ({ file, aliases = [], ...fields }: UploadDocumentParams): Promise<UploadDocumentResponse> => {
    const formData = new FormData();
    formData.append("file", file);
    appendDocumentFields(formData, fields);
    aliases.forEach((alias) => {
        if (alias.trim()) formData.append("aliases", alias.trim());
    });

    // Content-Type выставит браузер (multipart boundary)
    return adminRequest<UploadDocumentResponse>("/admin/uploadDocument", {
        method: "POST",
        body: formData,
        errorMessage: "Ошибка загрузки",
    });
};

export default uploadDocument;
