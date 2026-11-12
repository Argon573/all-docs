import { authHeaders } from "./http.ts";

const apiLink = import.meta.env.VITE_API_ADDRESS;

const checkToken = async (): Promise<boolean> => {
    try {
        const response = await fetch(`${apiLink}/admin/checkToken`, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                ...authHeaders(),
            },
        });

        return response.ok;
    } catch (error) {
        console.error("Ошибка при проверке токена:", error);
        return false;
    }
};

export default checkToken;
