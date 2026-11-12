import { apiUrl, readError } from "./http.ts";
import type { DownloadFormat } from "./types.ts";

const filenameFromHeader = (header: string | null): string | null => {
    if (!header) return null;
    const utf = /filename\*=UTF-8''([^;]+)/i.exec(header);
    if (utf) {
        try {
            return decodeURIComponent(utf[1]);
        } catch {
            /* fallthrough */
        }
    }
    const plain = /filename="?([^";]+)"?/i.exec(header);
    return plain ? plain[1] : null;
};

const downloadFile = async (route: string, format?: DownloadFormat): Promise<void> => {
    const params = new URLSearchParams({ route });
    if (format) params.set("format", format);

    const response = await fetch(`${apiUrl}/catalog/getDoc?${params.toString()}`, { credentials: "include" });
    if (!response.ok) {
        throw new Error(await readError(response, "Не удалось скачать файл"));
    }

    const blob = await response.blob();
    const name =
        filenameFromHeader(response.headers.get("Content-Disposition")) ??
        (format ? `${route.replace(/\.[^.]+$/, "")}.${format}` : route);

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
};

export default downloadFile;
