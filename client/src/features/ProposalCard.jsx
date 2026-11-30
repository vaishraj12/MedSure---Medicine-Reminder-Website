import { useId, useState } from 'react';
import { CalendarDays, Check, Clock, Loader2, Pill } from 'lucide-react';
import { FREQUENCY_OPTIONS, formatTime, frequencyLabel, parseDate } from '../utils/dateUtils';
import { formatDose, validateDose, validateName } from '../utils/validation';
import DoseField from './DoseField';

const fieldClass =
    'w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm focus:border-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500';
const miniLabel = 'mb-1 block text-[11px] font-medium text-slate-500';

// The confirm card: every field can be edited and is validated before saving
export default function ProposalCard({ proposal, state, onConfirm, onCancel }) {
    const uid = useId();
    const [form, setForm] = useState({
        name: proposal.name,
        doseAmount: proposal.doseAmount === '' ? '' : String(proposal.doseAmount),
        doseUnit: proposal.doseUnit || 'tablet',
        frequency: proposal.frequency,
        time: proposal.time,
        startDate: proposal.startDate,
    });
    const [localError, setLocalError] = useState('');
    const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

    const editable = state === 'pending' || state === 'saving';

    if (!editable) {
        const startLabel = parseDate(form.startDate).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
        });
        return (
            <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 text-white">
                        <Pill size={20} />
                    </div>
                    <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800">{form.name}</p>
                        <p className="truncate text-sm text-slate-500">{formatDose(form.doseAmount, form.doseUnit)}</p>
                    </div>
                </div>
                <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                    <li className="flex items-center gap-2">
                        <Clock size={14} className="text-primary-500" />
                        {frequencyLabel(form.frequency)} at {formatTime(form.time)}
                    </li>
                    <li className="flex items-center gap-2">
                        <CalendarDays size={14} className="text-primary-500" />
                        Starts {startLabel}
                    </li>
                </ul>
                {state === 'added' ? (
                    <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
                        <Check size={16} /> Added to your schedule
                    </p>
                ) : (
                    <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">Cancelled</p>
                )}
            </div>
        );
    }

    const saving = state === 'saving';
    const handleSubmit = (e) => {
        e.preventDefault();
        const problem = validateName(form.name) || validateDose(form.doseAmount, form.doseUnit);
        if (problem) {
            setLocalError(problem);
            return;
        }
        setLocalError('');
        onConfirm({ ...form, name: form.name.trim().replace(/\s+/g, ' ') });
    };

    return (
        <form onSubmit={handleSubmit} className="rounded-2xl border border-primary-100 bg-white p-4 shadow-sm">
            <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-800">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary-400 to-primary-600 text-white">
                    <Pill size={14} />
                </span>
                Review and confirm
            </p>

            <div className="grid grid-cols-2 gap-2.5">
                <div className="col-span-2">
                    <label htmlFor={`${uid}-name`} className={miniLabel}>Name</label>
                    <input id={`${uid}-name`} required maxLength={100} className={fieldClass} value={form.name} onChange={set('name')} />
                </div>
                <div className="col-span-2">
                    <DoseField
                        id={uid}
                        amount={form.doseAmount}
                        unit={form.doseUnit}
                        onChange={({ amount, unit }) => setForm((prev) => ({ ...prev, doseAmount: amount, doseUnit: unit }))}
                        labelClass={miniLabel}
                        inputClass={`${fieldClass} ${form.doseAmount === '' ? 'border-amber-300 bg-amber-50' : ''}`}
                    />
                </div>
                <div>
                    <label htmlFor={`${uid}-time`} className={miniLabel}>Time</label>
                    <input id={`${uid}-time`} type="time" required className={fieldClass} value={form.time} onChange={set('time')} />
                </div>
                <div>
                    <label htmlFor={`${uid}-freq`} className={miniLabel}>Repeats</label>
                    <select id={`${uid}-freq`} className={fieldClass} value={form.frequency} onChange={set('frequency')}>
                        {FREQUENCY_OPTIONS.map((f) => (
                            <option key={f} value={f}>{frequencyLabel(f)}</option>
                        ))}
                    </select>
                </div>
                <div className="col-span-2">
                    <label htmlFor={`${uid}-start`} className={miniLabel}>Starts</label>
                    <input
                        id={`${uid}-start`}
                        type="date"
                        required
                        min="2000-01-01"
                        max="2100-12-31"
                        className={fieldClass}
                        value={form.startDate}
                        onChange={set('startDate')}
                    />
                </div>
            </div>

            {localError && (
                <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                    {localError}
                </p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                    type="button"
                    onClick={onCancel}
                    disabled={saving}
                    className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-60"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-primary-600 px-3 py-2.5 text-sm font-semibold text-white shadow-sm shadow-primary-600/30 transition-colors hover:bg-primary-700 disabled:opacity-60"
                >
                    {saving && <Loader2 size={16} className="animate-spin" />}
                    Add medicine
                </button>
            </div>
        </form>
    );
}