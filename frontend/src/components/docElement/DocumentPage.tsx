import { Link, useParams } from "react-router-dom";
import getDocFromId from "../../api/getDocFromId.ts";
import { useState, useEffect } from "react";
import { formatDate, getAvailableFormats, type DocumentPublic } from "../../api/types.ts";
import DownloadButtons from "../DownloadButtons.tsx";
import { usePageMeta } from "../../seo.ts";
import { SITE_NAME } from "../../brand.ts";

const clean = (value?: string | null): string => (value ?? "").trim();

const DocumentPage = () => {
    const { id } = useParams<{ id: string }>();

    const [doc, setDoc] = useState<DocumentPublic | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        setLoading(true);
        getDocFromId(id)
            .then((d) => {
                if (!cancelled) setDoc(d);
            })
            .catch((err: unknown) => {
                console.error(err);
                if (!cancelled) setDoc(null);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [id]);

    const heading = clean(doc?.h1) || doc?.document || "";
    usePageMeta(
        doc ? (clean(doc.seoTitle) || heading) + (clean(doc.seoTitle) ? "" : ` — скачать бланк | ${SITE_NAME}`) : null,
        doc ? clean(doc.metaDescription) || clean(doc.shortDescription) || null : null,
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

    if (!doc) {
        return (
            <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-slate-500">
                <p>Документ не найден</p>
                <Link to="/" className="text-blue-600 hover:underline text-sm">На главную</Link>
            </div>
        );
    }

    const formats = getAvailableFormats(doc);
    const updated = formatDate(doc.updatedAt);
    const shortDescription = clean(doc.shortDescription);
    const about = clean(doc.about);
    const instruction = clean(doc.instruction);
    const tip = clean(doc.tip);
    const related = (doc.related ?? []).filter((r) => String(r.id) !== String(doc.id));
    const categoryName = clean(doc.categoryName);

    const hasMeta = Boolean(updated) || formats.length > 0;

    return (
        <div className="min-h-screen bg-slate-50/50 py-8 px-4 sm:px-6 lg:px-8 font-sans text-slate-800">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Хлебные крошки */}
                <nav aria-label="Навигация" className="flex items-center gap-2 text-sm text-slate-500 overflow-x-auto pb-1">
                    <Link to="/" className="hover:text-blue-600 transition-colors whitespace-nowrap">
                        Главная
                    </Link>
                    {doc.categoryTag && (
                        <>
                            <span>/</span>
                            <Link
                                to={`/catalog/${doc.categoryTag}`}
                                className="hover:text-blue-600 transition-colors whitespace-nowrap"
                            >
                                {categoryName || "Каталог"}
                            </Link>
                        </>
                    )}
                    <span>/</span>
                    <span className="text-slate-800 font-medium truncate max-w-[200px] sm:max-w-xs">
                        {doc.document}
                    </span>
                </nav>

                <article className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] space-y-6">
                    <header className="space-y-3">
                        {categoryName && (
                            <Link
                                to={`/catalog/${doc.categoryTag}`}
                                className="inline-block bg-blue-50 text-blue-600 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider hover:bg-blue-100 transition-colors"
                            >
                                {categoryName}
                            </Link>
                        )}
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
                            {heading}
                        </h1>
                        {shortDescription && (
                            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">{shortDescription}</p>
                        )}
                    </header>

                    {hasMeta && (
                        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-600 border-t border-b border-slate-100 py-3">
                            {updated && (
                                <div className="flex items-center gap-1.5">
                                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span>Обновлено: <b>{updated}</b></span>
                                </div>
                            )}
                            {formats.length > 0 && (
                                <div className="flex items-center gap-1.5">
                                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0" />
                                    </svg>
                                    <span>Формат: <b>{formats.map((f) => f.toUpperCase()).join(" / ")}</b></span>
                                </div>
                            )}
                        </div>
                    )}

                    {about && (
                        <section className="space-y-3">
                            <h2 className="text-lg font-semibold text-slate-900">Описание</h2>
                            <p className="text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">{about}</p>
                        </section>
                    )}

                    {instruction && (
                        <section className="space-y-3">
                            <h2 className="text-lg font-semibold text-slate-900">Как заполнить</h2>
                            <p className="text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">{instruction}</p>
                        </section>
                    )}

                    {formats.length > 0 && (
                        <div className="pt-2">
                            <DownloadButtons route={doc.route} formats={formats} variant="large" />
                        </div>
                    )}
                </article>

                {tip && (
                    <aside className="bg-blue-50/60 rounded-2xl p-5 border border-blue-100 flex items-start gap-4">
                        <div className="w-8 h-8 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-600 space-y-1">
                            <p className="font-semibold text-slate-800">Совет</p>
                            <p className="whitespace-pre-line">{tip}</p>
                        </div>
                    </aside>
                )}

                {related.length > 0 && (
                    <section className="space-y-3">
                        <h2 className="text-lg font-semibold text-slate-900">Похожие документы</h2>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {related.map((r) => (
                                <li key={r.id}>
                                    <Link
                                        to={`/documents/${r.id}`}
                                        className="block bg-white/80 hover:bg-white border border-slate-200/80 hover:border-blue-200 rounded-2xl px-4 py-3 text-sm font-medium text-slate-700 hover:text-blue-600 transition-all"
                                    >
                                        {r.document}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </div>
    );
};

export default DocumentPage;
