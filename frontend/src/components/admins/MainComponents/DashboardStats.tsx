import { useEffect, useState } from "react";
import getAnalytics, { type Analytics, type AnalyticsPeriod } from "../../../api/getAnalytics.ts";

const PERIODS: { value: AnalyticsPeriod; label: string }[] = [
    { value: "today", label: "Сегодня" },
    { value: "7d", label: "7 дней" },
    { value: "30d", label: "30 дней" },
    { value: "all", label: "Всё время" },
];

const NO_DATA = "Пока нет данных";

const card = "bg-white/80 backdrop-blur-md p-5 rounded-2xl border border-white/60 shadow-sm";

interface Props {
    /** Меняется после изменения данных — перезагрузка аналитики */
    refreshKey?: number;
}

const DashboardStats = ({ refreshKey = 0 }: Props) => {
    const [period, setPeriod] = useState<AnalyticsPeriod>("7d");
    const [data, setData] = useState<Analytics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        getAnalytics(period)
            .then((res) => {
                if (!cancelled) setData(res);
            })
            .catch((err: unknown) => {
                if (!cancelled) setError(err instanceof Error ? err.message : "Не удалось получить аналитику");
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [period, refreshKey]);

    const periodLabel = PERIODS.find((p) => p.value === period)?.label.toLowerCase() ?? "";
    const downloadsPeriod = (data?.downloadsDocxPeriod ?? 0) + (data?.downloadsPdfPeriod ?? 0);
    const views = data?.viewsTotal ?? 0;
    const top = data?.topDocument && data.topDocument.downloads > 0 ? data.topDocument : null;
    const topQueries = data?.topQueries ?? [];
    const emptyQueries = data?.emptyQueries ?? [];

    return (
        <section className="space-y-4" aria-label="Аналитика">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-800">Аналитика</h2>
                <div role="group" aria-label="Период" className="flex items-center gap-1 bg-white/80 p-1 rounded-xl border border-white/60 shadow-sm">
                    {PERIODS.map((p) => (
                        <button
                            key={p.value}
                            type="button"
                            aria-pressed={period === p.value}
                            onClick={() => setPeriod(p.value)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                                period === p.value ? "bg-blue-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"
                            }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>
            </div>

            {error ? (
                <div role="alert" className="p-4 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-sm">
                    {error}
                </div>
            ) : loading && !data ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="h-24 bg-white/40 animate-pulse rounded-2xl border border-white/60 shadow-sm" />
                    ))}
                </div>
            ) : (
                <div className={`space-y-4 transition-opacity ${loading ? "opacity-60" : ""}`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className={card}>
                            <p className="text-xs font-medium text-slate-500">Всего документов</p>
                            <h3 className="text-2xl font-bold text-slate-800 mt-2">{data?.docQuantity ?? 0}</h3>
                            {data?.publishedQuantity !== undefined && (
                                <p className="text-xs text-slate-400 mt-1">опубликовано: {data.publishedQuantity}</p>
                            )}
                        </div>

                        <div className={card}>
                            <p className="text-xs font-medium text-slate-500">Категории</p>
                            <h3 className="text-2xl font-bold text-slate-800 mt-2">{data?.categoryQuantity ?? 0}</h3>
                        </div>

                        <div className={card}>
                            <p className="text-xs font-medium text-slate-500">Скачиваний · {periodLabel}</p>
                            <h3 className="text-2xl font-bold text-slate-800 mt-2">{downloadsPeriod}</h3>
                            <p className="text-xs text-slate-400 mt-1">
                                DOCX: {data?.downloadsDocxPeriod ?? 0} · PDF: {data?.downloadsPdfPeriod ?? 0}
                            </p>
                        </div>

                        <div className={card}>
                            <p className="text-xs font-medium text-slate-500">Топ документ (за всё время)</p>
                            {top ? (
                                <>
                                    <h3 className="text-base font-bold text-slate-800 mt-2 truncate" title={top.title}>{top.title}</h3>
                                    <p className="text-xs text-slate-400 mt-1">скачиваний: {top.downloads}</p>
                                </>
                            ) : (
                                <h3 className="text-sm font-medium text-slate-400 mt-3">{NO_DATA}</h3>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className={card}>
                            <p className="text-xs font-medium text-slate-500">Просмотров документов (за всё время)</p>
                            <h3 className="text-2xl font-bold text-slate-800 mt-2">{views}</h3>
                            <p className="text-xs text-slate-400 mt-1">
                                {views > 0 ? `Конверсия в скачивание: ${(data?.conversionPercent ?? 0).toFixed(1)}%` : NO_DATA}
                            </p>
                        </div>

                        <QueryList title={`Популярные запросы · ${periodLabel}`} items={topQueries} />
                        <QueryList title={`Запросы без результата · ${periodLabel}`} items={emptyQueries} />
                    </div>
                </div>
            )}
        </section>
    );
};

const QueryList = ({ title, items }: { title: string; items: { query: string; count: number }[] }) => (
    <div className={card}>
        <p className="text-xs font-medium text-slate-500">{title}</p>
        {items.length === 0 ? (
            <p className="text-sm font-medium text-slate-400 mt-3">{NO_DATA}</p>
        ) : (
            <ul className="mt-2 space-y-1 text-sm text-slate-700 max-h-40 overflow-y-auto">
                {items.map((q) => (
                    <li key={q.query} className="flex items-center justify-between gap-3">
                        <span className="truncate" title={q.query}>{q.query}</span>
                        <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full shrink-0">{q.count}</span>
                    </li>
                ))}
            </ul>
        )}
    </div>
);

export default DashboardStats;
