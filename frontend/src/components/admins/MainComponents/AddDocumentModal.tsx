import { useState, useEffect, type FormEvent } from "react";
import uploadDocument from "../../../api/uploadDocument.ts";
import getCategories from "../../../api/getCategories.ts";
import type { Category } from "../../../api/types.ts";
import ModalShell from "./ModalShell.tsx";
import FileDropZone from "./FileDropZone.tsx";
import AliasEditor from "./AliasEditor.tsx";
import DocumentFormFields, { emptyDocumentForm, parseRelatedIds, type DocumentFormState } from "./DocumentFormFields.tsx";

interface AddDocumentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

const AddDocumentModal = ({ isOpen, onClose, onSuccess }: AddDocumentModalProps) => {
    const [file, setFile] = useState<File | null>(null);
    const [form, setForm] = useState<DocumentFormState>(emptyDocumentForm);
    const [aliases, setAliases] = useState<string[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        getCategories()
            .then((res) => setCategories(res ?? []))
            .catch((err: unknown) => console.error(err));
    }, [isOpen]);

    if (!isOpen) return null;

    const reset = () => {
        setFile(null);
        setForm(emptyDocumentForm);
        setAliases([]);
        setError(null);
    };

    const handleClose = () => {
        reset();
        onClose();
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!file) {
            setError("Пожалуйста, выберите файл для загрузки");
            return;
        }
        if (!form.categoryTag.trim()) {
            setError("Укажите категорию документа");
            return;
        }

        try {
            setLoading(true);
            await uploadDocument({
                file,
                aliases,
                fileName: form.fileName.trim(),
                categoryTag: form.categoryTag,
                about: form.about,
                shortDescription: form.shortDescription,
                instruction: form.instruction,
                tip: form.tip,
                seoTitle: form.seoTitle,
                metaDescription: form.metaDescription,
                h1: form.h1,
                route: form.route,
                published: form.published,
                relatedIds: parseRelatedIds(form.relatedIds),
            });
            reset();
            onSuccess?.();
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Не удалось загрузить документ");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ModalShell title="Загрузка нового документа" onClose={handleClose}>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
                {error && (
                    <div role="alert" className="p-3.5 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-xs font-medium">
                        {error}
                    </div>
                )}

                <FileDropZone file={file} onChange={setFile} inputId="add-doc-file" />

                <DocumentFormFields value={form} onChange={setForm} categories={categories} showRoute />

                <AliasEditor
                    aliases={aliases.map((alias) => ({ alias }))}
                    onAdd={(alias) => setAliases((prev) => [...prev, alias])}
                    onRemove={(_, index) => setAliases((prev) => prev.filter((__, i) => i !== index))}
                />

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                    >
                        Отмена
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/20 active:scale-95 transition-all"
                    >
                        {loading ? "Загрузка..." : "Загрузить документ"}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};

export default AddDocumentModal;
