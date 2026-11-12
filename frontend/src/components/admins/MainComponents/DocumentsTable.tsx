import DocumentElement from "./DocumentElement";
import getAllDocuments from "../../../api/getAllDocuments.ts";
import { useCallback, useEffect, useState } from "react";
import type { DocumentPublic } from "../../../api/types.ts";

const PAGE_SIZE = 20;

interface Props {
    query?: string;
    /** Меняется после добавления документа/категории — перезагрузка списка */
    refreshKey?: number;
    onChanged?: () => void;
}

const DocumentsTable = ({ query = "", refreshKey = 0, onChanged }: Props) => {
    const [documents, setDocuments] = useState<DocumentPublic[]>([]);
    const [total, setTotal] = useState<number | undefined>(undefined);
    const [page, setPage] = useState(1);
    const [debouncedQuery, setDebouncedQuery] = useState(query);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [localKey, setLocalKey] = useState(0);

    // Дебаунс поиска; при смене запроса возвращаемся на первую страницу
    useEffect(() => {
        const t = setTimeout(() => {
            setDebouncedQuery(query);
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [query]);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        getAllDocuments({ q: debouncedQuery, page, pageSize: PAGE_SIZE })
            .then((res) => {
                if (cancelled) return;
                // Если после удаления текущая страница опустела — шаг назад
                if (res.items.length === 0 && page > 1) {
                    setPage((p) => p - 1);
                    return;
                }
                setDocuments(res.items);
                setTotal(res.total);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof Error ? err.message : "Не удалось загрузить документы");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [debouncedQuery, page, refreshKey, localKey]);

    const handleChanged = useCallback(() => {
        setLocalKey((k) => k + 1);
        onChanged?.();
    }, [onChanged]);

    const totalPages = total !== undefined ? Math.max(1, Math.ceil(total / PAGE_SIZE)) : undefined;
    const hasNext = totalPages !== undefined ? page < totalPages : documents.length === PAGE_SIZE;

    if (error) {
        return (
            <div role="alert" className="p-4 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-sm">
                {error}
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-50" : ""}`}>
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                            <th className="pb-3 px-2">Название</th>
                            <th className="pb-3 px-2">Категория</th>
                            <th className="pb-3 px-2">Формат</th>
                            <th className="pb-3 px-2 text-right">Действия</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                        {documents.map((doc) => (
                            <DocumentElement key={doc.id} doc={doc} onChanged={handleChanged} />
                        ))}
                    </tbody>
                </table>
                {!loading && documents.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-500">
                        {debouncedQuery ? "Ничего не найдено" : "Документов пока нет"}
                    </p>
                )}
            </div>

            {(page > 1 || hasNext) && (
                <div className="flex items-center justify-between pt-2 text-sm text-slate-600">
                    <button
                        type="button"
                        disabled={page <= 1 || loading}
                        onClick={() => setPage((p) => p - 1)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-medium"
                    >
                        ← Назад
                    </button>
                    <span>
                        Страница {page}
                        {totalPages !== undefined && ` из ${totalPages}`}
                        {total !== undefined && ` · всего ${total}`}
                    </span>
                    <button
                        type="button"
                        disabled={!hasNext || loading}
                        onClick={() => setPage((p) => p + 1)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-medium"
                    >
                        Вперёд →
                    </button>
                </div>
            )}
        </div>
    );
};

export default DocumentsTable;
