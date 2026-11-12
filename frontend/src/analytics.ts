/**
 * Яндекс.Метрика подключается только если задан VITE_YANDEX_METRIKA_ID.
 * Идентификатор счётчика берётся из окружения (.env), в коде его нет.
 */
type YmFn = ((...args: unknown[]) => void) & { a?: unknown[][]; l?: number };

declare global {
    interface Window {
        ym?: YmFn;
    }
}

export const initAnalytics = (): void => {
    const rawId = import.meta.env.VITE_YANDEX_METRIKA_ID;
    const id = Number(rawId);
    if (!rawId || !Number.isFinite(id) || id <= 0) return;
    if (typeof window === "undefined" || window.ym) return;

    const ym: YmFn = function (...args: unknown[]) {
        (ym.a = ym.a || []).push(args);
    };
    ym.l = Date.now();
    window.ym = ym;

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://mc.yandex.ru/metrika/tag.js?id=${id}`;
    document.head.appendChild(script);

    ym(id, "init", {
        clickmap: true,
        trackLinks: true,
        accurateTrackBounce: true,
        webvisor: true,
    });
};

/** Отправка просмотра страницы при навигации внутри SPA */
export const trackPageView = (url: string): void => {
    const id = Number(import.meta.env.VITE_YANDEX_METRIKA_ID);
    if (!window.ym || !Number.isFinite(id) || id <= 0) return;
    window.ym(id, "hit", url);
};
