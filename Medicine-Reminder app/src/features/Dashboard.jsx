import { useState } from 'react';
import { useMedicines } from '../context/MedicineContext';
import { useAuth } from '../context/AuthContext';
import { Check, X, Clock, Calendar as CalendarIcon, Pill, Bell, Pencil } from 'lucide-react';
import { getTodayDateString, formatTime } from '../utils/dateUtils';
import { requestNotificationPermission, sendNotification } from '../utils/NotificationManager';
import MedicineDetailsModal from './MedicineDetailsModal';

export default function Dashboard({ onEdit }) {
    const { medicines, logs, logAction } = useMedicines();
    const { user } = useAuth();
    const [selectedMedicine, setSelectedMedicine] = useState(null);

    // Simple logic to filter for "Today" (Assuming all daily for MVP for now or check frequency)
    // For MVP strictness "Daily" shows every day. 
    // We should ideally implement frequency logic.

    const today = getTodayDateString();

    const getTodayStatus = (medicineId) => {
        // Get all logs for this medicine today
        const todaysLogs = logs.filter(l =>
            l.medicineId === medicineId &&
            l.timestamp.startsWith(today)
        );

        // If no logs, it's pending
        if (todaysLogs.length === 0) return 'PENDING';

        // Return the status of the LAST log (most recent action)
        return todaysLogs[todaysLogs.length - 1].status;
    };

    const medicineList = medicines.filter(m => {
        // Basic filter: start date is today or before
        if (m.startDate > today) return false;

        // Output is string YYYY-MM-DD
        const start = new Date(m.startDate);
        const current = new Date(today);

        // Difference in days (time ignored because we use YYYY-MM-DD strings to create dates or set hours to 0)
        // Actually new Date('YYYY-MM-DD') creates UTC midnight. 
        // We should be careful. 
        // Let's use simple millisecond diff.
        const diffTime = Math.abs(current - start);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (m.frequency === 'daily') return true;
        if (m.frequency === 'weekly') return diffDays % 7 === 0;
        if (m.frequency === 'biweekly') return diffDays % 2 === 0; // "Every 2 Days"

        return true;
    });

    return (
        <div className="space-y-6">
            <header className="flex justify-between items-start mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 mb-2">Welcome, {user?.name?.split(' ')[0] || 'User'} 👋</h1>
                    <p className="text-slate-500 text-lg max-w-md">
                        Your efficient daily medicine companion. Stay healthy and on track!
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => {
                            requestNotificationPermission().then(granted => {
                                if (granted) {
                                    sendNotification("Test Notification", { body: "If you see this, notifications are working!" });
                                    alert("Test notification sent! Check your system tray/banners.");
                                } else {
                                    alert("Notifications are blocked or not supported.");
                                }
                            });
                        }}
                        className="p-3 bg-white rounded-2xl text-slate-400 hover:text-primary-500 hover:bg-primary-50 transition-all shadow-sm border border-slate-100 hover:shadow-md"
                        title="Test Notification"
                    >
                        <Bell size={24} />
                    </button>
                </div>
            </header>

            <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-3xl p-6 text-white shadow-lg shadow-primary-500/20 mb-8 relative overflow-hidden">
                <div className="relative z-10">
                    <h2 className="text-xl font-semibold mb-1">Today's Schedule</h2>
                    <p className="text-primary-100">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
                </div>
                <Pill className="absolute right-4 bottom-4 text-white/10 w-24 h-24 rotate-12" />
            </div>

            {medicineList.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-200">
                    <div className="mx-auto w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                        <Clock className="text-slate-400" size={32} />
                    </div>
                    <p className="text-slate-500">No medicines scheduled for today.</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {medicineList.map(medicine => {
                        const status = getTodayStatus(medicine.id);
                        const isDone = status !== 'PENDING';

                        return (
                            <div
                                key={medicine.id}
                                onClick={() => setSelectedMedicine(medicine)}
                                className={`group bg-white rounded-2xl p-5 shadow-sm border border-slate-100 transition-all hover:shadow-md cursor-pointer flex items-center justify-between relative z-0 ${isDone ? 'opacity-75' : 'hover:border-primary-200'}`}
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${isDone ? 'bg-slate-100' : 'bg-primary-50 group-hover:bg-primary-100'}`}>
                                        <Pill className={isDone ? 'text-slate-400' : 'text-primary-500'} size={24} />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-slate-800 text-lg">{medicine.name}</h3>
                                        <div className="flex items-center gap-3 text-sm text-slate-500">
                                            <span className="flex items-center gap-1">
                                                <Clock size={14} />
                                                {formatTime(medicine.time)}
                                            </span>
                                            <span>•</span>
                                            <span>{medicine.dosage}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${status === 'TAKEN' ? 'bg-green-100 text-green-700' :
                                    status === 'SKIPPED' ? 'bg-red-100 text-red-700' :
                                        'bg-slate-100 text-slate-500 group-hover:bg-primary-50 group-hover:text-primary-600'
                                    }`}>
                                    {status === 'TAKEN' ? 'Taken' : status === 'SKIPPED' ? 'Skipped' : 'Pending'}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <MedicineDetailsModal
                medicine={selectedMedicine}
                status={selectedMedicine ? getTodayStatus(selectedMedicine.id) : 'PENDING'}
                onClose={() => setSelectedMedicine(null)}
                onEdit={onEdit}
                onAction={logAction}
            />
        </div>
    );
}

