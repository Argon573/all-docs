import { useEffect, useState, type FormEvent } from "react";
import getAdminDocument from "../../../api/getAdminDocument.ts";
import getCategories from "../../../api/getCategories.ts";
import updateDocument from "../../../api/updateDocument.ts";
import { addAlias, deleteAlias, listAliases, type AliasItem } from "../../../api/aliases.ts";
import { getAvailableFormats, type Category, type DocumentPublic, type ID } from "../../../api/types.ts";
import ModalShell from "./ModalShell.tsx";
import FileDropZone from "./FileDropZone.tsx";
import AliasEditor from "./AliasEditor.tsx";
import DocumentFormFields, { emptyDocumentForm, parseRelatedIds, type DocumentFormState } from "./DocumentFormFields.tsx";

interface EditDocumentModalProps {
    docId: ID;
    isOpen: boolean;
    onClose: () => void;
    /** Вызывается после успешного сохранения — родитель обновляет список */
    onSaved: () => void;
}

const toForm = (doc: DocumentPublic): DocumentFormState => ({
    fileName: doc.document ?? "",
    categoryTag: doc.categoryTag ?? "",
    about: doc.about ?? "",
    shortDescription: doc.shortDescription ?? "",
    instruction: doc.instruction ?? "",
    tip: doc.tip ?? "",
    seoTitle: doc.seoTitle ?? "",
    metaDescription: doc.metaDescription ?? "",
    h1: doc.h1 ?? "",
    route: "",
    published: doc.published ?? true,
    relatedIds: (doc.relatedIDs ?? (doc.related ?? []).map((r) => Number(r.id))).join(", "),
});

const EditDocumentModal = ({ docId, isOpen, onClose, onSaved }: EditDocumentModalProps) => {
    const [doc, setDoc] = useState<DocumentPublic | null>(null);
    const [form, setForm] = useState<DocumentFormState>(emptyDocumentForm);
    const [aliases, setAliases] = useState<AliasItem[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [aliasBusy, setAliasBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;
        setLoading(true);
        setError(null);
        setFile(null);

        Promise.all([getAdminDocument(docId), listAliases(docId), getCategories()])
            .then(([d, al, cats]) => {
                if (cancelled) return;
                setDoc(d);
                setForm(toForm(d));
                setAliases(al);
                setCategories(cats ?? []);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof Error ? err.message : "Не удалось загрузить документ");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [isOpen, docId]);

    if (!isOpen) return null;

    const handleAddAlias = async (alias: string) => {
        setAliasBusy(true);
        setError(null);
        try {
            const created = await addAlias(docId, alias);
            setAliases((prev) => [...prev, created]);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Не удалось добавить алиас");
        } finally {
            setAliasBusy(false);
        }
    };

    const handleRemoveAlias = async (item: { id?: number }) => {
        if (item.id === undefined) return;
        setAliasBusy(true);
        setError(null);
        try {
            await deleteAlias(item.id);
            setAliases((prev) => prev.filter((a) => a.id !== item.id));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Не удалось удалить алиас");
        } finally {
            setAliasBusy(false);
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!form.fileName.trim()) {
            setError("Укажите название документа");
            return;
        }
        if (!form.categoryTag) {
            setError("Выберите категорию");
            return;
        }

        try {
            setSaving(true);
            await updateDocument(docId, {
                file,
                fileName: form.fileName.trim(),
                categoryTag: form.categoryTag,
                about: form.about,
                shortDescription: form.shortDescription,
                instruction: form.instruction,
                tip: form.tip,
                seoTitle: form.seoTitle,
                metaDescription: form.metaDescription,
                h1: form.h1,
                published: form.published,
                relatedIds: parseRelatedIds(form.relatedIds),
            });
            onSaved();
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Не удалось сохранить документ");
        } finally {
            setSaving(false);
        }
    };

    const currentFormats = doc ? getAvailableFormats(doc) : [];

    return (
        <ModalShell title="Редактирование документа" onClose={onClose}>
            {loading ? (
                <div className="p-10 text-center text-sm text-slate-500">Загрузка...</div>
            ) : !doc ? (
                <div className="p-6 space-y-4">
                    <div role="alert" className="p-3.5 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-xs font-medium">
                        {error ?? "Документ не найден"}
                    </div>
                    <div className="text-right">
                        <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">
                            Закрыть
                        </button>
                    </div>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {error && (
                        <div role="alert" className="p-3.5 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-xs font-medium">
                            {error}
                        </div>
                    )}

                    <div>
                        <p className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                            Файл{currentFormats.length > 0 && <> (сейчас: {currentFormats.map((f) => f.toUpperCase()).join(" / ")})</>}
                        </p>
                        <FileDropZone
                            file={file}
                            onChange={setFile}
                            inputId="edit-doc-file"
                            hint="Выберите файл, чтобы заменить текущий (.docx, .pdf, .doc). Формат определяется автоматически"
                        />
                    </div>

                    <DocumentFormFields value={form} onChange={setForm} categories={categories} />

                    <AliasEditor
                        aliases={aliases}
                        onAdd={handleAddAlias}
                        onRemove={handleRemoveAlias}
                        disabled={aliasBusy || saving}
                    />

                    <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
                        >
                            Отмена
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/20 active:scale-95 transition-all"
                        >
                            {saving ? "Сохранение..." : "Сохранить"}
                        </button>
                    </div>
                </form>
            )}
        </ModalShell>
    );
};

export default EditDocumentModal;
