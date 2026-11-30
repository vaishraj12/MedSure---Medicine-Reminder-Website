import { useId, useState } from 'react';
import { Plus, Save, X, Loader2 } from 'lucide-react';
import { useMedicines } from '../context/MedicineContext';
import { FREQUENCY_OPTIONS, frequencyLabel, getTodayDateString } from '../utils/dateUtils';
import { validateDose, validateName } from '../utils/validation';
import useModalBehavior from '../hooks/useModalBehavior';
import ErrorNotice from './ErrorNotice';
import DoseField from './DoseField';

const inputClass =
    'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-base transition-all focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary-500';
const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';

const emptyForm = () => ({
    name: '',
    doseAmount: '',
    doseUnit: 'tablet',
    frequency: 'daily',
    time: '09:00',
    startDate: getTodayDateString(),
});

export default function AddMedicineForm({ onClose, medicineToEdit }) {
    const { addMedicine, editMedicine } = useMedicines();
    const isEdit = Boolean(medicineToEdit);
    const uid = useId();

    // App.jsx gives this component a new key per medicine, so initial state is enough
    const [formData, setFormData] = useState(() =>
        medicineToEdit
            ? {
                  id: medicineToEdit.id,
                  name: medicineToEdit.name,
                  doseAmount: String(medicineToEdit.doseAmount),
                  doseUnit: medicineToEdit.doseUnit,
                  frequency: medicineToEdit.frequency,
                  time: medicineToEdit.time,
                  startDate: medicineToEdit.startDate,
              }
            : emptyForm()
    );
    const [saving, setSaving] = useState(false);
    const [localError, setLocalError] = useState('');

    useModalBehavior(onClose);

    const update = (field) => (e) => setFormData((prev) => ({ ...prev, [field]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        const problem = validateName(formData.name) || validateDose(formData.doseAmount, formData.doseUnit);
        if (problem) {
            setLocalError(problem);
            return;
        }
        setLocalError('');
        setSaving(true);
        const payload = {...formData,
            name: formData.name.trim().replace(/\s+/g, ' '),
            alertTime: formData.time,
        };
        
        const ok = isEdit ? await editMedicine(payload) : await addMedicine(payload);
        setSaving(false);
        if (ok) onClose(); // stay open on failure so nothing typed is lost
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200 sm:items-center sm:p-4">
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={`${uid}-title`}
                className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl animate-in slide-in-from-bottom-10 duration-300 sm:max-w-md sm:rounded-2xl"
            >
                <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                    <h2 id={`${uid}-title`} className="text-xl font-semibold text-slate-800">
                        {isEdit ? 'Edit medicine' : 'Add medicine'}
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

                <form
                    onSubmit={handleSubmit}
                    className="space-y-4 overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6"
                >
                    <div>
                        <label htmlFor={`${uid}-name`} className={labelClass}>Medicine name</label>
                        <input
                            id={`${uid}-name`}
                            type="text"
                            required
                            maxLength={100}
                            autoFocus
                            className={inputClass}
                            placeholder="e.g. Vitamin D"
                            value={formData.name}
                            onChange={update('name')}
                        />
                    </div>

                    <DoseField
                        id={uid}
                        amount={formData.doseAmount}
                        unit={formData.doseUnit}
                        onChange={({ amount, unit }) => setFormData((prev) => ({ ...prev, doseAmount: amount, doseUnit: unit }))}
                        labelClass={labelClass}
                        inputClass={inputClass}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor={`${uid}-time`} className={labelClass}>Reminder time</label>
                            <input id={`${uid}-time`} type="time" required className={inputClass} value={formData.time} onChange={update('time')} />
                        </div>
                        <div>
                            <label htmlFor={`${uid}-frequency`} className={labelClass}>Repeats</label>
                            <select id={`${uid}-frequency`} className={inputClass} value={formData.frequency} onChange={update('frequency')}>
                                {FREQUENCY_OPTIONS.map((f) => (
                                    <option key={f} value={f}>{frequencyLabel(f)}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label htmlFor={`${uid}-start`} className={labelClass}>Start date</label>
                        <input
                            id={`${uid}-start`}
                            type="date"
                            required
                            min="2000-01-01"
                            max="2100-12-31"
                            className={inputClass}
                            value={formData.startDate}
                            onChange={update('startDate')}
                        />
                    </div>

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
                        {saving ? <Loader2 size={20} className="animate-spin" /> : isEdit ? <Save size={20} /> : <Plus size={20} />}
                        {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Add medicine'}
                    </button>
                </form>
            </div>
        </div>
    );
}