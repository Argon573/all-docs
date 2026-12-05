import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import Catalog from "./Catalog.tsx";
import SearchResults from "./SearchResults.tsx";
import search from "../api/search.ts";
import type { DocumentPublic } from "../api/types.ts";

const Hero = () => {
    const [params, setParams] = useSearchParams();
    const location = useLocation();
    const query = (params.get("str") ?? "").trim();

    const [value, setValue] = useState(params.get("str") ?? "");
    const [searchResults, setSearchResults] = useState<DocumentPublic[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const searchActive = query !== "";

    // Синхронизация: ?str= в адресе -> поле ввода и результаты поиска
    useEffect(() => {
        setValue(query);
        if (!query) {
            setSearchResults([]);
            setError(null);
            setLoading(false);
            return;
        }

        let cancelled = false;
        setLoading(true);
        setError(null);
        search(query)
            .then((results) => {
                if (!cancelled) setSearchResults(results);
            })
            .catch((e: unknown) => {
                console.error(e);
                if (!cancelled) {
                    setSearchResults([]);
                    setError("Не удалось выполнить поиск. Попробуйте ещё раз.");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [query]);

    // Переход по якорю /#categories (например, из шапки с другой страницы)
    useEffect(() => {
        if (location.hash !== "#categories") return;
        document.getElementById("categories")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, [location.hash, searchActive]);

    const submit = () => {
        const trimmed = value.trim();
        if (trimmed === query) return;
        setParams(trimmed ? { str: trimmed } : {});
    };

    const clear = () => {
        setValue("");
        setParams({});
        inputRef.current?.focus();
    };

    return (
        <section id="hero" className="pt-12 pb-8 px-4 max-w-7xl mx-auto text-center">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight max-w-3xl mx-auto">
                Каталог шаблонов документов <span className="text-blue-600">в одном месте</span>
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-500 max-w-xl mx-auto">
                Поиск по названию и алиасам, категории, скачивание DOCX и PDF
            </p>

            <form
                role="search"
                onSubmit={(e) => {
                    e.preventDefault();
                    submit();
                }}
                className="mt-8 max-w-2xl mx-auto relative shadow-[0_10px_25px_-5px_rgba(14,165,233,0.15)] rounded-2xl"
            >
                <input
                    ref={inputRef}
                    type="search"
                    aria-label="Поиск документов"
                    placeholder="Например: договор аренды, заявление..."
                    className="w-full pl-5 pr-36 py-4 text-sm sm:text-base bg-white/90 backdrop-blur-md rounded-2xl border border-white/80 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all text-slate-800 placeholder-slate-400 [&::-webkit-search-cancel-button]:hidden"
                    value={value}
                    onChange={(e) => {
                        setValue(e.target.value);
                        if (!e.target.value.trim() && query) setParams({});
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "Escape") {
                            e.preventDefault();
                            clear();
                        }
                    }}
                />
                {value && (
                    <button
                        type="button"
                        aria-label="Очистить поиск"
                        onClick={clear}
                        className="absolute right-24 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-all"
                    >
                        ✕
                    </button>
                )}
                <button
                    type="submit"
                    disabled={loading}
                    aria-label="Найти документы"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-xl shadow-md shadow-blue-500/20 active:scale-95 transition-all disabled:opacity-50"
                >
                    {loading ? "Поиск..." : "Найти"}
                </button>
            </form>

            <div className="mt-8" aria-live="polite">
                {searchActive ? (
                    loading ? (
                        <div className="py-8 text-slate-500 font-medium">Ищем документы...</div>
                    ) : (
                        <SearchResults documents={searchResults} query={query} error={error} />
                    )
                ) : (
                    <Catalog />
                )}
            </div>
        </section>
    );
};

export default Hero;
