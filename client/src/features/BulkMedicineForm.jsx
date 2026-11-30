import { useId, useState } from 'react';
import { ListPlus, Loader2, Plus, Trash2, X } from 'lucide-react';
import { useMedicines } from '../context/MedicineContext';
import { FREQUENCY_OPTIONS, frequencyLabel, getTodayDateString } from '../utils/dateUtils';
import { validateDose, validateName } from '../utils/validation';
import useModalBehavior from '../hooks/useModalBehavior';
import ErrorNotice from './ErrorNotice';
import DoseField from './DoseField';

const MAX_ROWS = 20;
const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-base transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary-500';
const labelClass = 'mb-1 block text-xs font-medium text-slate-600';
const newRow = () => ({
    key: crypto.randomUUID(),
    name: '',
    doseAmount: '',
    doseUnit: 'tablet',
    time: '09:00',
    frequency: 'daily',
});

export default function BulkMedicineForm({ onClose }) {
    const { addMedicines } = useMedicines();
    const uid = useId();
    const [startDate, setStartDate] = useState(getTodayDateString());
    const [rows, setRows] = useState(() => [newRow(), newRow(), newRow()]);
    const [saving, setSaving] = useState(false);
    const [localError, setLocalError] = useState('');

    useModalBehavior(onClose);

    const patchRow = (key, changes) => setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...changes } : r)));
    const removeRow = (key) => setRows((prev) => prev.filter((r) => r.key !== key));
    const addRow = () => setRows((prev) => (prev.length < MAX_ROWS ? [...prev, newRow()] : prev));
    const id = (row, field) => `${uid}-${row.key}-${field}`;

    const handleSubmit = async (e) => {
        e.preventDefault();
        for (let i = 0; i < rows.length; i++) {
            const problem = validateName(rows[i].name) || validateDose(rows[i].doseAmount, rows[i].doseUnit);
            if (problem) {
                setLocalError(`Medicine ${i + 1}: ${problem}`);
                return;
            }
        }
        setLocalError('');
        setSaving(true);
        const ok = await addMedicines(
            rows.map((r) => ({
                name: r.name.trim().replace(/\s+/g, ' '),
                doseAmount: r.doseAmount,
                doseUnit: r.doseUnit,
                frequency: r.frequency,
                time: r.time,
                startDate,
            }))
        );
        setSaving(false);
        if (ok) onClose(); // stay open on failure so nothing typed is lost
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200 sm:items-center sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={`${uid}-title`}
                className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl animate-in slide-in-from-bottom-10 duration-300 sm:max-w-2xl sm:rounded-3xl"
            >
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-400 to-indigo-500 text-white">
                            <ListPlus size={20} />
                        </span>
                        <div className="min-w-0">
                            <h2 id={`${uid}-title`} className="text-xl font-semibold text-slate-800">Add several medicines</h2>
                            <p className="truncate text-xs text-slate-500">Saved together. If one is invalid, none are saved.</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100"
                    >
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                    <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
                        <div className="max-w-xs">
                            <label htmlFor={`${uid}-start`} className={labelClass}>Start date (for all)</label>
                            <input
                                id={`${uid}-start`}
                                type="date"
                                required
                                min="2000-01-01"
                                max="2100-12-31"
                                className={inputClass}
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                            />
                        </div>

                        <ul className="space-y-3">
                            {rows.map((row, i) => (
                                <li key={row.key} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3 sm:p-4">
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                            Medicine {i + 1}
                                        </span>
                                        {rows.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeRow(row.key)}
                                                aria-label={`Remove medicine ${i + 1}`}
                                                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="col-span-2 sm:col-span-1">
                                            <label htmlFor={id(row, 'name')} className={labelClass}>Name</label>
                                            <input
                                                id={id(row, 'name')}
                                                type="text"
                                                required
                                                maxLength={100}
                                                className={inputClass}
                                                placeholder="e.g. Vitamin D"
                                                value={row.name}
                                                onChange={(e) => patchRow(row.key, { name: e.target.value })}
                                            />
                                        </div>
                                        <div className="col-span-2 sm:col-span-1">
                                            <DoseField
                                                id={id(row, 'dose')}
                                                amount={row.doseAmount}
                                                unit={row.doseUnit}
                                                onChange={({ amount, unit }) => patchRow(row.key, { doseAmount: amount, doseUnit: unit })}
                                                labelClass={labelClass}
                                                inputClass={inputClass}
                                            />
                                        </div>
                                        <div className="col-span-1">
                                            <label htmlFor={id(row, 'time')} className={labelClass}>Time</label>
                                            <input
                                                id={id(row, 'time')}
                                                type="time"
                                                required
                                                className={inputClass}
                                                value={row.time}
                                                onChange={(e) => patchRow(row.key, { time: e.target.value })}
                                            />
                                        </div>
                                        <div className="col-span-1">
                                            <label htmlFor={id(row, 'freq')} className={labelClass}>Repeats</label>
                                            <select
                                                id={id(row, 'freq')}
                                                className={inputClass}
                                                value={row.frequency}
                                                onChange={(e) => patchRow(row.key, { frequency: e.target.value })}
                                            >
                                                {FREQUENCY_OPTIONS.map((f) => (
                                                    <option key={f} value={f}>{frequencyLabel(f)}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <button
                            type="button"
                            onClick={addRow}
                            disabled={rows.length >= MAX_ROWS}
                            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary-200 py-3 font-semibold text-primary-600 transition-colors hover:bg-primary-50 disabled:opacity-50"
                        >
                            <Plus size={18} />
                            Add another medicine
                            <span className="text-xs font-normal text-slate-400">({rows.length}/{MAX_ROWS})</span>
                        </button>
                    </div>

                    <div className="shrink-0 space-y-3 border-t border-slate-100 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:p-5">
                        {localError && (
                            <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                                {localError}
                            </p>
                        )}
                        <ErrorNotice />
                        <button
                            type="submit"
                            disabled={saving}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 py-3.5 font-semibold text-white shadow-lg shadow-primary-500/30 transition-all hover:bg-primary-700 active:scale-[0.98] disabled:opacity-60"
                        >
                            {saving && <Loader2 size={20} className="animate-spin" />}
                            {saving ? 'Saving...' : `Save ${rows.length} ${rows.length === 1 ? 'medicine' : 'medicines'}`}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}