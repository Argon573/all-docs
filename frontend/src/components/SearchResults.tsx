import DocumentElement from "./DocumentElement.tsx";
import type { DocumentPublic } from "../api/types.ts";

interface SearchResultsProps {
    documents: DocumentPublic[];
    query?: string;
    error?: string | null;
}

const SearchResults = ({ documents, query, error }: SearchResultsProps) => {
    if (error) {
        return (
            <div role="alert" className="py-8 text-slate-500 font-medium">
                {error}
            </div>
        );
    }

    if (documents.length === 0) {
        return (
            <div role="status" className="py-8 text-slate-500 font-medium">
                {query ? `По запросу «${query}» ничего не найдено. Попробуйте изменить формулировку.` : "По вашему запросу ничего не найдено"}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left" role="list" aria-label="Результаты поиска">
            {documents.map((doc) => (
                <div role="listitem" key={doc.id}>
                    <DocumentElement documentData={doc} />
                </div>
            ))}
        </div>
    );
};

export default SearchResults;
