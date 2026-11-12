import { useState, type FormEvent } from "react";
import updateCategory from "../../../api/updateCategory.ts";
import type { Category } from "../../../api/types.ts";
import ModalShell from "./ModalShell.tsx";

interface Props {
    category: Category;
    isOpen: boolean;
    onClose: () => void;
    onSaved: () => void;
}

const inputCls =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all";
const labelCls = "block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5";

const EditCategoryModal = ({ category, isOpen, onClose, onSaved }: Props) => {
    const [name, setName] = useState(category.category);
    const [route, setRoute] = useState(category.route ?? "");
    const [description, setDescription] = useState(category.description ?? "");
    const [sortOrder, setSortOrder] = useState(String(category.sortOrder ?? 0));
    const [published, setPublished] = useState(category.published ?? true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!isOpen) return null;

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!name.trim()) {
            setError("Укажите название категории");
            return;
        }
        const order = Number(sortOrder);
        try {
            setLoading(true);
            await updateCategory(category.id, {
                category: name.trim(),
                route: route.trim(),
                description: description.trim(),
                published,
                sortOrder: Number.isFinite(order) ? order : 0,
            });
            onSaved();
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Не удалось сохранить категорию");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ModalShell title="Редактирование категории" onClose={onClose}>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
                {error && (
                    <div role="alert" className="p-3.5 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-xs font-medium">
                        {error}
                    </div>
                )}
                <div>
                    <label className={labelCls} htmlFor="cat-name">Название *</label>
                    <input id="cat-name" type="text" value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} />
                </div>
                <div>
                    <label className={labelCls} htmlFor="cat-tag">Тег (нельзя изменить)</label>
                    <input id="cat-tag" type="text" value={category.id} disabled className={`${inputCls} opacity-60`} />
                </div>
                <div>
                    <label className={labelCls} htmlFor="cat-route">Route</label>
                    <input id="cat-route" type="text" value={route} onChange={(e) => setRoute(e.target.value)} className={inputCls} />
                </div>
                <div>
                    <label className={labelCls} htmlFor="cat-desc">Описание</label>
                    <textarea id="cat-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputCls} resize-none`} />
                </div>
                <div>
                    <label className={labelCls} htmlFor="cat-order">Порядок сортировки</label>
                    <input id="cat-order" type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={inputCls} />
                </div>
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer select-none">
                    <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="w-4 h-4 accent-blue-600" />
                    Опубликована (видна на сайте)
                </label>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                    <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all">
                        Отмена
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/20 active:scale-95 transition-all"
                    >
                        {loading ? "Сохранение..." : "Сохранить"}
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};

export default EditCategoryModal;
