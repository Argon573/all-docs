import Cookies from "js-cookie";

export const apiUrl: string = import.meta.env.VITE_API_ADDRESS;

export const authHeaders = (): Record<string, string> => {
    const token = Cookies.get("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
};

/** Достаёт сообщение об ошибке из ответа бэкенда */
export const readError = async (res: Response, fallback: string): Promise<string> => {
    try {
        const data = await res.json();
        if (data && typeof data.error === "string" && data.error) return data.error;
        if (data && typeof data.message === "string" && data.message) return data.message;
    } catch {
        /* тело не JSON */
    }
    return `${fallback} (${res.status})`;
};

interface AdminRequestOptions {
    method?: string;
    json?: unknown;
    body?: BodyInit;
    errorMessage: string;
}

/** Запрос к защищённым /admin/* эндпоинтам (Bearer + cookie) */
export const adminRequest = async <T = unknown>(path: string, opts: AdminRequestOptions): Promise<T> => {
    const headers: Record<string, string> = { ...authHeaders() };
    let body = opts.body;
    if (opts.json !== undefined) {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(opts.json);
    }

    const res = await fetch(`${apiUrl}${path}`, {
        method: opts.method ?? "GET",
        credentials: "include",
        headers,
        body,
    });

    if (!res.ok) {
        throw new Error(await readError(res, opts.errorMessage));
    }

    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
};
