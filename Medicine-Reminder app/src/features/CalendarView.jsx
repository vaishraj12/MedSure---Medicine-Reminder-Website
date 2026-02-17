import { useState } from 'react';
import { useMedicines } from '../context/MedicineContext';
import { ChevronLeft, ChevronRight, Check, X, Circle, Clock, Pill } from 'lucide-react';
import { formatTime } from '../utils/dateUtils';

export default function CalendarView() {
    const { logs, getMedicinesForDate, logAction } = useMedicines();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());

    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();

    const prevMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    };

    const nextMonth = () => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    };

    const getDayStatus = (day) => {
        const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toDateString();

        // Find logs for this day
        const dayLogs = logs.filter(log => new Date(log.timestamp).toDateString() === dateStr);

        if (dayLogs.length === 0) return 'none'; // No activity logged

        // Check if any were skipped
        const hasSkipped = dayLogs.some(log => log.status === 'SKIPPED');
        if (hasSkipped) return 'partial';

        return 'all_taken';
    };

    const handleDateClick = (day) => {
        setSelectedDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), day));
    };

    const renderDays = () => {
        const days = [];
        const empties = Array(firstDayOfMonth).fill(null);
        const dates = Array.from({ length: daysInMonth }, (_, i) => i + 1);

        return [...empties, ...dates].map((day, index) => {
            if (!day) return <div key={`empty-${index}`} className="aspect-square" />;

            const status = getDayStatus(day);
            let statusColor = 'hover:bg-primary-50 text-slate-700';

            const thisDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
            const isSelected = selectedDate.toDateString() === thisDate.toDateString();
            const isToday = new Date().toDateString() === thisDate.toDateString();

            // Status Dots
            let dot = null;
            if (status === 'all_taken') dot = <div className="w-1.5 h-1.5 rounded-full bg-green-500 absolute bottom-2" />;
            if (status === 'partial') dot = <div className="w-1.5 h-1.5 rounded-full bg-red-500 absolute bottom-2" />;

            return (
                <button
                    key={day}
                    onClick={() => handleDateClick(day)}
                    className={`aspect-square flex flex-col items-center justify-center relative rounded-xl transition-all duration-200
            ${isSelected ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30 scale-105 z-10' : statusColor}
            ${isToday && !isSelected ? 'ring-2 ring-primary-500 ring-inset text-primary-700 font-semibold' : ''}
          `}
                >
                    <span className="text-sm">{day}</span>
                    {!isSelected && dot}
                </button>
            );
        });
    };

    // Get details for selected date
    const selectedDateMedicines = getMedicinesForDate(selectedDate);
    const getLogForSelectedDate = (medicineId) => {
        const dateStr = selectedDate.toDateString();
        return logs.find(l => l.medicineId === medicineId && new Date(l.timestamp).toDateString() === dateStr);
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-slate-800">
                        {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </h2>
                    <div className="flex gap-2">
                        <button onClick={prevMonth} className="p-2 hover:bg-slate-50 rounded-full text-slate-500 transition-colors">
                            <ChevronLeft size={20} />
                        </button>
                        <button onClick={nextMonth} className="p-2 hover:bg-slate-50 rounded-full text-slate-500 transition-colors">
                            <ChevronRight size={20} />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-7 gap-2 text-center mb-2">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                        <div key={d} className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{d}</div>
                    ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                    {renderDays()}
                </div>
            </div>

            {/* Selected Date Details */}
            <div className="animate-in slide-in-from-bottom-4 duration-500">
                <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                    <CalendarIcon className="text-primary-500" size={20} />
                    Schedule for {selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </h3>

                {selectedDateMedicines.length === 0 ? (
                    <div className="text-center py-8 bg-white/50 rounded-2xl border border-dashed border-slate-200">
                        <p className="text-slate-500 text-sm">No medicines scheduled for this day.</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {selectedDateMedicines.map(medicine => {
                            const log = getLogForSelectedDate(medicine.id);
                            const status = log ? log.status : 'PENDING';
                            const isFuture = selectedDate > new Date() && selectedDate.toDateString() !== new Date().toDateString();

                            return (
                                <div key={medicine.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${status === 'TAKEN' ? 'bg-green-100 text-green-600' : 'bg-primary-50 text-primary-600'}`}>
                                            <Pill size={18} />
                                        </div>
                                        <div>
                                            <p className="font-semibold text-slate-800">{medicine.name}</p>
                                            <div className="flex items-center gap-2 text-xs text-slate-500">
                                                <Clock size={12} />
                                                {formatTime(medicine.time)}
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        {status === 'TAKEN' && (
                                            <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">Taken</span>
                                        )}
                                        {status === 'SKIPPED' && (
                                            <span className="px-3 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">Skipped</span>
                                        )}
                                        {status === 'PENDING' && (
                                            isFuture ? (
                                                <span className="px-3 py-1 bg-slate-100 text-slate-500 text-xs font-medium rounded-full">Scheduled</span>
                                            ) : (
                                                <span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-medium rounded-full">Pending</span>
                                            )
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

// Missing Icon Import fix
import { Calendar as CalendarIcon } from 'lucide-react';
