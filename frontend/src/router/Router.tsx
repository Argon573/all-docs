import { Routes, Route, Navigate } from "react-router-dom";
import AppShell from "../components/AppShell.tsx";
import Hero from "../components/Hero.tsx";
import DocumentsCatalog from "../components/DocumentsCatalog.tsx";
import AuthAdmin from "../components/admins/AuthAdmin.tsx";
import ProtectedRoute from "./ProtectedRoute.tsx";

import AdminMain from "../components/admins/AdminMain.tsx";
import DocumentPage from "../components/docElement/DocumentPage.tsx";

const Router = () => {
    return (
        <Routes>
            {/* Публичные роуты */}
            <Route element={<AppShell />}>
                <Route path="/" element={<Hero />} />
                <Route path="/catalog/:tag" element={<DocumentsCatalog />} />
                <Route path="/documents/:id" element={<DocumentPage />} />
            </Route>

            {/* Страница логина */}
            <Route path="/admin/auth" element={<AuthAdmin />} />

            {/* ЗАЩИЩЕННЫЕ РОУТЫ АДМИНКИ */}
            <Route element={<ProtectedRoute redirectPath="/admin/auth" />}>
                <Route path="/admin" element={<AdminMain />} />
                {/* Совместимость со старым URL */}
                <Route path="/admin/main" element={<Navigate to="/admin" replace />} />
            </Route>

            {/* Редирект для всех несуществующих путей */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
};

export default Router;