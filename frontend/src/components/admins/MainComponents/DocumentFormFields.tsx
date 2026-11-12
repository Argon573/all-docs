import type { Category } from "../../../api/types.ts";

export interface DocumentFormState {
    fileName: string;
    categoryTag: string;
    about: string;
    shortDescription: string;
    instruction: string;
    tip: string;
    seoTitle: string;
    metaDescription: string;
    h1: string;
    route: string;
    published: boolean;
    /** ID через запятую */
    relatedIds: string;
}

export const emptyDocumentForm: DocumentFormState = {
    fileName: "",
    categoryTag: "",
    about: "",
    shortDescription: "",
    instruction: "",
    tip: "",
    seoTitle: "",
    metaDescription: "",
    h1: "",
    route: "",
    published: true,
    relatedIds: "",
};

export const parseRelatedIds = (value: string): number[] =>
    value
        .split(",")
        .map((p) => Number(p.trim()))
        .filter((n) => Number.isInteger(n) && n > 0);

const labelCls = "block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5";
const inputCls =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white transition-all";

interface Props {
    value: DocumentFormState;
    onChange: (next: DocumentFormState) => void;
    categories: Category[];
    /** Показывать поле route (slug) */
    showRoute?: boolean;
}

const DocumentFormFields = ({ value, onChange, categories, showRoute = false }: Props) => {
    const set = <K extends keyof DocumentFormState>(key: K, v: DocumentFormState[K]) => onChange({ ...value, [key]: v });

    return (
        <>
            <div>
                <label className={labelCls} htmlFor="doc-title">Название документа *</label>
                <input
                    id="doc-title"
                    type="text"
                    placeholder="Например: Договор аренды квартиры"
                    value={value.fileName}
                    onChange={(e) => set("fileName", e.target.value)}
                    required
                    className={inputCls}
                />
            </div>

            <div>
                <label className={labelCls} htmlFor="doc-category">Категория *</label>
                <select
                    id="doc-category"
                    className={inputCls}
                    value={value.categoryTag}
                    required
                    onChange={(e) => set("categoryTag", e.target.value)}
                >
                    <option value="">Выберите категорию</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.category}</option>
                    ))}
                </select>
            </div>

            <div>
                <label className={labelCls} htmlFor="doc-short">Краткое описание</label>
                <input
                    id="doc-short"
                    type="text"
                    value={value.shortDescription}
                    onChange={(e) => set("shortDescription", e.target.value)}
                    className={inputCls}
                />
            </div>

            <div>
                <label className={labelCls} htmlFor="doc-about">Описание документа</label>
                <textarea
                    id="doc-about"
                    rows={3}
                    value={value.about}
                    onChange={(e) => set("about", e.target.value)}
                    className={`${inputCls} resize-none`}
                />
            </div>

            <div>
                <label className={labelCls} htmlFor="doc-instruction">Как заполнить</label>
                <textarea
                    id="doc-instruction"
                    rows={3}
                    value={value.instruction}
                    onChange={(e) => set("instruction", e.target.value)}
                    className={`${inputCls} resize-none`}
                />
            </div>

            <div>
                <label className={labelCls} htmlFor="doc-tip">Совет</label>
                <textarea
                    id="doc-tip"
                    rows={2}
                    value={value.tip}
                    onChange={(e) => set("tip", e.target.value)}
                    className={`${inputCls} resize-none`}
                />
            </div>

            <details className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3">
                <summary className="cursor-pointer text-sm font-semibold text-slate-700">SEO и связи</summary>
                <div className="space-y-4 pt-4">
                    <div>
                        <label className={labelCls} htmlFor="doc-seo-title">SEO-заголовок (title)</label>
                        <input id="doc-seo-title" type="text" value={value.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} className={inputCls} />
                    </div>
                    <div>
                        <label className={labelCls} htmlFor="doc-meta">Meta description</label>
                        <textarea id="doc-meta" rows={2} value={value.metaDescription} onChange={(e) => set("metaDescription", e.target.value)} className={`${inputCls} resize-none`} />
                    </div>
                    <div>
                        <label className={labelCls} htmlFor="doc-h1">Заголовок H1</label>
                        <input id="doc-h1" type="text" value={value.h1} onChange={(e) => set("h1", e.target.value)} className={inputCls} />
                    </div>
                    {showRoute && (
                        <div>
                            <label className={labelCls} htmlFor="doc-route">Route / slug</label>
                            <input id="doc-route" type="text" value={value.route} onChange={(e) => set("route", e.target.value)} className={inputCls} />
                        </div>
                    )}
                    <div>
                        <label className={labelCls} htmlFor="doc-related">ID связанных документов</label>
                        <input
                            id="doc-related"
                            type="text"
                            placeholder="Например: 3, 7, 12"
                            value={value.relatedIds}
                            onChange={(e) => set("relatedIds", e.target.value)}
                            className={inputCls}
                        />
                    </div>
                </div>
            </details>

            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer select-none">
                <input
                    type="checkbox"
                    checked={value.published}
                    onChange={(e) => set("published", e.target.checked)}
                    className="w-4 h-4 accent-blue-600"
                />
                Опубликован (виден на сайте)
            </label>
        </>
    );
};

export default DocumentFormFields;
