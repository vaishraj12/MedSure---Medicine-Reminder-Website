import { ListPlus, Pill, X } from 'lucide-react';
import useModalBehavior from '../hooks/useModalBehavior';

const OPTIONS = [
    { id: 'single', icon: Pill, title: 'One medicine', text: 'Add a single medicine and set its schedule.' },
    { id: 'bulk', icon: ListPlus, title: 'Several at once', text: 'Fill in a whole list in one go and save it together.' },
];

export default function AddChooser({ onClose, onPick }) {
    useModalBehavior(onClose);

    return (
        <div
            className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200 sm:items-center sm:p-4"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="chooser-title"
                className="w-full overflow-hidden rounded-t-3xl bg-white shadow-xl animate-in slide-in-from-bottom-10 duration-300 sm:max-w-lg sm:rounded-3xl"
            >
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                    <h2 id="chooser-title" className="text-xl font-semibold text-slate-800">
                        What would you like to add?
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100"
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="grid gap-3 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:grid-cols-2 sm:p-6">
                    {OPTIONS.map(({ id, icon: Icon, title, text }) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => onPick(id)}
                            className="group rounded-2xl border border-slate-200 bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-lg hover:shadow-primary-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                        >
                            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary-400 to-indigo-500 text-white shadow-md">
                                <Icon size={24} />
                            </span>
                            <span className="block font-semibold text-slate-800">{title}</span>
                            <span className="mt-1 block text-sm text-slate-500">{text}</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}