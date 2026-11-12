import { useEffect } from "react";

export const DEFAULT_TITLE = "ВсеБланки — Скачать ДКП авто, договоры, заявления и акты";

const setMeta = (name: string, content: string | null) => {
    let el = document.head.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
    if (content === null) return;
    if (!el) {
        el = document.createElement("meta");
        el.name = name;
        document.head.appendChild(el);
    }
    el.content = content;
};

/**
 * Простое обновление title / meta description без сторонних библиотек.
 * При размонтировании возвращает прежние значения.
 */
export const usePageMeta = (title?: string | null, description?: string | null) => {
    useEffect(() => {
        if (!title && !description) return;
        const prevTitle = document.title;
        const descEl = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
        const prevDesc = descEl?.content ?? null;

        if (title) document.title = title;
        if (description) setMeta("description", description);

        return () => {
            document.title = prevTitle;
            if (description && prevDesc !== null) setMeta("description", prevDesc);
        };
    }, [title, description]);
};
