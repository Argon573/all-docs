import CategoryElement from "./CategoryElement.tsx";
import type { Category } from "../../../api/types.ts";
import getAdminCategories from "../../../api/getAdminCategories.ts";
import { useCallback, useEffect, useState } from "react";

interface Props {
    refreshKey?: number;
    onChanged?: () => void;
}

const CategoryTable = ({ refreshKey = 0, onChanged }: Props) => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [localKey, setLocalKey] = useState(0);

    useEffect(() => {
        let cancelled = false;
        setError(null);
        getAdminCategories()
            .then((res) => {
                if (!cancelled) setCategories(res ?? []);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof Error ? err.message : "Не удалось загрузить категории");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [refreshKey, localKey]);

    const refresh = useCallback(() => {
        setLocalKey((k) => k + 1);
        onChanged?.();
    }, [onChanged]);

    if (loading) {
        return <div className="py-8 text-center text-sm text-slate-500">Загрузка...</div>;
    }

    if (error) {
        return (
            <div role="alert" className="p-4 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-sm">
                {error}
            </div>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="border-b border-slate-100 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                        <th className="pb-3 px-2">Категория</th>
                        <th className="pb-3 px-2">Тег</th>
                        <th className="pb-3 px-2">Документов</th>
                        <th className="pb-3 px-2 text-right">Действия</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                    {categories.map((category) => (
                        <CategoryElement key={category.id} category={category} onDelete={refresh} onSaved={refresh} />
                    ))}
                </tbody>
            </table>
            {categories.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Категорий пока нет</p>}
        </div>
    );
};

export default CategoryTable;
