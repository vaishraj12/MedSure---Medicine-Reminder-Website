
import { useState, useEffect } from 'react';
import { useMedicines } from '../context/MedicineContext';
import { Plus, X, Save } from 'lucide-react';

import { getTodayDateString } from '../utils/dateUtils';

export default function AddMedicineForm({ onClose, medicineToEdit }) {
    const { addMedicine, editMedicine } = useMedicines();
    const [formData, setFormData] = useState({
        name: '',
        dosage: '',
        frequency: 'daily',
        time: '09:00',
        startDate: getTodayDateString(),
    });

    // Debug log
    console.log("AddMedicineForm mounted with:", medicineToEdit);

    useEffect(() => {
        if (medicineToEdit) {
            setFormData(medicineToEdit);
        } else {
            // Reset if adding new
            setFormData({
                name: '',
                dosage: '',
                frequency: 'daily',
                time: '09:00',
                startDate: getTodayDateString(),
            });
        }
    }, [medicineToEdit]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (medicineToEdit) {
            editMedicine(formData);
        } else {
            addMedicine(formData);
        }
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-[60]">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                    <h2 className="text-xl font-semibold text-slate-800">{medicineToEdit ? 'Edit Medicine' : 'Add Medicine'}</h2>
                    <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Medicine Name</label>
                        <input
                            type="text"
                            required
                            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                            placeholder="e.g. Vitamin D"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Dosage</label>
                            <input
                                type="text"
                                required
                                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                                placeholder="e.g. 1 Tablet"
                                value={formData.dosage}
                                onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Time</label>
                            <input
                                type="time"
                                required
                                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                                value={formData.time}
                                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Frequency</label>
                        <select
                            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all bg-white"
                            value={formData.frequency}
                            onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                        >
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                            <option value="biweekly">Every 2 Days</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
                        <input
                            type="date"
                            required
                            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                            value={formData.startDate}
                            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        />
                    </div>

                    <div className="pt-4">
                        <button
                            type="submit"
                            className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 rounded-xl transition-all shadow-lg shadow-primary-500/30 active:scale-[0.98] flex items-center justify-center gap-2"
                        >
                            {medicineToEdit ? <Save size={20} /> : <Plus size={20} />}
                            {medicineToEdit ? 'Save Changes' : 'Add Medicine'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
