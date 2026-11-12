import { useState } from "react";
import delDoc from "../../../api/delDoc.ts";
import { getAvailableFormats, type DocumentPublic } from "../../../api/types.ts";
import ConfirmModal from "./ConfirmModal.tsx";
import EditDocumentModal from "./EditDocumentModal.tsx";

interface Props {
    doc: DocumentPublic;
    /** Вызывается после изменения/удаления — таблица перезагружает данные */
    onChanged: () => void;
}

const DocumentElement = ({ doc, onChanged }: Props) => {
    const [isEditOpen, setEditOpen] = useState(false);
    const [isDeleteOpen, setDeleteOpen] = useState(false);
    const formats = getAvailableFormats(doc);

    return (
        <>
            <tr className="hover:bg-slate-50/50 transition-colors">
                <td className="py-3 px-2 font-medium text-slate-800">
                    {doc.document}
                    {doc.published === false && (
                        <span className="ml-2 px-2 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-md">
                            Черновик
                        </span>
                    )}
                </td>
                <td className="py-3 px-2 text-slate-500">{doc.categoryName || doc.categoryTag}</td>
                <td className="py-3 px-2 space-x-1">
                    {formats.length === 0 ? (
                        <span className="text-xs text-slate-400">нет файла</span>
                    ) : (
                        formats.map((f) => (
                            <span key={f} className="px-2 py-0.5 text-xs font-semibold bg-blue-50 text-blue-600 rounded-md">
                                {f.toUpperCase()}
                            </span>
                        ))
                    )}
                </td>
                <td className="py-3 px-2 text-right space-x-2 whitespace-nowrap">
                    <button
                        type="button"
                        onClick={() => setEditOpen(true)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-all"
                    >
                        Изменить
                    </button>
                    <button
                        type="button"
                        onClick={() => setDeleteOpen(true)}
                        className="px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                    >
                        Удалить
                    </button>
                </td>
            </tr>

            <EditDocumentModal docId={doc.id} isOpen={isEditOpen} onClose={() => setEditOpen(false)} onSaved={onChanged} />

            <ConfirmModal
                isOpen={isDeleteOpen}
                title="Удаление документа"
                message={
                    <>
                        Вы уверены, что хотите удалить документ{" "}
                        <span className="font-semibold text-slate-800">«{doc.document}»</span>? Это действие нельзя отменить.
                    </>
                }
                onClose={() => setDeleteOpen(false)}
                onConfirm={async () => {
                    await delDoc(doc.id);
                    onChanged();
                }}
            />
        </>
    );
};

export default DocumentElement;
