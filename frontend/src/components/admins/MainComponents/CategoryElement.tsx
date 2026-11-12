import { useState } from "react";
import type { Category } from "../../../api/types.ts";
import ModalWarningDel from "./ModalWarningDel.tsx";
import EditCategoryModal from "./EditCategoryModal.tsx";

export interface CategoryElementProps {
    category: Category;
    onDelete: (id: string) => void;
    onSaved: () => void;
}

const CategoryElement = ({ category, onDelete, onSaved }: CategoryElementProps) => {
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);

    return (
        <>
            <tr className="hover:bg-slate-50/50 transition-colors">
                <td className="py-3 px-2 font-medium text-slate-800">
                    {category.category}
                    {category.published === false && (
                        <span className="ml-2 px-2 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-md">
                            Скрыта
                        </span>
                    )}
                </td>
                <td className="py-3 px-2 text-slate-400">{category.id}</td>
                <td className="py-3 px-2 text-slate-500">{category.docCount ?? 0}</td>
                <td className="py-3 px-2 text-right space-x-2 whitespace-nowrap">
                    <button
                        type="button"
                        onClick={() => setIsEditOpen(true)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition-all"
                    >
                        Изменить
                    </button>
                    <button
                        type="button"
                        className="px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                        onClick={() => setIsDeleteModalOpen(true)}
                    >
                        Удалить
                    </button>
                </td>
            </tr>

            {/* key: форма перечитывает значения при обновлении категории */}
            <EditCategoryModal
                key={`${category.id}-${category.category}-${category.route}-${category.published}-${category.sortOrder}`}
                category={category}
                isOpen={isEditOpen}
                onClose={() => setIsEditOpen(false)}
                onSaved={onSaved}
            />

            <ModalWarningDel
                category={category}
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onDelete={onDelete}
            />
        </>
    );
};

export default CategoryElement;
