import { useState } from "react";
import AddDocumentModal from "./AddDocumentModal.tsx";

const AddDocumentButton = () => {

    const [isAddDocOpen, setIsAddDocOpen] = useState(false);

    const handleDocumentAdded = () => {
        console.log("Документ успешно добавлен");
    };

    return (
        <>
            <button
                onClick={() => setIsAddDocOpen(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-500/20 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                </svg>
                Добавить документ
            </button>

            <AddDocumentModal
                isOpen={isAddDocOpen}
                onClose={() => setIsAddDocOpen(false)}
                onSuccess={handleDocumentAdded}
            />
        </>
    )
}

export default AddDocumentButton;