import { useEffect, useState } from "react";
import { NavLink } from 'react-router-dom';
import getCategories from "../../api/getCategories.ts";
import type { Category } from "../../api/types.ts";

const Footer = () => {
    const [categories, setCategories] = useState<Category[]>([]);

    useEffect(() => {
        getCategories()
            .then((res) => setCategories((res ?? []).filter((c) => (c.docCount ?? 0) > 0)))
            .catch((err: unknown) => console.error(err));
    }, []);

    // Показываем категории, в которых реально есть документы (максимум 5)
    const topCategories = [...categories]
        .sort((a, b) => (b.docCount ?? 0) - (a.docCount ?? 0))
        .slice(0, 5);

    return (
        <footer className="bg-slate-900 text-slate-400 mt-20 border-t border-slate-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">

                    {/* Колонка 1: О проекте */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 text-white font-bold text-xl">
                            <span className="text-2xl">📄</span>
                            <span>Все<span className="text-blue-500">Бланки</span></span>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-400">
                            База бланков, договоров и образцов документов РФ. Скачивайте готовые файлы в форматах DOCX и PDF.
                        </p>
                    </div>

                    {/* Колонка 2: Категории (из API) */}
                    {topCategories.length > 0 && (
                        <div>
                            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
                                Категории
                            </h4>
                            <ul className="space-y-2.5 text-xs">
                                {topCategories.map((c) => (
                                    <li key={c.id}>
                                        <NavLink to={`/catalog/${c.id}`} className="hover:text-blue-400 transition-colors">
                                            {c.category}
                                        </NavLink>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Колонка 3: Навигация и дисклеймер */}
                    <div>
                        <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
                            Разделы
                        </h4>
                        <ul className="space-y-2.5 text-xs">
                            <li>
                                <NavLink to="/" className="hover:text-blue-400 transition-colors">
                                    Главная
                                </NavLink>
                            </li>
                            <li>
                                <NavLink to={{ pathname: "/", hash: "#categories" }} className="hover:text-blue-400 transition-colors">
                                    Каталог документов
                                </NavLink>
                            </li>
                            <li className="text-slate-500 text-[11px] pt-2 leading-relaxed">
                                Все материалы носят ознакомительный характер и не являются юридической консультацией.
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="pt-8 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
                    <p>© {new Date().getFullYear()} ВсеБланки. Все права защищены.</p>
                    <p className="text-center sm:text-right">
                        Политика конфиденциальности и пользовательское соглашение — скоро.
                    </p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
