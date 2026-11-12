import { useEffect, useState } from "react";
import type { JSX } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import CheckToken from "../api/CheckToken.ts";

interface ProtectedRouteProps {
    redirectPath?: string;
    children?: JSX.Element;
}

const ProtectedRoute = ({
    redirectPath = "/admin/auth",
    children,
}: ProtectedRouteProps) => {
    const location = useLocation();
    const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

    useEffect(() => {
        let cancelled = false;
        setIsAuthenticated(null);

        const verifyToken = async () => {
            // Проверка через API: HttpOnly cookie уходит с credentials: "include",
            // Bearer — если токен доступен из js-cookie (legacy).
            const isValid = await CheckToken();
            if (!cancelled) setIsAuthenticated(isValid);
        };

        void verifyToken();
        return () => {
            cancelled = true;
        };
    }, [location.pathname]);

    if (isAuthenticated === null) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
                <p className="text-slate-600 font-medium">Проверка доступа...</p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to={redirectPath} replace state={{ from: location.pathname }} />;
    }

    return children ? children : <Outlet />;
};

export default ProtectedRoute;
