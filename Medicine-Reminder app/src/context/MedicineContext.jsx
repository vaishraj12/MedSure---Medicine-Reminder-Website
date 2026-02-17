import { createContext, useContext, useState, useEffect } from 'react';

const MedicineContext = createContext();

export const useMedicines = () => {
    const context = useContext(MedicineContext);
    if (!context) {
        throw new Error('useMedicines must be used within a MedicineProvider');
    }
    return context;
};

export const MedicineProvider = ({ children }) => {
    const [medicines, setMedicines] = useState(() => {
        const saved = localStorage.getItem('medicines');
        return saved ? JSON.parse(saved) : [];
    });

    const [logs, setLogs] = useState(() => {
        const saved = localStorage.getItem('medicineLogs');
        return saved ? JSON.parse(saved) : [];
    });

    useEffect(() => {
        localStorage.setItem('medicines', JSON.stringify(medicines));
    }, [medicines]);

    useEffect(() => {
        localStorage.setItem('medicineLogs', JSON.stringify(logs));
    }, [logs]);

    const addMedicine = (medicine) => {
        const newMedicine = {
            ...medicine,
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
        };
        setMedicines((prev) => [...prev, newMedicine]);
    };

    const deleteMedicine = (id) => {
        setMedicines((prev) => prev.filter((m) => m.id !== id));
    };

    const editMedicine = (updatedMedicine) => {
        setMedicines((prev) => prev.map((m) => (m.id === updatedMedicine.id ? updatedMedicine : m)));
    };

    const logAction = (medicineId, status) => {
        const newLog = {
            id: crypto.randomUUID(),
            medicineId,
            status, // 'TAKEN' | 'SKIPPED'
            timestamp: new Date().toISOString(),
        };
        setLogs((prev) => [...prev, newLog]);
    };

    const getMedicinesForDate = (date) => {
        const dateObj = new Date(date); // Ensure it's a date object
        const dateStr = dateObj.toISOString().split('T')[0];

        return medicines.filter(m => {
            // 1. Check Start Date
            if (m.startDate > dateStr) return false;

            // 2. Check Frequency
            const start = new Date(m.startDate);
            // Reset hours to avoid timezone issues affecting diff
            start.setHours(0, 0, 0, 0);
            dateObj.setHours(0, 0, 0, 0);

            const diffTime = Math.abs(dateObj - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            if (m.frequency === 'daily') return true;
            if (m.frequency === 'weekly') return diffDays % 7 === 0;
            if (m.frequency === 'biweekly') return diffDays % 2 === 0;

            return true;
        });
    };

    const getTodayLogs = () => {
        const today = new Date().toDateString();
        return logs.filter((log) => new Date(log.timestamp).toDateString() === today);
    };

    return (
        <MedicineContext.Provider
            value={{
                medicines,
                logs,
                addMedicine,
                editMedicine,
                deleteMedicine,
                logAction,
                getTodayLogs,
                getMedicinesForDate,
            }}
        >
            {children}
        </MedicineContext.Provider>
    );
};
