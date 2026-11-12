import { NavLink } from 'react-router-dom';
import type { Category } from '../api/types.ts';

export type { Category } from '../api/types.ts';

interface CatalogCardProps {
    category: Category;
}

// Вспомогательная функция для подбора иконки по ID категории
const getCategoryIcon = (id: string) => {
    switch (id) {
        case 'auto_gai': return '🚗';
        case 'sudebnye': return '⚖️';
        case 'nedvizhimost': return '🏠';
        case 'trud': return '💼';
        case 'biznes': return '📊';
        case 'semya': return '📜';
        case 'gpd': return '📝';
        case 'client_defence': return '🛡️';
        case 'taxes': return '💰';
        default: return '📄';
    }
};

const CatalogCard = ({ category }: CatalogCardProps) => {
    return (
        <NavLink to={`/catalog/${category.id}`}
            className="group relative flex items-center gap-4 p-5 sm:p-6 bg-white/70 backdrop-blur-md rounded-2xl border border-white/80 shadow-[0_10px_25px_-5px_rgba(56,189,248,0.12)] hover:shadow-[0_20px_35px_-5px_rgba(56,189,248,0.25)] hover:border-blue-200/80 hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 cursor-pointer"
        >
            <div className="w-12 h-12 shrink-0 bg-sky-100/80 text-2xl rounded-xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300">
                {getCategoryIcon(category.id)}
            </div>

            <div className="flex-1 min-w-0 text-left">
                <h3 className="font-bold text-slate-800 text-base sm:text-lg group-hover:text-blue-600 transition-colors truncate">
                    {category.category}
                </h3>
                <span className="text-xs text-slate-400 font-medium group-hover:text-blue-500 transition-colors flex items-center gap-1 mt-0.5">
                    {typeof category.docCount === "number" && category.docCount > 0
                        ? `Документов: ${category.docCount}`
                        : "Смотреть бланки"}
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                </span>
            </div>
        </NavLink>
    );
};

export default CatalogCard;
