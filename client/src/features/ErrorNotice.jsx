import { X } from 'lucide-react';
import { useMedicines } from '../context/MedicineContext';

// Shows the latest API error, wherever it's placed (page, form, dialogs)
export default function ErrorNotice({ className = '' }) {
    const { error, clearError } = useMedicines();
    if (!error) return null;

    return (
        <div
            role="alert"
            className={`flex items-start justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 ${className}`}
        >
            <span>{error}</span>
            <button
                type="button"
                onClick={clearError}
                aria-label="Dismiss error"
                className="shrink-0 rounded p-0.5 hover:bg-red-100"
            >
                <X size={16} />
            </button>
        </div>
    );
}