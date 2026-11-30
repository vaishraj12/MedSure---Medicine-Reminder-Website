
import { DOSE_UNITS, doseMax } from '../utils/validation';

export default function DoseField({ id, amount, unit, onChange, labelClass, inputClass }) {
    return (
        <div className="w-full min-w-0">
            <label htmlFor={`${id}-amount`} className={labelClass}>
                Dosage
            </label>

            <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-2">
                <input
                    id={`${id}-amount`}
                    type="number"
                    inputMode="decimal"
                    required
                    min="0.01"
                    max={doseMax(unit)}
                    step="0.01"
                    placeholder="e.g. 1"
                    value={amount}
                    onChange={(e) =>
                        onChange({ amount: e.target.value, unit })
                    }
                    className={`${inputClass} w-full min-w-0`}
                />

                <select
                    aria-label="Dose unit"
                    value={unit}
                    onChange={(e) =>
                        onChange({ amount, unit: e.target.value })
                    }
                    className={`${inputClass} w-full min-w-0`}
                >
                    {DOSE_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                            {u.label}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
}
