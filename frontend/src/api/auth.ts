const apiLink = import.meta.env.VITE_API_ADDRESS;

export interface AuthPayload {
    login: string;
    pass: string;
}

export interface AuthResponse {
    token: string;
}

export const authenticate = async (data: AuthPayload): Promise<AuthResponse> => {
    const link = `${apiLink}/admin/auth`;

    const response = await fetch(link, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
    });


    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Ошибка аутентификации (${response.status})`);
    }

    const result: AuthResponse = await response.json();
    return result;
};

export default authenticate;