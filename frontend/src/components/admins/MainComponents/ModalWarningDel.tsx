import delCategory from "../../../api/delCategory.ts";
import type { Category } from "../../../api/types.ts";
import ConfirmModal from "./ConfirmModal.tsx";

interface ModalWarningDelProps {
    category: Category;
    isOpen: boolean;
    onClose: () => void;
    onDelete: (id: string) => void;
}

const ModalWarningDel = ({ category, isOpen, onClose, onDelete }: ModalWarningDelProps) => (
    <ConfirmModal
        isOpen={isOpen}
        title="Удаление категории"
        message={
            <>
                Вы уверены, что хотите удалить категорию{" "}
                <span className="font-semibold text-slate-800">«{category.category}»</span>? Это действие нельзя отменить.
                Категорию с привязанными документами удалить нельзя.
            </>
        }
        onClose={onClose}
        onConfirm={async () => {
            await delCategory(category.id);
            onDelete(category.id);
        }}
    />
);

export default ModalWarningDel;
