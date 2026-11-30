import { AlertTriangle, Loader2 } from 'lucide-react';
import useModalBehavior from '../hooks/useModalBehavior';
import ErrorNotice from './ErrorNotice';

export default function ConfirmDialog({
    title,
    message,
    confirmLabel = 'Delete',
    busy = false,
    onConfirm,
    onCancel,
}) {
    useModalBehavior(onCancel);

    return (
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
            onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-title"
                aria-describedby="confirm-message"
                className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200"
            >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                    <AlertTriangle size={24} />
                </div>
                <h2 id="confirm-title" className="text-center text-lg font-semibold text-slate-900">
                    {title}
                </h2>
                <p id="confirm-message" className="mt-2 text-center text-sm text-slate-500">
                    {message}
                </p>

                <ErrorNotice className="mt-4" />

                <div className="mt-6 grid grid-cols-2 gap-3">
                    <button
                        type="button"
                        autoFocus
                        onClick={onCancel}
                        disabled={busy}
                        className="rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={busy}
                        className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-semibold text-white shadow-lg shadow-red-600/20 transition-colors hover:bg-red-700 disabled:opacity-60"
                    >
                        {busy && <Loader2 size={18} className="animate-spin" />}
                        {busy ? 'Deleting...' : confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}