import AddDocumentModal from "./AddDocumentModal.tsx";
import { useState } from "react";
import ModalAddCategory from "./ModalAddCategory.tsx";

interface Props {
    activeTab: string;
    /** Вызывается после успешного добавления — родитель обновляет таблицы */
    onChanged: () => void;
}

const ActionButtons = ({ activeTab, onChanged }: Props) => {
    const [isOpen, setOpen] = useState(false);

    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                {activeTab === "docs" ? "Добавить документ" : "Добавить категорию"}
            </button>

            {activeTab === "docs" ? (
                <AddDocumentModal isOpen={isOpen} onClose={() => setOpen(false)} onSuccess={onChanged} />
            ) : (
                <ModalAddCategory isOpen={isOpen} onClose={() => setOpen(false)} onSuccess={onChanged} />
            )}
        </div>
    );
};

export default ActionButtons;
