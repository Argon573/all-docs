import { NavLink } from "react-router-dom";
import type { DocumentPublic } from "../api/types.ts";
import { getAvailableFormats } from "../api/types.ts";
import DownloadButtons from "./DownloadButtons.tsx";

export type { DocumentItem } from "../api/types.ts";

export interface DocumentElementProps {
    documentData: DocumentPublic;
}

const DocumentElement = ({ documentData }: DocumentElementProps) => {
    const formats = getAvailableFormats(documentData);
    const subtitle =
        documentData.shortDescription ||
        (formats.length > 0 ? `Готовый бланк (${formats.map((f) => `.${f}`).join(" / ")})` : null);

    return (
        <div
            className="group relative flex items-center justify-between p-4 sm:p-5 bg-white/70 backdrop-blur-md
             rounded-2xl border border-white/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-[0_15px_30px_-5px_rgba(56,189,248,0.2)]
              hover:border-blue-200 hover:-translate-y-1 hover:scale-[1.01] transition-all duration-300"
        >
            {/* Левая часть: иконка файла и название (растянутая ссылка на всю карточку) */}
            <div className="flex items-center gap-3 sm:gap-4 min-w-0 pr-3">
                <div className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center font-semibold text-lg border border-blue-100/60 group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300 shadow-sm">
                    📄
                </div>

                <div className="flex flex-col min-w-0 text-left">
                    <h4 className="font-semibold text-slate-800 text-sm sm:text-base group-hover:text-blue-600 transition-colors leading-snug line-clamp-2">
                        <NavLink
                            to={`/documents/${documentData.id}`}
                            className="after:absolute after:inset-0 after:content-[''] after:rounded-2xl focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-blue-500"
                        >
                            {documentData.document}
                        </NavLink>
                    </h4>
                    {subtitle && (
                        <span className="text-xs text-slate-400 mt-1 font-medium line-clamp-1">{subtitle}</span>
                    )}
                </div>
            </div>

            {/* Правая часть: кнопки только для доступных форматов (не вложены в ссылку) */}
            <div className="shrink-0">
                <DownloadButtons route={documentData.route} formats={formats} />
            </div>
        </div>
    );
};

export default DocumentElement;
