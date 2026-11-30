import { useState } from 'react';
import { X, Clock, Pill, CalendarDays, Pencil, Trash2, CheckCircle, XCircle } from 'lucide-react';
import { useMedicines } from '../context/MedicineContext';
import { formatTime, formatDate, frequencyLabel } from '../utils/dateUtils';
import useModalBehavior from '../hooks/useModalBehavior';
import ConfirmDialog from './ConfirmDialog';
import ErrorNotice from './ErrorNotice';

const STATUS_UI = {
    TAKEN: { label: 'Taken', Icon: CheckCircle, cls: 'border-green-100 bg-green-50 text-green-700' },
    SKIPPED: { label: 'Skipped', Icon: XCircle, cls: 'border-red-100 bg-red-50 text-red-700' },
    PENDING: { label: 'Pending', Icon: Clock, cls: 'border-amber-100 bg-amber-50 text-amber-700' },
};

export default function MedicineDetailsModal({ medicine, status, onClose, onEdit, onAction, onDelete }) {
    const { clearError } = useMedicines();
    const [busy, setBusy] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    useModalBehavior(onClose);

    const { label, Icon, cls } = STATUS_UI[status] || STATUS_UI.PENDING;

    const handleAction = async (newStatus) => {
        setBusy(true);
        const ok = await onAction(medicine.id, newStatus);
        setBusy(false);
        if (ok) onClose();
    };

    const handleDelete = async () => {
        setBusy(true);
        const ok = await onDelete(medicine.id);
        setBusy(false);
        if (ok) onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 sm:items-center sm:p-4"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="medicine-title"
                className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl animate-in slide-in-from-bottom-10 duration-300 sm:max-w-md sm:rounded-3xl"
            >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 bg-primary-50 p-5 sm:p-6">
                    <div className="flex min-w-0 items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-primary-500 shadow-sm">
                            <Pill size={28} />
                        </div>
                        <div className="min-w-0">
                            <h2 id="medicine-title" className="truncate text-xl font-bold text-slate-800 sm:text-2xl">
                                {medicine.name}
                            </h2>
                            <p className="truncate font-medium text-slate-500">{medicine.dosage}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="shrink-0 rounded-full bg-white/60 p-2 text-slate-500 transition-colors hover:bg-white"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Scrollable body */}
                <div className="space-y-5 overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-slate-50 p-4">
                            <div className="mb-1 flex items-center gap-2 text-slate-400">
                                <Clock size={16} />
                                <span className="text-xs font-semibold uppercase tracking-wider">Time</span>
                            </div>
                            <p className="font-semibold text-slate-700">{formatTime(medicine.time)}</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-4">
                            <div className="mb-1 flex items-center gap-2 text-slate-400">
                                <CalendarDays size={16} />
                                <span className="text-xs font-semibold uppercase tracking-wider">Repeats</span>
                            </div>
                            <p className="font-semibold text-slate-700">{frequencyLabel(medicine.frequency)}</p>
                        </div>
                        <div className="col-span-2 rounded-xl bg-slate-50 p-4">
                            <div className="mb-1 flex items-center gap-2 text-slate-400">
                                <CalendarDays size={16} />
                                <span className="text-xs font-semibold uppercase tracking-wider">Started</span>
                            </div>
                            <p className="font-semibold text-slate-700">{formatDate(medicine.startDate)}</p>
                        </div>
                    </div>

                    <div>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Status today
                        </h3>
                        <div className={`flex items-center gap-3 rounded-xl border p-4 ${cls}`}>
                            <Icon size={22} />
                            <span className="font-semibold">{label}</span>
                        </div>
                    </div>

                    <ErrorNotice />

                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAction('TAKEN')}
                            className={`flex items-center justify-center gap-2 rounded-xl p-3.5 font-semibold transition-all disabled:opacity-60 ${
                                status === 'TAKEN'
                                    ? 'bg-green-100 text-green-700 ring-2 ring-green-500 ring-offset-2'
                                    : 'bg-primary-600 text-white shadow-lg shadow-primary-600/20 hover:bg-primary-700 active:scale-[0.98]'
                            }`}
                        >
                            <CheckCircle size={18} />
                            {status === 'TAKEN' ? 'Taken' : 'Mark taken'}
                        </button>

                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAction('SKIPPED')}
                            className={`flex items-center justify-center gap-2 rounded-xl p-3.5 font-semibold transition-all disabled:opacity-60 ${
                                status === 'SKIPPED'
                                    ? 'bg-red-100 text-red-700 ring-2 ring-red-500 ring-offset-2'
                                    : 'border border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600'
                            }`}
                        >
                            <XCircle size={18} />
                            {status === 'SKIPPED' ? 'Skipped' : 'Mark skipped'}
                        </button>

                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                                onEdit(medicine);
                                onClose();
                            }}
                            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 p-3.5 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
                        >
                            <Pencil size={18} />
                            Edit
                        </button>

                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                                clearError();
                                setConfirmDelete(true);
                            }}
                            className="flex items-center justify-center gap-2 rounded-xl border border-red-100 p-3.5 font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                        >
                            <Trash2 size={18} />
                            Delete
                        </button>
                    </div>
                </div>
            </div>

            {confirmDelete && (
                <ConfirmDialog
                    title={`Delete ${medicine.name}?`}
                    message="This permanently removes the medicine and its dose history. This can't be undone."
                    busy={busy}
                    onConfirm={handleDelete}
                    onCancel={() => setConfirmDelete(false)}
                />
            )}
        </div>
    );
}