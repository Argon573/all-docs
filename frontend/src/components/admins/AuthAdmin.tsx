import { useEffect, useState, type FormEvent } from "react";
import authenticate from "../../api/auth.ts";
import type { AuthPayload } from "../../api/auth.ts";
import CheckToken from "../../api/CheckToken.ts";
import Cookies from "js-cookie";
import { NavLink, useNavigate } from "react-router-dom";
import { SITE_NAME } from "../../brand.ts";

const AuthAdmin = () => {
    const [login, setLogin] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [checkingSession, setCheckingSession] = useState(true);

    const navigate = useNavigate();

    useEffect(() => {
        let cancelled = false;
        const check = async () => {
            const ok = await CheckToken();
            if (cancelled) return;
            if (ok) {
                navigate("/admin", { replace: true });
                return;
            }
            setCheckingSession(false);
        };
        void check();
        return () => {
            cancelled = true;
        };
    }, [navigate]);

    const handleAuth = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const data: AuthPayload = {
            login,
            pass: password,
        };

        try {
            const response = await authenticate(data);
            const token = response.token;

            if (!token || token.trim() === "") {
                setError("Сервер вернул пустой токен");
                return;
            }

            // Дублируем в js-cookie для Authorization: Bearer (если cookie не HttpOnly).
            // Основная сессия — HttpOnly cookie с сервера (credentials: "include").
            Cookies.set("token", token, {
                expires: 1,
                sameSite: "Strict",
                path: "/",
            });

            navigate("/admin", { replace: true });
        } catch (err: unknown) {
            console.error(err);
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError("Ошибка авторизации");
            }
        } finally {
            setLoading(false);
        }
    };

    if (checkingSession) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
                <p className="text-slate-600 font-medium">Проверка сессии...</p>
            </div>
        );
    }

    return (
        <div className="h-screen w-screen flex items-center justify-center flex-col gap-3 bg-linear-to-b from-slate-200 via-sky-50 to-blue-300">
            <div className="flex items-center gap-3 cursor-pointer mb-4">
                <NavLink
                    to={"/"}
                    className="w-10 h-10 bg-blue-600 rounded-xl shadow-md shadow-blue-500/30 flex items-center justify-center text-white font-bold text-xl"
                >
                    D
                </NavLink>
                <NavLink to={"/"} className="font-bold text-xl text-slate-800 tracking-tight">
                    {SITE_NAME}
                </NavLink>
            </div>

            <h1 className="sr-only">Вход в админ-панель</h1>
            <form
                onSubmit={handleAuth}
                className="flex flex-col items-center justify-center gap-3 border-2 border-black p-5 rounded-2xl bg-white/50 backdrop-blur-sm"
            >
                {error && <div className="text-red-600 text-sm font-medium">{error}</div>}

                <div className="flex flex-col gap-1">
                    <label htmlFor="admin-login" className="font-medium">
                        Логин
                    </label>
                    <input
                        type="text"
                        onChange={(e) => setLogin(e.target.value)}
                        value={login}
                        id="admin-login"
                        autoComplete="username"
                        placeholder="Введите логин"
                        className="border-2 border-black rounded-2xl pl-2 focus:placeholder:text-blue-500/80 pt-1 pb-1"
                        required
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label htmlFor="admin-password" className="font-medium">
                        Пароль
                    </label>
                    <input
                        type="password"
                        onChange={(e) => setPassword(e.target.value)}
                        value={password}
                        id="admin-password"
                        autoComplete="current-password"
                        placeholder="Введите пароль"
                        className="border-2 border-black rounded-2xl focus:border-blue-800 focus:placeholder:text-blue-500/80 pl-2 pt-1 pb-1"
                        required
                    />
                </div>

                <div>
                    <button
                        type="submit"
                        disabled={loading}
                        className="border border-black rounded-2xl p-2 pl-4 pr-4 mt-4 shadow-[0_10px_25px_-5px_rgba(56,189,248,0.12)] hover:shadow-[0_20px_35px_-5px_rgba(56,189,248,0.25)] hover:border-blue-800/80 hover:text-blue-800/80 hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {loading ? "Вход..." : "Войти"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AuthAdmin;
