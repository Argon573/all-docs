import { useState, type ChangeEvent, type DragEvent } from "react";

interface Props {
    file: File | null;
    onChange: (file: File | null) => void;
    inputId: string;
    hint?: string;
}

const FileDropZone = ({ file, onChange, inputId, hint }: Props) => {
    const [isDragOver, setIsDragOver] = useState(false);

    const onDragOver = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOver(true);
    };
    const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOver(false);
    };
    const onDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files?.[0]) onChange(e.dataTransfer.files[0]);
    };
    const onInput = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) onChange(e.target.files[0]);
    };

    return (
        <div
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
                isDragOver
                    ? "border-blue-500 bg-blue-50/50"
                    : file
                        ? "border-emerald-400 bg-emerald-50/30"
                        : "border-slate-200 hover:border-blue-400 hover:bg-slate-50/50"
            }`}
        >
            <input type="file" id={inputId} onChange={onInput} accept=".docx,.pdf,.doc" className="hidden" />
            <label htmlFor={inputId} className="cursor-pointer space-y-2 block">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 0115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                </div>
                {file ? (
                    <div>
                        <p className="text-sm font-semibold text-emerald-700 truncate max-w-xs mx-auto">{file.name}</p>
                        <p className="text-xs text-slate-400 mt-1">
                            {(file.size / (1024 * 1024)).toFixed(2)} MB • Нажмите, чтобы заменить
                        </p>
                    </div>
                ) : (
                    <div>
                        <p className="text-sm font-semibold text-slate-700">
                            Перетащите файл сюда или <span className="text-blue-600">выберите на диске</span>
                        </p>
                        <p className="text-xs text-slate-400 mt-1">{hint ?? "Поддерживаются .docx, .pdf, .doc"}</p>
                    </div>
                )}
            </label>
        </div>
    );
};

export default FileDropZone;
