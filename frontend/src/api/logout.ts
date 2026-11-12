import Cookies from "js-cookie";
import { apiUrl, authHeaders } from "./http.ts";

const logout = async (): Promise<void> => {
    try {
        await fetch(`${apiUrl}/admin/logout`, {
            method: "POST",
            credentials: "include",
            headers: { ...authHeaders() },
        });
    } catch (error) {
        console.error("Ошибка при выходе:", error);
    } finally {
        Cookies.remove("token");
    }
};

export default logout;
