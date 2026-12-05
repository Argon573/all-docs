import { useEffect, useState } from "react";
import getDocuments from "../api/getDocuments.ts";
import { useParams, useNavigate } from "react-router-dom";
import DocumentElement from "./DocumentElement.tsx";
import { IoArrowBack } from "react-icons/io5";
import getCategoryFromTag from "../api/getCategoryFromTag.ts";
import type { Category, DocumentPublic } from "../api/types.ts";
import { usePageMeta } from "../seo.ts";
import { SITE_NAME } from "../brand.ts";

const DocumentsCatalog = () => {
    const { tag } = useParams<{ tag: string }>();
    const navigate = useNavigate();

    const [catalog, setCatalog] = useState<DocumentPublic[]>([]);
    const [category, setCategory] = useState<Category | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!tag) return;
        let cancelled = false;
        setLoading(true);
        setError(null);

        // Документы и категорию грузим независимо: ошибка категории не должна прятать документы
        Promise.allSettled([getDocuments(tag), getCategoryFromTag(tag)]).then(([docs, cat]) => {
            if (cancelled) return;
            if (docs.status === "fulfilled") {
                setCatalog(docs.value ?? []);
            } else {
                console.error(docs.reason);
                setCatalog([]);
                setError("Не удалось загрузить документы.");
            }
            setCategory(cat.status === "fulfilled" ? cat.value : null);
            setLoading(false);
        });

        return () => {
            cancelled = true;
        };
    }, [tag]);

    usePageMeta(
        category ? `${category.category} — скачать бланки | ${SITE_NAME}` : null,
        category?.description || null,
    );

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto px-4 pt-6 pb-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {[...Array(6)].map((_, i) => (
                    <div
                        key={i}
                        className="h-24 bg-white/40 animate-pulse rounded-2xl border border-white/60 shadow-sm"
                    />
                ))}
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto px-4 py-6">
            <button
                type="button"
                onClick={() => navigate(-1)}
                className="btn text-slate-600 hover:text-slate-900 mb-6 text-sm inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 bg-white/70 hover:bg-white rounded-xl border border-slate-200/80 shadow-sm transition-all active:scale-95"
            >
                <IoArrowBack /> назад
            </button>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
                {category?.category || "Категория"}
            </h1>
            {category?.description && (
                <p className="text-sm text-slate-500 mb-6 max-w-3xl">{category.description}</p>
            )}

            {error ? (
                <div role="alert" className="py-8 text-slate-500 font-medium">{error}</div>
            ) : catalog.length === 0 ? (
                <div className="py-8 text-slate-500 font-medium">В этой категории пока нет документов</div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                    {catalog.map((doc) => (
                        <DocumentElement key={doc.id} documentData={doc} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default DocumentsCatalog;
