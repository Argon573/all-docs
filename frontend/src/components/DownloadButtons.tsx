import { useState, type MouseEvent } from "react";
import downloadFile from "../api/downloadFile.ts";
import type { DownloadFormat } from "../api/types.ts";

interface DownloadButtonsProps {
    route: string;
    formats: DownloadFormat[];
    variant?: "compact" | "large";
}

/** Кнопки скачивания только для реально доступных форматов */
const DownloadButtons = ({ route, formats, variant = "compact" }: DownloadButtonsProps) => {
    const [busy, setBusy] = useState<DownloadFormat | null>(null);
    const [error, setError] = useState<string | null>(null);

    if (formats.length === 0) return null;

    const handle = async (e: MouseEvent, format: DownloadFormat) => {
        e.preventDefault();
        e.stopPropagation();
        setBusy(format);
        setError(null);
        try {
            await downloadFile(route, format);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Не удалось скачать файл");
        } finally {
            setBusy(null);
        }
    };

    const large = variant === "large";

    return (
        <div className={large ? "flex flex-col gap-2" : "flex flex-col items-end gap-1"}>
            <div className={large ? "flex flex-col sm:flex-row gap-3" : "flex items-center gap-2"}>
                {formats.map((format, index) => {
                    const primary = index === 0;
                    const label = format.toUpperCase();
                    const className = large
                        ? primary
                            ? "flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 px-6 rounded-2xl shadow-lg shadow-blue-500/25 active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-base disabled:opacity-60"
                            : "flex-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-semibold py-3.5 px-6 rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 text-base disabled:opacity-60"
                        : "text-xs sm:text-sm font-semibold text-blue-600 bg-blue-50/80 hover:bg-blue-600 hover:text-white px-3 py-2 rounded-xl transition-all duration-300 disabled:opacity-60";
                    return (
                        <button
                            key={format}
                            type="button"
                            disabled={busy !== null}
                            aria-label={`Скачать в формате ${label}`}
                            onClick={(e) => handle(e, format)}
                            className={`relative z-10 cursor-pointer ${className}`}
                        >
                            {large && (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                            )}
                            <span>{busy === format ? "Загрузка..." : large ? `Скачать ${label}` : label}</span>
                        </button>
                    );
                })}
            </div>
            {error && <p role="alert" className="relative z-10 text-xs text-rose-600">{error}</p>}
        </div>
    );
};

export default DownloadButtons;
