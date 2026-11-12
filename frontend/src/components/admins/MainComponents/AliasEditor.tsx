import { useState } from "react";

export interface AliasEditorItem {
    /** id есть только у уже сохранённых алиасов */
    id?: number;
    alias: string;
}

interface Props {
    aliases: AliasEditorItem[];
    onAdd: (alias: string) => void | Promise<void>;
    onRemove: (item: AliasEditorItem, index: number) => void | Promise<void>;
    disabled?: boolean;
}

const AliasEditor = ({ aliases, onAdd, onRemove, disabled }: Props) => {
    const [input, setInput] = useState("");

    const add = async () => {
        const value = input.trim().replace(/^,|,$/g, "").trim();
        if (!value) return;
        if (aliases.some((a) => a.alias.toLowerCase() === value.toLowerCase())) {
            setInput("");
            return;
        }
        await onAdd(value);
        setInput("");
    };

    return (
        <div>
            <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5" htmlFor="alias-input">
                Алиасы / ключевые слова для поиска
            </label>
            <div className="flex gap-2 mb-2">
                <input
                    id="alias-input"
                    type="text"
                    placeholder="Добавить алиас и нажать Enter..."
                    value={input}
                    disabled={disabled}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            void add();
                        }
                    }}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all"
                />
                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void add()}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-all disabled:opacity-50"
                >
                    Добавить
                </button>
            </div>
            {aliases.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                    {aliases.map((item, index) => (
                        <span
                            key={item.id ?? `${item.alias}-${index}`}
                            className="bg-blue-50 text-blue-700 text-xs font-medium px-2.5 py-1 rounded-lg border border-blue-100 flex items-center gap-1.5"
                        >
                            {item.alias}
                            <button
                                type="button"
                                disabled={disabled}
                                aria-label={`Удалить алиас ${item.alias}`}
                                onClick={() => void onRemove(item, index)}
                                className="text-blue-400 hover:text-blue-800 font-bold disabled:opacity-50"
                            >
                                ✕
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AliasEditor;
