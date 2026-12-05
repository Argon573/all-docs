import { useCallback, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import logout from "../../api/logout.ts";
import { SITE_NAME } from "../../brand.ts";
import DashboardStats from "./MainComponents/DashboardStats.tsx"
import DocumentsTable from "./MainComponents/DocumentsTable.tsx"
import ActionButtons from "./MainComponents/ActionButtons.tsx";
import CategoryTable from "./MainComponents/CategoryTable.tsx";

const AdminMain = () => {
    const [activeTab, setActiveTab] = useState<"docs" | "categories">("docs");
    const [docQuery, setDocQuery] = useState("");
    // Увеличивается после любых изменений — таблицы и статистика перезагружаются
    const [refreshKey, setRefreshKey] = useState(0);
    const [loggingOut, setLoggingOut] = useState(false);
    const navigate = useNavigate();

    const handleChanged = useCallback(() => setRefreshKey((k) => k + 1), []);

    const handleLogout = async () => {
        setLoggingOut(true);
        await logout();
        navigate("/admin/auth", { replace: true });
    };

    return (
        <div className="min-h-screen w-full bg-linear-to-b from-slate-200 via-sky-50 to-blue-300 pb-12 font-sans text-slate-800">
            {/* Header */}
            <header className="sticky top-0 z-50 w-full backdrop-blur-md bg-white/75 border-b border-white/40 shadow-sm px-6 py-3">
                <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">

                    {/* Logo & Status */}
                    <div className="flex items-center gap-3">
                        <NavLink
                            to={"/"}
                            className="w-10 h-10 bg-blue-600 rounded-xl shadow-md shadow-blue-500/30 flex items-center justify-center text-white font-bold text-xl hover:bg-blue-700 transition-all active:scale-95"
                        >
                            D
                        </NavLink>
                        <div className="flex items-center gap-2">
                            <NavLink to={"/"} className="font-bold text-xl text-slate-800 tracking-tight">
                                {SITE_NAME}
                            </NavLink>
                            <span className="bg-blue-100 text-blue-700 text-[11px] font-semibold px-2 py-0.5 rounded-md border border-blue-200">
                                admin
                            </span>
                        </div>
                    </div>

                    {/* Поиск по документам */}
                    <div className="hidden md:flex items-center relative w-80">
                        <input
                            type="search"
                            aria-label="Поиск по документам"
                            value={docQuery}
                            onChange={(e) => {
                                setDocQuery(e.target.value);
                                setActiveTab("docs");
                            }}
                            placeholder="Поиск по документам..."
                            className="w-full bg-slate-100/80 text-sm pl-9 pr-4 py-2 rounded-xl border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all"
                        />
                        <svg className="w-4 h-4 text-slate-400 absolute left-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>

                    {/* Right Controls */}
                    <div className="flex items-center gap-3">
                        <NavLink
                            to="/"
                            target="_blank"
                            className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-all flex items-center gap-1.5"
                        >
                            <span>На сайт</span>
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                        </NavLink>

                        <button
                            type="button"
                            onClick={handleLogout}
                            disabled={loggingOut}
                            className="px-3.5 py-1.5 text-xs font-semibold text-rose-600 bg-white hover:bg-rose-50 border border-rose-200 rounded-lg shadow-xs transition-all disabled:opacity-50"
                        >
                            {loggingOut ? "Выход..." : "Выйти"}
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="max-w-7xl mx-auto px-6 pt-8 space-y-6">

                {/* Dashboard Stats */}
                <DashboardStats refreshKey={refreshKey} />

                {/* Section Controls & Tabs */}
                <div className="bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-white/60 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">

                        {/* Tabs */}
                        <div className="flex items-center gap-2 bg-slate-100/80 p-1 rounded-xl w-fit">
                            <button
                                onClick={() => setActiveTab("docs")}
                                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                                    activeTab === "docs"
                                        ? "bg-white text-blue-600 shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                Документы
                            </button>
                            <button
                                onClick={() => setActiveTab("categories")}
                                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                                    activeTab === "categories"
                                        ? "bg-white text-blue-600 shadow-xs"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                Категории
                            </button>
                        </div>

                        {/* Action Buttons */}
                        <ActionButtons activeTab={activeTab} onChanged={handleChanged} />
                    </div>

                    {/* Table View (Documents) */}
                    {activeTab === "docs" && (
                        <DocumentsTable query={docQuery} refreshKey={refreshKey} onChanged={handleChanged} />
                    )}

                    {/* Table View (Categories) */}
                    {activeTab === "categories" && (
                        <CategoryTable refreshKey={refreshKey} onChanged={handleChanged} />
                    )}
                </div>
            </main>
        </div>
    );
};

export default AdminMain;