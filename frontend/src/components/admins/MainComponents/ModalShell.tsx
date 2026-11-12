import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface Props {
    title: string;
    onClose: () => void;
    children: ReactNode;
    maxWidth?: string;
}

const ModalShell = ({ title, onClose, children, maxWidth = "max-w-xl" }: Props) => {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [onClose]);

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 backdrop-blur-sm p-4 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label={title}
        >
            <div className={`bg-white w-full ${maxWidth} rounded-3xl shadow-2xl border border-slate-100 overflow-hidden my-8`}>
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                    <h3 className="text-lg font-bold text-slate-800">{title}</h3>
                    <button
                        onClick={onClose}
                        type="button"
                        aria-label="Закрыть"
                        className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-all"
                    >
                        ✕
                    </button>
                </div>
                {children}
            </div>
        </div>,
        document.body,
    );
};

export default ModalShell;
