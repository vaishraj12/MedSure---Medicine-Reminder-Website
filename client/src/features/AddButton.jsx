import { Plus } from 'lucide-react';

// The same "+" button at the top right of every page
export default function AddButton({ onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label="Add medicine"
            title="Add medicine"
            className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-primary-500 to-indigo-600 px-3.5 font-semibold text-white shadow-lg shadow-primary-600/30 transition-all hover:scale-105 hover:shadow-xl active:scale-95 sm:px-5"
        >
            <Plus size={22} strokeWidth={2.5} />
            <span className="hidden sm:inline">Add</span>
        </button>
    );
}