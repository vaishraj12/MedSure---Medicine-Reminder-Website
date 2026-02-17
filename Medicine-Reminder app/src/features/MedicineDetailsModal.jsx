import { X, Clock, Pill, Calendar, Edit2, CheckCircle, XCircle } from 'lucide-react';
import { formatTime } from '../utils/dateUtils';

export default function MedicineDetailsModal({ medicine, status, onClose, onEdit, onAction }) {
    if (!medicine) return null;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-md rounded-t-3xl md:rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-300">

                {/* Header */}
                <div className="bg-primary-50 p-6 flex justify-between items-start">
                    <div className="flex gap-4">
                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-sm text-primary-500">
                            <Pill size={32} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-800">{medicine.name}</h2>
                            <p className="text-slate-500 font-medium">{medicine.dosage}</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 bg-white/50 hover:bg-white rounded-full text-slate-500 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-50 p-4 rounded-xl">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Clock size={16} />
                                <span className="text-xs font-semibold uppercase tracking-wider">Scheduled Time</span>
                            </div>
                            <p className="text-lg font-semibold text-slate-700">{formatTime(medicine.time)}</p>
                        </div>
                        <div className="bg-slate-50 p-4 rounded-xl">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Calendar size={16} />
                                <span className="text-xs font-semibold uppercase tracking-wider">Frequency</span>
                            </div>
                            <p className="text-lg font-semibold text-slate-700 capitalize">{medicine.frequency}</p>
                        </div>
                    </div>

                    {/* Status Status */}
                    <div className="border-t border-slate-100 pt-6">
                        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Today's Status</h3>
                        <div className={`p-4 rounded-xl flex items-center gap-3 ${status === 'TAKEN' ? 'bg-green-50 text-green-700 border border-green-100' :
                            status === 'SKIPPED' ? 'bg-red-50 text-red-700 border border-red-100' :
                                'bg-amber-50 text-amber-700 border border-amber-100'
                            }`}>
                            {status === 'TAKEN' && <CheckCircle size={24} />}
                            {status === 'SKIPPED' && <XCircle size={24} />}
                            {status === 'PENDING' && <Clock size={24} />}
                            <span className="font-semibold">
                                {status === 'TAKEN' ? 'Taken' : status === 'SKIPPED' ? 'Skipped' : 'Pending'}
                            </span>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-2 gap-3 pt-2">
                        <button
                            onClick={() => {
                                onEdit(medicine);
                                onClose();
                            }}
                            className="col-span-2 flex items-center justify-center gap-2 p-3.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
                        >
                            <Edit2 size={18} />
                            Edit Details
                        </button>

                        <button
                            onClick={() => {
                                onAction(medicine.id, 'TAKEN');
                                onClose();
                            }}
                            className={`flex items-center justify-center gap-2 p-3.5 rounded-xl font-semibold transition-all ${status === 'TAKEN'
                                ? 'bg-green-100 text-green-700 ring-2 ring-green-500 ring-offset-2'
                                : 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-600/20 active:scale-[0.98]'
                                }`}
                        >
                            <CheckCircle size={18} />
                            {status === 'TAKEN' ? 'Taken' : 'Mark Taken'}
                        </button>

                        <button
                            onClick={() => {
                                onAction(medicine.id, 'SKIPPED');
                                onClose();
                            }}
                            className={`flex items-center justify-center gap-2 p-3.5 rounded-xl font-semibold transition-all ${status === 'SKIPPED'
                                ? 'bg-red-100 text-red-700 ring-2 ring-red-500 ring-offset-2'
                                : 'bg-white border border-slate-200 text-slate-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                                }`}
                        >
                            <XCircle size={18} />
                            {status === 'SKIPPED' ? 'Skipped' : 'Mark Skipped'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
