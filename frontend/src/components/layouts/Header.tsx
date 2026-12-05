import { NavLink, useNavigate } from "react-router-dom";
import { SITE_NAME } from "../../brand.ts";

const Header = () => {
    const navigate = useNavigate();

    const goToCategories = (e: React.MouseEvent) => {
        e.preventDefault();
        navigate({ pathname: "/", search: "", hash: "#categories" });
        // Если мы уже на главной и адрес не изменился — прокручиваем вручную
        requestAnimationFrame(() => {
            document.getElementById("categories")?.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    };

    return (
        <header
            className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] flex items-center">
            <div className="max-w-7xl w-full mx-auto px-4 h-16 flex items-center justify-between gap-10">
                <div className="flex items-center gap-3">
                    <NavLink to={"/"}
                        aria-label={`${SITE_NAME} — на главную`}
                        className="w-10 h-10 bg-blue-600 rounded-xl shadow-md shadow-blue-500/30 flex items-center justify-center text-white font-bold text-xl">{SITE_NAME.charAt(0)}
                    </NavLink>
                    <NavLink to={"/"} className="font-bold text-xl text-slate-800 tracking-tight">{SITE_NAME}</NavLink>
                </div>

                <div className="flex items-center gap-3">
                    <a href="/#categories"
                       onClick={goToCategories}
                       className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md shadow-blue-500/25 active:scale-95 transition-all">Категории</a>
                </div>
            </div>
        </header>
    )
}

export default Header
