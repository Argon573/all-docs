import { useState } from "react";
import ModalShell from "./ModalShell.tsx";

interface Props {
    isOpen: boolean;
    title: string;
    message: React.ReactNode;
    confirmLabel?: string;
    onClose: () => void;
    /** Бросает ошибку — текст будет показан в окне */
    onConfirm: () => Promise<void>;
}

const ConfirmModal = ({ isOpen, title, message, confirmLabel = "Да, удалить", onClose, onConfirm }: Props) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!isOpen) return null;

    const handle = async () => {
        setLoading(true);
        setError(null);
        try {
            await onConfirm();
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Не удалось выполнить действие");
        } finally {
            setLoading(false);
        }
    };

    return (
        <ModalShell title={title} onClose={onClose} maxWidth="max-w-md">
            <div className="p-6 space-y-5">
                <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
                {error && (
                    <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-xs font-medium">
                        {error}
                    </div>
                )}
                <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-all disabled:opacity-50"
                    >
                        Отмена
                    </button>
                    <button
                        type="button"
                        onClick={handle}
                        disabled={loading}
                        className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white text-sm font-semibold rounded-xl shadow-md shadow-rose-500/20 active:scale-95 transition-all"
                    >
                        {loading ? "Удаление..." : confirmLabel}
                    </button>
                </div>
            </div>
        </ModalShell>
    );
};

export default ConfirmModal;
