import getCategories from "../api/getCategories.ts";
import { useEffect, useState } from "react";
import CatalogCard from "./CatalogCard";
import type { Category } from "../api/types.ts";

const Skeleton = () => (
    <div id="categories" className="max-w-6xl mx-auto px-4 pt-6 pb-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {[...Array(6)].map((_, i) => (
            <div
                key={i}
                className="h-24 bg-white/40 animate-pulse rounded-2xl border border-white/60 shadow-sm"
            />
        ))}
    </div>
);

const Catalog = () => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        getCategories()
            .then((res) => setCategories(res ?? []))
            .catch((err: unknown) => {
                console.error(err);
                setError("Не удалось загрузить категории. Попробуйте обновить страницу.");
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <Skeleton />;

    if (error) {
        return (
            <section id="categories" className="max-w-6xl mx-auto px-4 pt-6 pb-16 text-slate-500 font-medium">
                {error}
            </section>
        );
    }

    if (categories.length === 0) {
        return (
            <section id="categories" className="max-w-6xl mx-auto px-4 pt-6 pb-16 text-slate-500 font-medium">
                Пока нет категорий
            </section>
        );
    }

    return (
        <section id="categories" className="catalog max-w-6xl mx-auto px-4 pt-6 pb-16 scroll-mt-24">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {categories.map((category) => (
                    <CatalogCard category={category} key={category.id} />
                ))}
            </div>
        </section>
    );
};

export default Catalog;
