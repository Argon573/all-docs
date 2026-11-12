import { adminRequest } from "./http.ts";

export type AnalyticsPeriod = "today" | "7d" | "30d" | "all";

export interface QueryStat {
    query: string;
    count: number;
}

export interface Analytics {
    period?: string;
    docQuantity?: number;
    categoryQuantity?: number;
    publishedQuantity?: number;
    viewsTotal?: number;
    downloadsDocxTotal?: number;
    downloadsPdfTotal?: number;
    downloadsDocxPeriod?: number;
    downloadsPdfPeriod?: number;
    downloadsToday?: number;
    conversionPercent?: number;
    topDocument?: { id: number; title: string; views: number; downloads: number } | null;
    topQueries?: QueryStat[] | null;
    emptyQueries?: QueryStat[] | null;
}

const getAnalytics = (period: AnalyticsPeriod): Promise<Analytics> =>
    adminRequest<Analytics>(`/admin/analytics?period=${period}`, {
        errorMessage: "Не удалось получить аналитику",
    });

export default getAnalytics;
